// Loopback-only preview. No Cloudflare credentials or third-party packages needed.
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { onRequest } from "./functions/[[path]].js";
const dir = join(homedir(), ".dinbye-preview");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const sqlite = new DatabaseSync(join(dir, "preview.sqlite"));
const DB = {
  prepare(sql) {
    const stmt = {
      get: (...params) => sqlite.prepare(sql).get(...params),
      all: (...params) => sqlite.prepare(sql).all(...params),
      run: (...params) => sqlite.prepare(sql).run(...params),
    };
    let args = [];
    return {
      bind(...a) {
        args = a;
        return this;
      },
      async first() {
        return stmt.get(...args) || null;
      },
      all() {
        return { results: stmt.all(...args) };
      },
      async run() {
        return stmt.run(...args);
      },
    };
  },
  async batch(batch) {
    sqlite.exec("BEGIN");
    try {
      const values = batch.map((x) => x.all());
      sqlite.exec("COMMIT");
      return values;
    } catch (err) {
      sqlite.exec("ROLLBACK");
      throw err;
    }
  },
};
const env = {
  ATTACHMENT_MODE: process.env.DINBYE_TEST_POLICY || "basic",
  REQUIRE_OTP: process.env.DINBYE_TEST_REQUIRE,
  SCANNER: process.env.DINBYE_TEST_SCAN
    ? {
        fetch: async () =>
          process.env.DINBYE_TEST_SCAN === "pending"
            ? new Response(null, { status: 503 })
            : Response.json({
                clean: process.env.DINBYE_TEST_SCAN === "clean",
              }),
      }
    : undefined,
  DB,
  ADMIN_TOTP_SECRET: process.env.DINBYE_TEST_OTP,
  SUPPORT_PASSWORD: process.env.DINBYE_TEST_SUPPORT,
  ADMIN_PASSWORD: randomUUID(),
  SALES_PASSWORD: process.env.DINBYE_TEST_SALES,
  EDITOR_PASSWORD: process.env.DINBYE_TEST_EDITOR,
};
const mime = {
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".txt": "text/plain",
};
const origin = "http://127.0.0.1:8788";
createServer(async (req, res) => {
  try {
    if (
      req.headers.host !== "127.0.0.1:8788" ||
      !req.url.startsWith("/") ||
      req.url.startsWith("//")
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    const url = new URL(origin + req.url);
    if (
      url.pathname !== "/robots.txt" &&
      /^\/(img\/)?[a-zA-Z0-9_-]+\.(svg|webp|css|js|woff2|xlsx|txt)$/.test(
        url.pathname,
      )
    ) {
      try {
        const file = readFileSync(
          new URL("./public" + url.pathname, import.meta.url),
        );
        res.writeHead(200, { "Content-Type": mime[extname(url.pathname)] });
        res.end(file);
      } catch {
        res.writeHead(404);
        res.end();
      }
      return;
    }
    let n = 0,
      bytes = [];
    for await (const chunk of req) {
      n += chunk.length;
      if (
        n >
        (url.pathname === "/api/restore"
          ? 8000000
          : url.pathname === "/api/quote"
            ? 2100000
            : 1000000)
      ) {
        res.writeHead(413);
        res.end();
        return;
      }
      bytes.push(chunk);
    }
    const request = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: bytes.length ? Buffer.concat(bytes) : undefined,
    });
    const tasks = [];
    const response = await onRequest({
      request,
      env,
      waitUntil: (promise) => tasks.push(promise),
    });
    await Promise.allSettled(tasks);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500);
    res.end();
  }
}).listen(8788, "127.0.0.1", () => {
  console.log(
    "\n  Dinbye  |  百壹独立站 · 本地预览\n\n  前台 " +
      origin +
      "/\n  后台 " +
      origin +
      "/dingbaiyiD5214\n  本次预览密码 " +
      env.ADMIN_PASSWORD +
      "\n\n  本地测试数据保存在 " +
      dir +
      "，与线上隔离。关闭窗口后密码失效。\n",
  );
});

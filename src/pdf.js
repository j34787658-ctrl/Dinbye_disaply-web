import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { variants, groups as builtins } from "./catalog.js";
const dark = rgb(0.09, 0.1, 0.11),
  orange = rgb(0.94, 0.27, 0.055),
  grey = rgb(0.34, 0.36, 0.39);
const safe = (x) =>
  String(x ?? "")
    .replaceAll("″", '"')
    .replaceAll("≤", "<=")
    .replaceAll("≥", ">=")
    .replaceAll("×", " x ")
    .replaceAll("–", "-")
    .replaceAll("·", " / ")
    .replaceAll("’", "'")
    .replaceAll("−", "-")
    .replace(/[^\x20-\x7E°²±]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
window.makePDF = async (id) => {
  const {
    products,
    email,
    phone,
    groups = builtins,
  } = await (await fetch("/api/catalog")).json();
  const list = products.filter((x) => id === "all" || id === x.id);
  if (!list.length) throw Error();
  const doc = await PDFDocument.create(),
    bold = await doc.embedFont(StandardFonts.HelveticaBold),
    font = await doc.embedFont(StandardFonts.Helvetica);
  doc.setTitle("Dinbye " + (id === "all" ? "Display Catalog" : list[0].name));
  let page;
  function text(t, x, y, size, f = font, color = dark) {
    page.drawText(safe(t), { x, y: 842 - y, size, font: f, color });
  }
  function rect(x, y, width, height, color) {
    page.drawRectangle({ x, y: 842 - y - height, width, height, color });
  }
  function wrap(t, w, size = 10, f = font) {
    const lines = [""];
    for (let word of safe(t).split(" ")) {
      if (f.widthOfTextAtSize(lines.at(-1) + " " + word, size) > w)
        lines.push("");
      while (f.widthOfTextAtSize(word, size) > w) {
        let n = 1;
        while (f.widthOfTextAtSize(word.slice(0, n + 1), size) < w) n++;
        lines[lines.length - 1] += word.slice(0, n);
        word = word.slice(n);
        lines.push("");
      }
      lines[lines.length - 1] += word + " ";
    }
    return lines;
  }
  function start(title) {
    page = doc.addPage([595, 842]);
    text("Dinbye", 38, 52, 24, bold);
    rect(38, 63, 519, 2, orange);
    text(title, 357, 49, 10, bold, grey);
    text((email || location.hostname) + "    " + phone, 38, 812, 9, font, grey);
    text(String(doc.getPageCount()).padStart(2, "0"), 536, 812, 10, bold);
  }
  async function photo(p, x, y, w, h) {
    const im = new Image();
    im.src = p.image;
    await im.decode();
    const c = document.createElement("canvas");
    c.width = 630;
    c.height = 380;
    const ctx = c.getContext("2d"),
      scale = Math.min(600 / im.width, 350 / im.height);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(
      im,
      (630 - im.width * scale) / 2,
      (380 - im.height * scale) / 2,
      im.width * scale,
      im.height * scale,
    );
    const img = await doc.embedJpg(c.toDataURL("image/jpeg", 0.9));
    page.drawImage(img, { x, y: 842 - y - h, width: w, height: h });
  }
  if (id === "all") {
    for (const [g, [label]] of Object.entries(groups)) {
      const arr = list.filter((x) => x.group === g);
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i],
          row = i % 5;
        if (!row) {
          start("DISPLAY COLLECTION");
          text(
            label,
            38,
            110,
            Math.min(
              25,
              510 / Math.max(1, bold.widthOfTextAtSize(safe(label), 1)),
            ),
            bold,
          );
        }
        const y = 136 + row * 128;
        rect(38, y, 519, 1, rgb(0.87, 0.87, 0.87));
        await photo(item, 38, y + 13, 156, 94);
        wrap(item.name, 330, 14, bold)
          .slice(0, 2)
          .forEach((v, j) => text(v, 215, y + 29 + j * 16, 14, bold));
        text(
          item.sizes ? item.sizes + " in" : "Dinbye",
          215,
          y + 63,
          10,
          font,
          orange,
        );
        const specs = item.specs
          .split("\n")
          .map((x) =>
            x.replace("Wireless / 无线", "Wireless").split("|").at(-1),
          )
          .join("  /  ");
        wrap(specs || item.text, 326)
          .slice(0, 3)
          .forEach((v, j) => text(v, 215, y + 82 + j * 13, 10, font, grey));
      }
    }
  } else {
    const p = list[0];
    start("TECHNICAL DATA SHEET");
    text(groups[p.group][0].toUpperCase(), 38, 98, 11, bold, orange);
    wrap(p.name, 515, 21, bold)
      .slice(0, 2)
      .forEach((x, i) => text(x, 38, 130 + i * 23, 21, bold));
    await photo(p, 35, 164, 228, 137);
    wrap(p.text.replaceAll("**", ""), 265)
      .slice(0, 9)
      .forEach((v, j) => text(v, 285, 179 + j * 14, 10, font, grey));
    let y = 316;
    function line(k, v) {
      const a = wrap(k, 155, 10, bold),
        b = wrap(v, 329),
        height = 14 * Math.max(a.length, b.length) + 12;
      if (y + height > 753) {
        start("TECHNICAL DATA SHEET");
        y = 100;
      }
      rect(38, y, 519, height - 1, rgb(0.957, 0.958, 0.96));
      a.forEach((s, i) => text(s, 47, y + 16 + 14 * i, 10, bold));
      b.forEach((s, i) => text(s, 216, y + 16 + 14 * i, 10));
      y += height;
    }
    if (p.sizes) line("Available sizes", p.sizes + " inches");
    for (const spec of p.specs.split("\n").filter(Boolean)) {
      const cols = spec.replace("Wireless / 无线", "Wireless").split("|");
      line(cols[0], cols.at(-1));
    }
    if (id === "e-series") {
      start("INSTALLATION GUIDE");
      text("E Series V100", 38, 112, 24, bold);
      y = 146;
      for (const [n, area, power, dim, h, v, kg, gross, pack] of variants) {
        line(
          n + " inches / " + kg + " kg",
          dim + " mm (W x D x H) / max. " + power + " W",
        );
        line(
          "Active area / VESA",
          area + " mm / " + v + " x " + (n === 110 ? 700 : 400) + " mm (H x V)",
        );
        line(
          "Packed / camera",
          pack + " mm, " + gross + " kg / height with camera " + h + " mm",
        );
        y += 14;
      }
    }
    text(
      "Illustrations are indicative. Confirm options and mounting dimensions before ordering.",
      38,
      781,
      10,
      font,
      grey,
    );
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  a.download = "Dinbye-" + (id === "all" ? "Catalog" : id) + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
};

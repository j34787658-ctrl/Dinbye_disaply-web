// Merge only into a new in-memory copy. Keep orders and existing records intact.
function dinbyeMerge(input, rows) {
  if (
    !input ||
    !["customers", "tasks", "orders", "quotes", "products"].every((k) =>
      Array.isArray(input[k]),
    )
  )
    throw Error("请选择百壹 CRM 5.3 完整 JSON 备份");
  const d = structuredClone(input);
  for (const row of rows) {
    const x = JSON.parse(row.body),
      name = x.company || x.name,
      day = row.created.slice(0, 10),
      owner = row.owner || "管理员",
      due = row.due || day,
      id = "dinbye-task-" + row.id;
    if (d.tasks.some((t) => t.id === id)) continue;
    const note = [
      x.email,
      x.product,
      x.quantity,
      x.items
        ?.map((y) => y.product + " " + y.size + "″ × " + y.qty)
        .join(" / "),
      x.message,
      row.notes,
      row.id,
    ]
      .filter(Boolean)
      .join(" · ");
    let c = d.customers.find(
      (o) => o.email?.trim().toLowerCase() === x.email.trim().toLowerCase(),
    );
    if (!c) {
      c = {
        id: "dinbye-" + row.id,
        name,
        country: x.country || x.region || "待确认",
        contact: x.name,
        email: x.email,
        phone: "",
        website: "",
        address: "",
        owner,
        level: "B",
        note: "Dinbye 官网",
        followup: due,
        contacts: [],
      };
      d.customers.push(c);
    }
    if (!Array.isArray(c.contacts)) c.contacts = [];
    if (!c.contacts.some((event) => String(event.note).includes(row.id)))
      c.contacts.push({ date: day, note });
    const done = !!row.done || ["won", "closed"].includes(row.stage);
    if (!done && (!c.followup || c.followup > due)) c.followup = due;
    d.tasks.push({
      id,
      title: "跟进官网询盘 · " + name + " · " + (x.product || "项目咨询"),
      date: due,
      priority: "高",
      orderId: "",
      owner,
      done,
      note,
    });
  }
  return d;
}
if (typeof window !== "undefined") window.dinbyeMerge = dinbyeMerge;

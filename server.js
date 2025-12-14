const express = require("express");
const db = require("./db");

const app = express();
const PORT = 3000;

app.get("/d/:id", (req, res) => {
  const { id } = req.params;

  db.get(`SELECT tg_link, created_at FROM files WHERE id = ?`, [id], (err, row) => {
    if (err || !row) return res.status(404).send("❌ لینک پیدا نشد.");

    const { tg_link, created_at } = row;
    const isExpired = Date.now() - created_at > 6 * 60 * 60 * 1000; // 6 hours

    if (isExpired) {
      return res.status(410).send("⛔️ لینک منقضی شده.");
    }

    res.redirect(tg_link);
  });
});

app.listen(PORT, () => {
  console.log(`🚀 سرور روی پورت ${PORT} اجرا شد → http://localhost:${PORT}`);
});

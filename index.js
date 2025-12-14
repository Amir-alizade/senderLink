// const TelegramBot = require("node-telegram-bot-api");
// const express = require("express");
// const multer = require("multer");
// const sqlite3 = require("sqlite3").verbose();
// const { v4: uuidv4 } = require("uuid");
// const fs = require("fs");

// const BOT_TOKEN = "7828539709:AAGhAPlSRvHcEf-SOSeoFS-36DWJmGxFWRU";  // ← توکن ربات
// const ADMIN_PASSWORD = "Amir.2006";               // ← رمز ورود پنل ادمین
// const CARD_NUMBER = "6219861819278689";     // ← شماره کارت
// const OWNER_NAME = "به نام: امیر علیزاده";       // ← اسم صاحب کارت
// const MAX_USAGE = 80 * 1024 * 1024 * 1024;    // 80GB حجم برای محدودیت دانلود
// const LINK_EXPIRATION = 6 * 60 * 60 * 1000;   // 6 ساعت تا منقضی شدن لینک


// const bot = new TelegramBot(BOT_TOKEN, { polling: true });
// const app = express();
// const PORT = 3000;

// // ذخیره‌سازی فایل‌ها
// const upload = multer({ dest: "uploads/" });

// // دیتابیس
// const db = new sqlite3.Database("./database.db");

// // ایجاد جدول‌ها
// db.run(`CREATE TABLE IF NOT EXISTS users (
//     id INTEGER PRIMARY KEY,
//     username TEXT,
//     allowed INTEGER DEFAULT 0,
//     used BIGINT DEFAULT 0
// )`);

// db.run(`CREATE TABLE IF NOT EXISTS links (
//     id TEXT,
//     file TEXT,
//     expires BIGINT
// )`);

// // =========================
// //       EXPRESS SERVER
// // =========================

// app.get("/download/:id", (req, res) => {
//     const id = req.params.id;

//     db.get("SELECT * FROM links WHERE id = ?", [id], (err, row) => {
//         if (!row) return res.send("❌ لینک معتبر نیست یا منقضی شده.");

//         if (Date.now() > row.expires) {
//             db.run("DELETE FROM links WHERE id = ?", [id]);
//             return res.send("⛔ زمان لینک تمام شده.");
//         }

//         res.download(row.file);
//     });
// });

// app.listen(PORT, () => console.log("SERVER RUNNING ON PORT", PORT));

// // =========================
// //      TELEGRAM BOT
// // =========================

// // پیام خوش‌آمدگویی
// bot.onText(/\/start/, (msg) => {
//     const chatId = msg.chat.id;

//     db.run(
//         "INSERT OR IGNORE INTO users(id, username) VALUES (?,?)",
//         [chatId, msg.from.username || ""]
//     );

//     bot.sendMessage(
//         chatId,
//         `سلام رفیق 😊  
// به ربات لینک‌ساز خوش اومدی.  
// با این ربات هر فایلی بدی درجا برات لینک دانلود سریع می‌سازه!

// اگر اشتراک نداری اول باید بگیری 👇`,
//         {
//             reply_markup: {
//                 inline_keyboard: [
//                     [{ text: "💳 خرید اشتراک", callback_data: "buy" }],
//                     [{ text: "❓ راهنما", callback_data: "help" }]
//                 ]
//             }
//         }
//     );
// });

// // خرید اشتراک
// bot.on("callback_query", (q) => {
//     const chatId = q.message.chat.id;

//     if (q.data === "buy") {
//         bot.sendMessage(
//             chatId,
//             `💳 **راهنمای خرید اشتراک**

// شماره کارت:
// \`${CARD_NUMBER}\`

// ${OWNER_NAME}

// بعد از واریز، همین الان این آیدی عددی‌ و فیش واریزت رو برای مدیر بفرست:

// **${chatId}**

// تا اشتراکت فعال بشه 🌟
// `,
//             { parse_mode: "Markdown" }
//         );
//     }

//     if (q.data === "help") {
//         bot.sendMessage(chatId, "هر فایلی بفرستی، برات لینک دانلود می‌سازم 😎");
//     }
// });

// // =========================
// //        ADMIN PANEL
// // =========================

// let waitingForPassword = {};
// let adminLogged = {};

// bot.onText(/\/admin/, (msg) => {
//     const id = msg.chat.id;

//     waitingForPassword[id] = true;
//     bot.sendMessage(id, "لطفاً رمز ورود ادمین را وارد کنید:");
// });

// bot.on("message", (msg) => {
//     const id = msg.chat.id;
//     const text = msg.text;

//     // ورود به پنل
//     if (waitingForPassword[id]) {
//         if (text === ADMIN_PASSWORD) {
//             adminLogged[id] = true;
//             waitingForPassword[id] = false;

//             bot.sendMessage(
//                 id,
//                 "😍 ورود موفقیت‌آمیز!\n\nلیست دستورات:\n\n" +
//                 "/approve <id> → تایید اشتراک\n" +
//                 "/remove <id> → حذف اشتراک\n" +
//                 "/reset <id> → ریست حجم\n" +
//                 "/users → لیست کاربران\n" +
//                 "/logout → خروج"
//             );
//         } else {
//             bot.sendMessage(id, "❌ رمز اشتباه بود!");
//             waitingForPassword[id] = false;
//         }
//         return;
//     }

//     // ادمین نباشه → بیخیال
//     if (!adminLogged[id]) return;

//     if (text.startsWith("/approve")) {
//         let uid = text.split(" ")[1];
//         db.run("UPDATE users SET allowed = 1 WHERE id = ?", [uid]);
//         bot.sendMessage(id, "✔️ اشتراک فعال شد.");
//         bot.sendMessage(uid, "اشتراکت تایید شد رفیق 🎉!");
//     }

//     if (text.startsWith("/remove")) {
//         let uid = text.split(" ")[1];
//         db.run("UPDATE users SET allowed = 0 WHERE id = ?", [uid]);
//         bot.sendMessage(id, "❌ اشتراک لغو شد.");
//         bot.sendMessage(uid, "اشتراکت غیرفعال شد.");
//     }

//     if (text.startsWith("/reset")) {
//         let uid = text.split(" ")[1];
//         db.run("UPDATE users SET used = 0 WHERE id = ?", [uid]);
//         bot.sendMessage(id, "🔄 حجم ریست شد.");
//     }

//     if (text === "/users") {
//         db.all("SELECT * FROM users", [], (err, rows) => {
//             let txt = "📋 لیست کاربران:\n\n";
//             rows.forEach((u) => {
//                 txt += `${u.id} | allowed: ${u.allowed} | used: ${(u.used / 1024 / 1024).toFixed(2)}MB\n`;
//             });
//             bot.sendMessage(id, txt);
//         });
//     }

//     if (text === "/logout") {
//         adminLogged[id] = false;
//         bot.sendMessage(id, "✔️ از پنل خارج شدی.");
//     }
// });

// // =========================
// //       FILE HANDLER
// // =========================

// bot.on("document", async (msg) => {
//     const chatId = msg.chat.id;
//     const file = msg.document;

//     // چک اشتراک
//     db.get("SELECT * FROM users WHERE id = ?", [chatId], async (err, user) => {
//         if (!user || user.allowed === 0)
//             return bot.sendMessage(chatId, "❌ اشتراک نداری رفیق. از دکمه خرید استفاده کن.");

//         // حجم جدید
//         const newUsage = user.used + file.file_size;

//         if (newUsage > MAX_USAGE)
//             return bot.sendMessage(chatId, "⛔ سقف ۸۰ گیگ پر شده.");

//         // ذخیره حجم
//         db.run("UPDATE users SET used = ? WHERE id = ?", [newUsage, chatId]);

//         // دانلود فایل
//         const link = await bot.getFileLink(file.file_id);
//         const filePath = `uploads/${uuidv4()}-${file.file_name}`;

//         const res = await fetch(link);
//         const buffer = Buffer.from(await res.arrayBuffer());
//         fs.writeFileSync(filePath, buffer);

//         // ساخت لینک دانلود
//         const linkId = uuidv4();
//         db.run("INSERT INTO links(id, file, expires) VALUES (?,?,?)", [
//             linkId,
//             filePath,
//             Date.now() + LINK_EXPIRATION
//         ]);

//         bot.sendMessage(chatId, `🔥 لینکت آماده‌ست:\n\nhttp://YOUR_DOMAIN/download/${linkId}`);
//     });
// });

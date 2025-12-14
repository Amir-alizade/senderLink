const TelegramBot = require("node-telegram-bot-api");
const sqlite3 = require("sqlite3").verbose();
const { v4: uuidv4 } = require("uuid");

const BOT_TOKEN = "7828539709:AAGhAPlSRvHcEf-SOSeoFS-36DWJmGxFWRU";  // ← توکن ربات
// const BOT_TOKEN = "توکن_اینجا";
const ADMIN_PASSWORD = "Amir.2006";
const CARD_NUMBER = "5022291568542730";
const OWNER_NAME = "به نام: فاطمه مرادی";
const UserName = '@Abrozin3';
const MAX_USAGE = 80 * 1024 * 1024 * 1024; // 80GB
const LINK_EXPIRATION = 6 * 60 * 60 * 1000; // 6 ساعت

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

// دیتابیس
const db = new sqlite3.Database("./database.db");

// ایجاد جدول‌ها (کاملاً درست)
db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT,
    allowed INTEGER DEFAULT 0,
    used BIGINT DEFAULT 0
)`);

db.run(`CREATE TABLE IF NOT EXISTS links (
    id TEXT,
    link TEXT,
    expires BIGINT
)`);

// =========================
//      START MESSAGE
// =========================

bot.onText(/\/start/, (msg) => {
    const id = msg.chat.id;

    db.run(
        "INSERT OR IGNORE INTO users(id, username) VALUES (?, ?)",
        [id, msg.from.username || ""]
    );

    bot.sendMessage(
        id,
        `سلام رفیق 😊  
به ربات لینک‌ساز خوش اومدی!

🔥 هر فایلی بده → لینک مستقیم تحویل بگیر  

اول اشتراک بگیر 👇`,
        {
            reply_markup: {
                inline_keyboard: [
                    [{ text: "💳 خرید اشتراک", callback_data: "buy" }],
                    [{ text: "❓ راهنما", callback_data: "help" }],
                ],
            },
        }
    );
});

// =========================
//         CALLBACKS
// =========================

bot.on("callback_query", (q) => {
    const id = q.message.chat.id;

    if (q.data === "buy") {
        bot.sendMessage(
            id,
            `💳 **اطلاعات خرید اشتراک**
            \n
آیدی مدیر:
\`${UserName}\`

شماره کارت:
\`${CARD_NUMBER}\`
${OWNER_NAME}

بعد از واریز، این آیدی عددی و عکس فیش واریز رو برای مدیر بفرست:

🔹 **${id}**`,
            { parse_mode: "Markdown" }
        );
    }

    if (q.data === "help") {
        bot.sendMessage(id, "هر فایلی بدی برات لینک مستقیم می‌سازم 😎");
    }
});

// =========================
//       ADMIN PANEL
// =========================

let waiting = {};
let logged = {};

bot.onText(/\/admin/, (msg) => {
    const id = msg.chat.id;
    waiting[id] = true;
    bot.sendMessage(id, "رمز پنل ادمین؟");
});

// فقط پیام‌های ادمین
bot.on("message", (msg) => {
    const id = msg.chat.id;
    const text = msg.text;

    if (!text) return; // فقط پیام متنی برای ادمین

    // ورود
    if (waiting[id]) {
        waiting[id] = false;

        if (text === ADMIN_PASSWORD) {
            logged[id] = true;
            bot.sendMessage(
                id,
                "✔ ورود موفق!\n\n" +
                    "/approve <id>\n/remove <id>\n/reset <id>\n/users\n/logout"
            );
        } else {
            bot.sendMessage(id, "❌ رمز اشتباهه");
        }
        return;
    }

    // فقط اگر ادمین باشد
    if (!logged[id]) return;

    if (text.startsWith("/approve")) {
        let uid = text.split(" ")[1];
        db.run("UPDATE users SET allowed = 1 WHERE id = ?", [uid]);
        bot.sendMessage(id, "✔ اشتراک فعال شد.");
        bot.sendMessage(
            uid,
            `اشتراکت فعال شد رفیق 🎉  
فایل بفرست تا لینک مستقیم بسازم!`
        );
    }

    if (text.startsWith("/remove")) {
        let uid = text.split(" ")[1];
        db.run("UPDATE users SET allowed = 0 WHERE id = ?", [uid]);
        bot.sendMessage(id, "❌ اشتراک لغو شد.");
        bot.sendMessage(uid, "اشتراکت غیرفعال شد.");
    }

    if (text.startsWith("/reset")) {
        let uid = text.split(" ")[1];
        db.run("UPDATE users SET used = 0 WHERE id = ?", [uid]);
        bot.sendMessage(id, "🔄 حجم ریست شد.");
        bot.sendMessage(uid, "حجمت ریست شد ✔");
    }

    if (text === "/users") {
        db.all("SELECT * FROM users", [], (err, rows) => {
            let out = "📋 کاربران:\n\n";
            rows.forEach((u) => {
                out += `${u.id} | allowed:${u.allowed} | used:${(
                    u.used /
                    1024 /
                    1024
                ).toFixed(1)}MB\n`;
            });
            bot.sendMessage(id, out);
        });
    }

    if (text === "/logout") {
        delete logged[id];
        bot.sendMessage(id, "خارج شدی ✔");
    }
});

// =========================
// 🔥 FILE HANDLER
// =========================

async function handleFile(msg, fileObject) {
    const id = msg.chat.id;

    db.get("SELECT * FROM users WHERE id = ?", [id], async (err, user) => {
        if (!user || user.allowed === 0)
            return bot.sendMessage(
                id,
                "❌ شما اشتراک فعال ندارید.\nبرای استفاده باید اشتراک تهیه کنید."
            );

        const newUsage = user.used + fileObject.file_size;

        if (newUsage > MAX_USAGE)
            return bot.sendMessage(id, "⛔ سقف ۸۰ گیگ پر شده.");

        db.run("UPDATE users SET used = ? WHERE id = ?", [newUsage, id]);

        // گرفتن لینک مستقیم
        const fileUrl = await bot.getFileLink(fileObject.file_id);

        const linkId = uuidv4();
        const expires = Date.now() + LINK_EXPIRATION;

        db.run("INSERT INTO links(id, link, expires) VALUES (?,?,?)", [
            linkId,
            fileUrl,
            expires,
        ]);

        bot.sendMessage(
            id,
            `🔥 لینکت ساخته شد!

🔗 ${fileUrl}

⏳ اعتبار: ۶ ساعت  
📦 استفاده شده: ${(newUsage / 1024 / 1024 / 1024).toFixed(2)}GB  
💾 باقی‌مانده: ${(
                (MAX_USAGE - newUsage) /
                1024 /
                1024 /
                1024
            ).toFixed(2)}GB`
        );
    });
}

// انواع فایل‌ها
bot.on("document", (msg) => handleFile(msg, msg.document));
bot.on("photo", (msg) =>
    handleFile(msg, msg.photo[msg.photo.length - 1])
);
bot.on("video", (msg) => handleFile(msg, msg.video));
bot.on("audio", (msg) => handleFile(msg, msg.audio));

// پیام‌های غیر فایل برای کاربران معمولی
bot.on("text", (msg) => {
    const id = msg.chat.id;
    const text = msg.text;

    if (text.startsWith("/")) return; // دستورات رو رد نکنه

    db.get("SELECT allowed FROM users WHERE id = ?", [id], (err, user) => {
        if (!user || user.allowed === 0) {
            bot.sendMessage(id, "برای استفاده از ربات باید اشتراک فعال داشته باشی.");
        } else {
            bot.sendMessage(id, "فقط فایل بفرست تا برات لینک بسازم 😊");
        }
    });
});

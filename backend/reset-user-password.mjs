// بازنشانی رمز عبور با دسترسی سرور (از جمله برای مدیر سیستمی که رمز خود را فراموش کرده است).
// اجرا از ریشهٔ پروژه:
//   node --env-file=private/api.env backend/reset-user-password.mjs
// این ابزار رمز را از تاریخچه و گزارش‌ها پنهان نگه می‌دارد، رمز را اعتبارسنجی می‌کند،
// نشست‌های کاربر را پایان می‌دهد و رویداد را در audit_log ثبت می‌کند.
import readline from "node:readline";
import { pool, rows, transaction, json } from "./db.mjs";
import { passwordHash, verifyPassword } from "./core.mjs";
import { endUserSessions } from "./auth-events.mjs";

if (!process.env.DB_PASSWORD) {
  console.error("ابتدا متغیرهای پایگاه داده را با --env-file بارگذاری کنید.");
  process.exit(1);
}

const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: interactive,
});
let muted = false;
if (interactive) {
  const rawWrite = rl._writeToOutput ? rl._writeToOutput.bind(rl) : () => {};
  rl._writeToOutput = (text) => {
    if (!muted) rawWrite(text);
  };
}
function ask(query, hidden = false) {
  return new Promise((resolve) => {
    process.stdout.write(query);
    muted = hidden;
    rl.question("", (answer) => {
      muted = false;
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

try {
  const username = (await ask("نام کاربری حساب موردنظر (مثلاً admin): "))
    .trim()
    .toLowerCase();
  if (!username) throw new Error("نام کاربری لازم است.");
  const password = await ask("رمز عبور جدید: ", true);
  const again = await ask("تکرار رمز عبور جدید: ", true);
  if (password !== again) throw new Error("رمزها یکسان نیستند.");
  const newHash = await passwordHash(password); // سیاست رمز: ۸ تا ۱۲۸ نویسه، حروف بزرگ و کوچک، رقم و علامت خاص
  console.log(
    "\nهشدار: با این کار نشست‌های فعلی این حساب بسته می‌شود و رمز قبلی دیگر کار نمی‌کند.",
  );
  const confirm = (await ask("برای ادامه کلمهٔ بله را بنویسید: ")).trim();
  if (confirm !== "بله") throw new Error("لغو شد؛ هیچ تغییری ذخیره نشد.");

  const result = await transaction(async (db) => {
    const [user] = await rows(
      db,
      "SELECT id,username,name,role_code,password_hash,auth_version,active FROM users WHERE username=? FOR UPDATE",
      [username],
    );
    if (!user) throw new Error("کاربر پیدا نشد.");
    if (await verifyPassword(password, user.password_hash))
      throw new Error("رمز جدید باید با رمز قبلی متفاوت باشد.");
    const revoked = await endUserSessions(db, {
      userId: user.id,
      actorId: null,
      ip: null,
      reason: "offline_password_reset",
    });
    await rows(
      db,
      "UPDATE users SET password_hash=?,auth_version=auth_version+1 WHERE id=?",
      [newHash, user.id],
    );
    const [after] = await rows(
      db,
      "SELECT auth_version,version FROM users WHERE id=?",
      [user.id],
    );
    const audit = await rows(
      db,
      "INSERT INTO audit_log(actor_id,action,entity_type,entity_id,payload) VALUES (NULL,'auth.password_reset','user',?,?)",
      [
        String(user.id),
        json({
          scope: "application",
          username: user.username,
          role: user.role_code,
          reason: "offline_server_reset",
          source: "backend/reset-user-password.mjs",
          sessions_invalidated: revoked,
          auth_version_before: user.auth_version,
          auth_version_after: after.auth_version,
          record_version: after.version,
          occurred_at_utc: new Date().toISOString(),
        }),
      ],
    );
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role_code,
      active: !!user.active,
      revoked,
      authVersion: after.auth_version,
      auditId: audit.insertId,
    };
  });
  console.log(
    `رمز کاربر «${result.username}» (${result.name} — ${result.role}) بازنشانی شد. نشست‌های بسته‌شده: ${result.revoked}. شناسهٔ گزارش: ${result.auditId}.`,
  );
  if (!result.active)
    console.log("توجه: این حساب غیرفعال است؛ تا فعال‌شدن، ورود ممکن نیست.");
} catch (error) {
  console.error(
    "بازنشانی انجام نشد:",
    error?.status ? error.message : error?.message || "خطای ناشناخته",
  );
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}

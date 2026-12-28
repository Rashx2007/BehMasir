import { workflowView, workflowMutation } from './workflow-http.mjs';
import { setWorkflowSchemaVersion } from './workflow-storage.mjs';
import { assertWorkflowSchema } from './workflow-install-plan.mjs';
import { readSnapshot } from './scoped-routes.mjs';
import { assertScopedRoute, SCOPED_READ_VERSION } from "./scoped-routes.mjs";
import { assertUnitAccessSchema } from "./unit-access.mjs";
import { assertUnitTreeSchema } from "./unit-tree.mjs";
import {
  attemptLogin,
  authEvent,
  endUserSessions,
  expireSessionBatch,
  logoutSession,
  requestIp,
  resolveSession,
} from "./auth-events.mjs";
import { deletedVehicles, emergencyPreview } from "./fleet-recovery.mjs";
import { assertHistorySchema, setHistoryActor } from "./history-context.mjs";
import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { pool, rows, transaction, audit } from "./db.mjs";
import { hash, fail, passwordHash, verifyPassword } from "./core.mjs";
import { snapshot, historyPage, unitReports, mutate } from "./domain.mjs";
import { assertVehicleTypesSchema } from "./vehicle-types.mjs";
import { sessionCookieName } from "./session-config.mjs";
const ORIGIN = process.env.APP_ORIGIN;
if (!ORIGIN || !/^https:\/\//.test(ORIGIN))
  throw new Error("APP_ORIGIN باید مبدأ HTTPS واقعی باشد.");
if (
  process.env.TRUST_LOCAL_PROXY !== undefined &&
  !["0", "1"].includes(process.env.TRUST_LOCAL_PROXY)
) {
  throw new Error("TRUST_LOCAL_PROXY must be 0 or 1.");
}
const clientIp = (req) => requestIp(req, process.env.TRUST_LOCAL_PROXY === "1");
const cookieName = sessionCookieName();
const sessionCookie = (token) =>
  `${cookieName}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=28800`;
const expiredCookie = `${cookieName}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`;
const send = (res, status, body, headers = {}) => {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    ...headers,
  });
  res.end(JSON.stringify(body));
};
async function body(req) {
  if (!(req.headers["content-type"] || "").startsWith("application/json"))
    fail(415, "نوع داده باید JSON باشد.");
  let n = 0,
    data = "";
  for await (const chunk of req) {
    n += chunk.length;
    if (n > 65536) fail(413, "حجم درخواست زیاد است.");
    data += chunk;
  }
  try {
    const v = JSON.parse(data || "{}");
    if (!v || typeof v !== "object" || Array.isArray(v))
      fail(422, "بدنه معتبر نیست.");
    return v;
  } catch (e) {
    if (e.status) throw e;
    fail(400, "ساختار JSON معتبر نیست.");
  }
}
function cookie(req) {
  const pairs = String(req.headers.cookie || "")
    .split(";")
    .map((x) => x.trim());
  const raw = pairs
    .find((x) => x.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
  return /^[0-9a-f]{64}$/.test(raw || "") ? raw : null;
}
async function session(req) {
  const token = cookie(req);
  return token
    ? resolveSession({
        pool,
        run: transaction,
        tokenHash: hash(token),
        ip: clientIp(req),
      })
    : null;
}
function origin(req) {
  if (req.headers.origin !== ORIGIN) fail(403, "مبدأ درخواست مجاز نیست.");
}
function csrf(req, s) {
  origin(req);
  const a = Buffer.from(String(req.headers["x-csrf-token"] || "")),
    b = Buffer.from(s.csrf_token);
  if (a.length !== b.length || !timingSafeEqual(a, b))
    fail(403, "توکن امنیتی معتبر نیست؛ صفحه را تازه کنید.");
}
let activeLogins = 0;
async function login(req, res, b) {
  const ip = clientIp(req);
  try {
    origin(req);
  } catch (error) {
    await authEvent(pool, "auth.login_rejected", {
      username: b.username,
      ip,
      reason: "bad_origin",
    });
    throw error;
  }
  if (activeLogins >= 2) {
    await authEvent(pool, "auth.login_rejected", {
      username: b.username,
      ip,
      reason: "server_busy",
    });
    fail(429, "چند لحظه بعد دوباره تلاش کنید.");
  }
  activeLogins++;
  try {
    const result = await attemptLogin({
      pool,
      run: transaction,
      credentials: b,
      ip,
    });
    if (result.status !== 200)
      return send(
        res,
        result.status,
        { error: result.error },
        result.retryAfter ? { "Retry-After": String(result.retryAfter) } : {},
      );
    return send(
      res,
      200,
      { ok: true },
      { "Set-Cookie": sessionCookie(result.token) },
    );
  } finally {
    activeLogins--;
  }
}
let workflowAvailable = false;
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://127.0.0.1"),
      path = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "");
    if (!url.pathname.startsWith("/api/")) fail(404, "مسیر پیدا نشد.");
    if (req.method === "GET" && path === "health") {
      await rows(pool, "SELECT 1");
      return send(res, 200, {
        ok: true,
        scopedUnitReadVersion: SCOPED_READ_VERSION,
        workflowVersion: workflowAvailable ? 1 : 0,
      });
    }
    if (req.method === "POST" && path === "login") {
      let credentials;
      try {
        credentials = await body(req);
      } catch (error) {
        await authEvent(pool, "auth.login_rejected", {
          ip: clientIp(req),
          reason: "invalid_request",
        });
        throw error;
      }
      return await login(req, res, credentials);
    }
    const s = await session(req);
    if (!s) fail(401, "دوباره وارد حساب شوید.");
    assertScopedRoute(s, req.method, path);
    if (req.method === "GET" && path === "workflow") {
      if (!workflowAvailable) fail(409, 'ساختار گردش درخواست نصب نشده است.');
      return send(res, 200, await readSnapshot(pool, db => workflowView(db, s, url.searchParams.get('before'))));
    }
    if (req.method === "GET" && path === "state") {
      const wf = workflowAvailable ? (await rows(pool, 'SELECT enabled FROM workflow_settings WHERE id=1'))[0] : null;
      const workflowFlags = { workflowVersion: workflowAvailable ? 1 : 0, workflowEnabled: Number(wf?.enabled) === 1 };
      // Never use revision-only cache for scoped users: direct grant revocation
      // may not change app_meta. Recompute both access and data on every read.
      if (s.role_code === "unit_manager")
        return send(res, 200, {
          ...(await snapshot(s)),
          ...workflowFlags,
          csrfToken: s.csrf_token,
          sessionExpiresAt: new Date(
            s.expires_at.replace(" ", "T") + "Z",
          ).getTime(),
        });
      const rev = (
        await rows(pool, "SELECT revision FROM app_meta WHERE id=1")
      )[0].revision;
      const same = String(url.searchParams.get("revision")) === String(rev);
      return send(res, 200, {
        ...(same ? { unchanged: true } : await snapshot(s)),
        ...workflowFlags,
        csrfToken: s.csrf_token,
        sessionExpiresAt: new Date(
          s.expires_at.replace(" ", "T") + "Z",
        ).getTime(),
      });
    }
    if (req.method === "GET" && path === "unit-reports")
      return send(res, 200, await unitReports(s));
    if (req.method === "GET" && path === "history")
      return send(
        res,
        200,
        await historyPage(s, url.searchParams.get("before")),
      );
    if (req.method === "GET" && path === "vehicles/deleted") {
      return send(
        res,
        200,
        await deletedVehicles(pool, s, url.searchParams.get("before")),
      );
    }
    const emergencyMatch = /^vehicles\/(\d+)\/emergency-preview$/.exec(path);
    if (req.method === "GET" && emergencyMatch) {
      return send(
        res,
        200,
        await emergencyPreview(
          pool,
          s,
          emergencyMatch[1],
          url.searchParams.get("version"),
        ),
      );
    }
    if (!["POST", "PUT", "DELETE"].includes(req.method))
      fail(405, "روش درخواست مجاز نیست.");
    csrf(req, s);
    const b = await body(req);
    if (path === "logout" && req.method === "POST") {
      await transaction((db) => logoutSession(db, s, clientIp(req)));
      return send(res, 200, { ok: true }, { "Set-Cookie": expiredCookie });
    }
    if (path === "password" && req.method === "POST") {
      if (!(await verifyPassword(b.oldPassword, s.password_hash)))
        fail(422, "رمز فعلی درست نیست.");
      const ph = await passwordHash(b.newPassword);
      await transaction(async (db) => {
        const fresh = (
          await rows(db, "SELECT auth_version,active FROM users WHERE id=?", [
            s.id,
          ])
        )[0];
        if (!fresh || !fresh.active || fresh.auth_version !== s.auth_version)
          fail(409, "حساب تغییر کرده است؛ دوباره وارد شوید.");
        await setHistoryActor(db, s.id);
        await rows(
          db,
          "UPDATE users SET password_hash=?,auth_version=auth_version+1,version=version+1 WHERE id=?",
          [ph, s.id],
        );
        await endUserSessions(db, {
          userId: s.id,
          excludeTokenHash: s.token_hash,
          actorId: s.id,
          ip: clientIp(req),
          reason: "password_changed",
        });
        await rows(
          db,
          "UPDATE sessions SET auth_version=auth_version+1 WHERE token_hash=?",
          [s.token_hash],
        );
        const [refreshedSession] = await rows(
          db,
          "SELECT created_at,expires_at FROM sessions WHERE token_hash=?",
          [s.token_hash],
        );
        if (!refreshedSession)
          fail(409, "نشست تغییر کرده است؛ دوباره وارد شوید.");
        await authEvent(db, "auth.session_refreshed", {
          actorId: s.id,
          userId: s.id,
          username: s.username,
          ip: clientIp(req),
          reason: "password_changed",
          sessionCreatedAt: refreshedSession.created_at,
          sessionExpiresAt: refreshedSession.expires_at,
        });
        await audit(db, s, "auth.password_changed", "user", s.id);
      });
      return send(res, 200, { ok: true });
    }
    if (path.startsWith('workflow/')) {
      if (!workflowAvailable) fail(409, 'ساختار گردش درخواست نصب نشده است.');
      if (req.method !== 'POST') fail(405, 'روش گردش درخواست مجاز نیست.');
      return send(res, 200, await transaction(db => workflowMutation(db, s, path, b, req.headers['idempotency-key'])));
    }
    return send(
      res,
      200,
      await mutate(
        s,
        req.method,
        path,
        b,
        req.headers["idempotency-key"],
        clientIp(req),
      ),
    );
  } catch (e) {
    const known = e.status;
    const conflict = [
      "ER_DUP_ENTRY",
      "ER_ROW_IS_REFERENCED_2",
      "ER_CHECK_CONSTRAINT_VIOLATED",
      "ER_NO_REFERENCED_ROW_2",
    ].includes(e.code);
    const status =
      known ||
      (conflict
        ? 409
        : e.code === "ER_LOCK_DEADLOCK" || e.code === "ER_LOCK_WAIT_TIMEOUT"
          ? 409
          : 500);
    if (status === 500)
      console.error(
        JSON.stringify({
          time: new Date().toISOString(),
          code: e.code || "ERROR",
        }),
      );
    if (!res.headersSent)
      send(res, status, {
        error: known
          ? e.message
          : status === 409
            ? "رکورد تکراری است، وابستگی دارد یا هم‌زمان تغییر کرده است."
            : "خطای سمت سرور؛ با مسئول سیستم تماس بگیرید.",
      });
  }
});
server.requestTimeout = 15000;
server.headersTimeout = 10000;
try {
  await assertVehicleTypesSchema(pool);
  await assertHistorySchema(pool);
  await assertUnitTreeSchema(pool);
  await assertUnitAccessSchema(pool);
  const [workflowSchema] = await rows(pool, 'SELECT MAX(version) version FROM schema_migrations');
  if (Number(workflowSchema.version) >= 5) {
    await assertWorkflowSchema(pool);
    setWorkflowSchemaVersion(Number(workflowSchema.version));
    workflowAvailable = true;
  }
} catch (e) {
  await pool.end();
  throw e;
}
server.on("error", async (e) => {
  const port = Number(process.env.PORT || 3000);
  if (e.code === "EADDRINUSE") {
    console.error(
      `API port ${port} is already in use. Close the other program or change PORT in private/api.env.`,
    );
  } else {
    console.error("API server error:", e.message);
  }
  try {
    await pool.end();
  } catch {}
  process.exit(1);
});
server.listen(Number(process.env.PORT || 3000), "127.0.0.1", () =>
  console.log("BehMasir API on loopback"),
);
const cleanup = setInterval(async () => {
  try {
    for (let i = 0; i < 5; i++) {
      if ((await transaction((db) => expireSessionBatch(db))) < 200) break;
    }
    await rows(
      pool,
      "DELETE FROM login_limits WHERE window_start<UTC_TIMESTAMP(3)-INTERVAL 1 DAY LIMIT 1000",
    );
    await rows(
      pool,
      "DELETE FROM idempotency_keys WHERE created_at<UTC_TIMESTAMP(3)-INTERVAL 30 DAY LIMIT 1000",
    );
  } catch (e) {
    console.error("cleanup", e.code);
  }
}, 3600000);
cleanup.unref();
process.on("SIGTERM", () => {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});

// Additive schema 005 -> 006 migration for package types and temperature condition.
// Run only after a verified database backup. Root/DDL credentials are read from
// stdin JSON {"password":"..."} (never argv or files). The app account cannot DDL.
import mysql from "mysql2/promise";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const sqlPath = join(root, "sql/006_request_package_temperature_TEST_ONLY.sql");
const specPath = join(root, "sql/006_request_package_temperature_spec_TEST_ONLY.json");
const sql = (await readFile(sqlPath, "utf8")).replace(/\r\n/g, "\n");
const spec = JSON.parse(await readFile(specPath, "utf8"));
if (spec.schema_version !== 6 || spec.from_version !== 5) throw Error("MIGRATION_SPEC_INVALID");
if (createHash("sha256").update(sql).digest("hex") !== spec.sql_sha256) throw Error("MIGRATION_SQL_HASH_MISMATCH");
const statements = sql.split(/\n-- @statement\n/).slice(1).map((x) => x.trim());
if (statements.length !== spec.statement_count || statements.length !== 8) throw Error("MIGRATION_PLAN_MISMATCH");

const env = Object.fromEntries(
  (await readFile(join(root, "private/api.env"), "utf8"))
    .split(/\r?\n/)
    .filter((x) => x.includes("=") && !x.trim().startsWith("#"))
    .map((x) => {
      const i = x.indexOf("=");
      return [x.slice(0, i).trim(), x.slice(i + 1).trim()];
    }),
);
let db;
let locked = false;
try {
  process.stdin.setEncoding("utf8");
  let input = "";
  for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 8192) throw Error("INVALID_INPUT");
  }
  const secret = JSON.parse(input.replace(/^\uFEFF/, ""));
  if (typeof secret.password !== "string" || !secret.password) throw Error("PASSWORD_REQUIRED");
  db = await mysql.createConnection({
    host: env.DB_HOST || "127.0.0.1",
    port: Number(env.DB_PORT || 3306),
    user: process.env.MIGRATION_DB_USER || "root",
    password: secret.password,
    database: env.DB_NAME,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true,
    multipleStatements: false,
  });
  secret.password = "";
  await db.query("SET time_zone='+00:00'");
  const [server] = (await db.query("SELECT VERSION() version,DATABASE() db"))[0];
  if (!/^8\.4\./.test(server.version) || /MariaDB/i.test(server.version)) throw Error("MYSQL84_REQUIRED");
  const [[lock]] = await db.query("SELECT GET_LOCK('behmasir.workflow_006',0) acquired");
  if (Number(lock.acquired) !== 1) throw Error("MIGRATION_LOCK_BUSY");
  locked = true;
  const [versions] = await db.query("SELECT version FROM schema_migrations ORDER BY version");
  const list = versions.map((x) => Number(x.version));
  if (list.join(",") !== "1,2,3,4,5") throw Error("EXPECTED_SCHEMA_5_ONLY");
  const [cols] = await db.query(
    "SELECT COLUMN_NAME name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='workflow_requests' AND COLUMN_NAME='temperature_requirement'",
    [env.DB_NAME],
  );
  if (cols.length) throw Error("TEMPERATURE_COLUMN_ALREADY_EXISTS");
  await db.query("SET @behmasir_actor_id=NULL");
  await db.query("SET @behmasir_change_id=UUID()");
  for (let i = 0; i < statements.length; i++) {
    await db.query(statements[i]);
    console.log(`Workflow 006 DDL ${i + 1}/${statements.length}: OK`);
  }
  const [afterTriggers] = await db.query(
    "SELECT TRIGGER_NAME name FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=? AND TRIGGER_NAME IN ('bh5_wr_bu','bh5_wr_ai','bh5_wr_au') ORDER BY TRIGGER_NAME",
    [env.DB_NAME],
  );
  if (afterTriggers.length !== 3) throw Error("TRIGGER_VERIFICATION_FAILED");
  const [[check]] = await db.query(
    "SELECT COLUMN_NAME name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='workflow_requests' AND COLUMN_NAME='temperature_requirement'",
    [env.DB_NAME],
  );
  if (!check) throw Error("COLUMN_VERIFICATION_FAILED");
  await db.query("INSERT INTO schema_migrations(version) VALUES (6)");
  console.log("READY: schema=6; package types and temperature condition installed; existing rows preserved.");
} catch (error) {
  console.error("STOP:", error.code || (/^[A-Z0-9_]+$/.test(error.message || "") ? error.message : "MIGRATION_FAILED"));
  process.exitCode = 1;
} finally {
  if (db) {
    try {
      if (locked) await db.query("DO RELEASE_LOCK('behmasir.workflow_006')");
    } catch {}
    await db.end();
  }
}

// Additive schema 005 -> 006 migration for package types and temperature condition.
// Run only after a verified database backup. Root/DDL credentials are read from
// stdin JSON {"password":"..."} (never argv or files). The app account cannot DDL.
// The runner inspects the real schema before every run: a rerun continues only the
// missing statements, reports a complete schema 6 as already installed, and stops
// with an explicit code if it finds an unknown or inconsistent partial state.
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
if (statements.length !== spec.statement_count || statements.length !== 10) throw Error("MIGRATION_PLAN_MISMATCH");

const TRIGGERS = ["bh5_wr_bu", "bh5_wr_ai", "bh5_wr_au"];
const STEP_LABELS = [
  "drop old ck_wr_package",
  "add temperature_requirement column",
  "add ck_wr_package constraint",
  "add ck_wr_temperature constraint",
  "drop old bh5_wr_bu",
  "drop old bh5_wr_ai",
  "drop old bh5_wr_au",
  "create bh5_wr_bu",
  "create bh5_wr_ai",
  "create bh5_wr_au",
];
function stop(code) {
  const error = Error(code);
  error.code = code;
  return error;
}
const normalize = (value) => String(value || "").toLowerCase().replace(/\\/g, "").replace(/`/g, "").replace(/_utf8mb4/g, "").replace(/\s+/g, " ");

async function inspect(dbName) {
  const [cols] = await db.query(
    "SELECT COLUMN_NAME name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME='workflow_requests' AND COLUMN_NAME='temperature_requirement'",
    [dbName],
  );
  const [checks] = await db.query(
    `SELECT tc.CONSTRAINT_NAME name, cc.CHECK_CLAUSE clause
       FROM information_schema.TABLE_CONSTRAINTS tc
       JOIN information_schema.CHECK_CONSTRAINTS cc
         ON cc.CONSTRAINT_SCHEMA=tc.CONSTRAINT_SCHEMA AND cc.CONSTRAINT_NAME=tc.CONSTRAINT_NAME
      WHERE tc.TABLE_SCHEMA=? AND tc.TABLE_NAME='workflow_requests' AND tc.CONSTRAINT_TYPE='CHECK'
        AND tc.CONSTRAINT_NAME IN ('ck_wr_package','ck_wr_temperature')`,
    [dbName],
  );
  const [triggers] = await db.query(
    "SELECT TRIGGER_NAME name, ACTION_STATEMENT statement FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=? AND TRIGGER_NAME IN ('bh5_wr_bu','bh5_wr_ai','bh5_wr_au')",
    [dbName],
  );
  return {
    hasColumn: cols.length === 1,
    checks: new Map(checks.map((row) => [row.name, normalize(row.clause)])),
    triggers: new Map(triggers.map((row) => [row.name, normalize(row.statement)])),
  };
}

function plan(state) {
  const pkg = state.checks.get("ck_wr_package") || "";
  const temp = state.checks.get("ck_wr_temperature") || "";
  const pkgNew = ["'medicine'", "'vaccine'", "'lab_sample'"].every((x) => pkg.includes(x));
  const tempNew = temp.includes("temperature_requirement is not null")
    && temp.includes("'medicine'")
    && temp.includes("'vaccine'")
    && temp.includes("'lab_sample'")
    && temp.includes("'cold'")
    && temp.includes("'ambient'");
  if (temp && !tempNew) throw stop("CHECK_CONSTRAINT_INCOMPATIBLE:ck_wr_temperature");
  const pending = new Set();
  const detail = [];
  // 1: drop the old package check only when the old definition is still present.
  if (pkg && !pkgNew) {
    pending.add(1);
    detail[1] = "old check present -> drop";
  } else detail[1] = pkgNew ? "new check already present -> skip" : "no old check -> skip";
  // 2: add the new column only when it is missing.
  if (!state.hasColumn) pending.add(2);
  detail[2] = state.hasColumn ? "column already present -> skip" : "column missing -> add";
  // 3: install the new package check when it is missing or still old.
  if (!pkgNew) pending.add(3);
  detail[3] = pkgNew ? "new check already present -> skip" : "new check missing -> add";
  // 4: install the temperature check when it is missing.
  if (!tempNew) pending.add(4);
  detail[4] = tempNew ? "temperature check already present -> skip" : "temperature check missing -> add";
  for (let i = 0; i < TRIGGERS.length; i++) {
    const name = TRIGGERS[i];
    const body = state.triggers.get(name);
    const triggerNew = body !== undefined && body.includes("temperature_requirement");
    const triggerOld = body !== undefined && !triggerNew;
    // 5..7: drop only an old trigger. An absent trigger means it was already dropped.
    if (triggerOld) pending.add(5 + i);
    detail[5 + i] = triggerOld ? "old trigger present -> drop" : triggerNew ? "new trigger already present -> skip" : "trigger absent -> skip drop";
    // 8..10: create the new trigger when it is missing or still old.
    if (!triggerNew) pending.add(8 + i);
    detail[8 + i] = triggerNew ? "new trigger already present -> skip" : "new trigger missing -> create";
  }
  return { pending, detail, pkgNew, tempNew };
}

async function verifyComplete(dbName) {
  const state = await inspect(dbName);
  const result = plan(state);
  if (result.pending.size) {
    const missing = [...result.pending].sort((a, b) => a - b).map((i) => `${i}:${STEP_LABELS[i - 1]}`);
    throw stop(`SCHEMA_6_VERIFY_FAILED:${missing.join("|")}`);
  }
  return state;
}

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
  const list = versions.map((x) => Number(x.version)).join(",");
  const schema5 = list === "1,2,3,4,5";
  const schema6 = list === "1,2,3,4,5,6";
  if (!schema5 && !schema6) throw stop(`UNEXPECTED_SCHEMA_STATE:${list || "empty"}`);

  const state = await inspect(env.DB_NAME);
  const migration = plan(state);
  if (schema6) {
    if (migration.pending.size) {
      const missing = [...migration.pending].sort((a, b) => a - b).map((i) => `${i}:${STEP_LABELS[i - 1]}`);
      throw stop(`SCHEMA_6_VERIFY_FAILED:${missing.join("|")}`);
    }
    console.log("SCHEMA 006: already complete; no DDL needed.");
    console.log("READY: schema=6; package types and temperature condition installed; existing rows preserved.");
  } else {
    const pendingList = [...migration.pending].sort((a, b) => a - b);
    console.log(`Workflow 006 state: ${pendingList.length}/${statements.length} statements pending.`);
    if (pendingList.length && pendingList.length < statements.length) {
      console.log(`RESUME: partial schema 006 detected; continuing statements: ${pendingList.join(",")}.`);
    }
    for (let i = 0; i < statements.length; i++) {
      const step = i + 1;
      if (!migration.pending.has(step)) {
        console.log(`Workflow 006 DDL ${step}/${statements.length}: SKIP (${migration.detail[step]})`);
        continue;
      }
      await db.query("SET @behmasir_actor_id=NULL");
      await db.query("SET @behmasir_change_id=UUID()");
      await db.query(statements[i]);
      console.log(`Workflow 006 DDL ${step}/${statements.length}: OK (${STEP_LABELS[i]})`);
    }
    await verifyComplete(env.DB_NAME);
    await db.query("INSERT INTO schema_migrations(version) VALUES (6)");
    console.log("READY: schema=6; package types and temperature condition installed; existing rows preserved.");
  }
} catch (error) {
  console.error("STOP:", error.code || (/^[A-Z0-9_:|,-]+$/.test(error.message || "") ? error.message : "MIGRATION_FAILED"));
  process.exitCode = 1;
} finally {
  if (db) {
    try {
      if (locked) await db.query("DO RELEASE_LOCK('behmasir.workflow_006')");
    } catch {}
    await db.end();
  }
}

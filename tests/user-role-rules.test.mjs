import test from "node:test";
import assert from "node:assert/strict";
import { saveUser } from "../backend/domain.mjs";
import { saveWorkflowGrant } from "../backend/workflow-http.mjs";
import { workflowHttpFixture } from "./workflow-http-fixtures.mjs";

const denied = (promise, status) => assert.rejects(promise, (e) => e.status === status);

function userFixture({
  users = [
    { id: 1, name: "مریم احمدی", username: "admin", role_code: "admin", active: 1, auth_version: 1, version: 1, password_hash: "hash-1", unit_id: null },
    { id: 2, name: "رضا فراهانی", username: "fleet", role_code: "dispatcher", active: 1, auth_version: 1, version: 1, password_hash: "hash-2", unit_id: null },
    { id: 3, name: "سارا محمدی", username: "requester", role_code: "requester", active: 1, auth_version: 1, version: 1, password_hash: "hash-3", unit_id: 10 },
  ],
  sessions = {},
} = {}) {
  const state = users.map((u) => ({ ...u }));
  const sessionMap = new Map(
    Object.entries(sessions).map(([id, list]) => [Number(id), list.map((s) => ({ ...s, user_id: Number(id) }))]),
  );
  const writes = [];
  const queries = [];
  const db = {
    async execute(sql, args = []) {
      if ((sql.match(/\?/g) || []).length !== args.length)
        throw new Error("BOUND_PARAMETER_MISMATCH " + sql);
      queries.push([sql, args]);
      if (sql === "SELECT * FROM users WHERE id=?")
        return [state.filter((u) => u.id === Number(args[0])).map((u) => ({ ...u }))];
      if (sql.startsWith("SELECT id FROM users WHERE active=1 AND role_code=? AND id<>?"))
        return [state.filter((u) => Number(u.active) === 1 && u.role_code === args[0] && u.id !== args[1]).map((u) => ({ id: u.id }))];
      if (sql.startsWith("SELECT id FROM users WHERE active=1 AND role_code='admin' AND id<>?"))
        return [state.filter((u) => Number(u.active) === 1 && u.role_code === "admin" && u.id !== args[0]).map((u) => ({ id: u.id }))];
      if (sql.startsWith("SELECT id FROM units WHERE name=?")) return [[{ id: 10 }]];
      if (sql.startsWith("SELECT MAX(version) version")) return [[{ version: 5 }]];
      if (sql.startsWith("SELECT id FROM unit_role_assignments")) return [[]];
      if (sql.startsWith("SELECT id FROM workflow_grants WHERE user_id=?")) return [[]];
      if (sql.startsWith("SELECT id FROM vehicles WHERE id=?")) return [[{ id: Number(args[0]) }]];
      if (sql.includes("FROM sessions s JOIN users u ON u.id=s.user_id")) {
        const rows = sessionMap.get(Number(args[0])) || [];
        return [rows.map((s) => ({ ...s, expired: 0, active: 1, current_auth_version: 1 }))];
      }
      if (sql === "DELETE FROM sessions WHERE token_hash=?") {
        for (const list of sessionMap.values()) {
          const index = list.findIndex((s) => s.token_hash === args[0]);
          if (index >= 0) {
            list.splice(index, 1);
            writes.push([sql, args]);
            return [{ affectedRows: 1 }];
          }
        }
        return [{ affectedRows: 0 }];
      }
      if (sql.startsWith("INSERT INTO audit_log")) {
        writes.push([sql, args]);
        return [{ insertId: 1 }];
      }
      if (sql.startsWith("UPDATE users SET active=0")) {
        writes.push([sql, args]);
        for (const rawId of args) {
          const u = state.find((x) => x.id === Number(rawId));
          if (u) {
            u.active = 0;
            u.auth_version += 1;
          }
        }
        return [{ affectedRows: args.length }];
      }
      if (sql.startsWith("UPDATE users SET name=?")) {
        writes.push([sql, args]);
        const u = state.find((x) => x.id === Number(args[6]));
        if (u)
          Object.assign(u, {
            name: args[0],
            username: args[1],
            role_code: args[2],
            unit_id: args[3],
            active: args[4],
            password_hash: args[5],
            version: u.version + 1,
            auth_version: u.auth_version + 1,
          });
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith("INSERT INTO users(")) {
        writes.push([sql, args]);
        return [{ insertId: 99 }];
      }
      if (
        sql.startsWith("DELETE FROM user_vehicles") ||
        sql.startsWith("INSERT INTO user_vehicles") ||
        sql.startsWith("DELETE rd FROM") ||
        sql.startsWith("INSERT IGNORE INTO request_drivers")
      ) {
        writes.push([sql, args]);
        return [{ affectedRows: 1 }];
      }
      throw new Error("UNEXPECTED_SQL " + sql);
    },
  };
  return { db, state, writes, queries, sessionMap };
}

const actor = { id: 1, role_code: "admin" };
const validSession = {
  token_hash: "a".repeat(64),
  created_at: "2026-12-26 10:00:00.000",
  expires_at: "2027-01-01 10:00:00.000",
  auth_version: 1,
};

test("assigning admin to another user replaces the active admin and ends its sessions", async () => {
  const f = userFixture({ sessions: { 1: [validSession] } });
  const result = await saveUser(
    f.db,
    actor,
    3,
    { name: "سارا محمدی", username: "requester", role: "admin", active: true, version: 1 },
    { clientIp: "127.0.0.1" },
  );
  assert.deepEqual(result, { ok: true, id: 3 });
  const oldAdmin = f.state.find((u) => u.id === 1);
  const newAdmin = f.state.find((u) => u.id === 3);
  assert.equal(oldAdmin.active, 0);
  assert.equal(oldAdmin.auth_version, 2);
  assert.equal(newAdmin.role_code, "admin");
  assert.equal(newAdmin.active, 1);
  assert(f.writes.some(([sql, args]) => sql.startsWith("UPDATE users SET active=0") && args.length === 1 && args[0] === 1));
  assert(f.queries.some(([sql, args]) => sql.includes("FROM sessions s JOIN users u") && args[0] === 1));
  assert(f.writes.some(([sql, args]) => sql === "DELETE FROM sessions WHERE token_hash=?" && args[0] === validSession.token_hash));
  assert.equal(f.sessionMap.get(1).length, 0);
});

test("only one active dispatcher is allowed; a second active dispatcher is rejected without writes", async () => {
  const f = userFixture();
  await denied(
    saveUser(
      f.db,
      actor,
      3,
      { name: "سارا محمدی", username: "requester", role: "dispatcher", active: true, version: 1 },
      { clientIp: "127.0.0.1" },
    ),
    409,
  );
  assert.equal(f.writes.length, 0);
  assert.equal(f.state.find((u) => u.id === 3).role_code, "requester");
});

test("updating the current active dispatcher does not conflict with itself", async () => {
  const f = userFixture();
  const result = await saveUser(
    f.db,
    actor,
    2,
    { name: "رضا فراهانی", username: "fleet", role: "dispatcher", active: true, version: 1 },
    { clientIp: "127.0.0.1" },
  );
  assert.deepEqual(result, { ok: true, id: 2 });
  assert.equal(f.state.find((u) => u.id === 2).role_code, "dispatcher");
});

test("inactive dispatcher does not block assigning the role to a new active user", async () => {
  const users = [
    { id: 1, name: "مریم احمدی", username: "admin", role_code: "admin", active: 1, auth_version: 1, version: 1, password_hash: "hash-1", unit_id: null },
    { id: 2, name: "رضا فراهانی", username: "fleet", role_code: "dispatcher", active: 0, auth_version: 1, version: 1, password_hash: "hash-2", unit_id: null },
  ];
  const f = userFixture({ users });
  await saveUser(f.db, actor, 2, { name: "رضا فراهانی", username: "fleet", role: "dispatcher", active: true, version: 1 });
  assert.equal(f.state.find((u) => u.id === 2).active, 1);
});

test("active admin cannot deactivate or demote itself", async () => {
  const f = userFixture();
  await denied(
    saveUser(f.db, actor, 1, { name: "مریم احمدی", username: "admin", role: "admin", active: false, version: 1 }),
    409,
  );
  await denied(
    saveUser(f.db, actor, 1, { name: "مریم احمدی", username: "admin", role: "requester", active: true, version: 1, unit: "امور اداری" }),
    409,
  );
  assert.equal(f.writes.length, 0);
});

test("non-admin users cannot assign or replace the system admin role", async () => {
  for (const role of ["dispatcher", "requester", "unit_manager", "driver"]) {
    const f = userFixture();
    await denied(
      saveUser(
        f.db,
        { id: 2, role_code: role },
        3,
        { name: "سارا محمدی", username: "requester", role: "admin", active: true, version: 1 },
      ),
      403,
    );
    assert.equal(f.writes.length, 0);
  }
});

test("saving the last required active grant auto-enables workflow once", async () => {
  const f = workflowHttpFixture();
  f.state.user.role_code = "admin";
  f.state.settings = { enabled: 0, org_enabled: 0, contractor_enabled: 0, version: 1 };
  f.state.activeCaps = [
    "workflow.create",
    "workflow.unit_approve",
    "workflow.fleet_approve",
    "workflow.dispatch.org",
  ];
  const result = await saveWorkflowGrant(f.db, f.session, {
    userId: 21,
    unitId: 1,
    capability: "workflow.unit_approve",
    includeDescendants: false,
    active: true,
    relationship: "ordinary",
    reason: "تعیین آخرین مجوز لازم",
  });
  assert.equal(result.id, 55);
  const update = f.state.writes.find(([sql]) => sql.startsWith("UPDATE workflow_settings"));
  assert(update);
  assert.match(update[0], /enabled=1,org_enabled=\?,contractor_enabled=\?/);
  assert.deepEqual(update[1], [1, 0]);
  const audit = f.state.writes.find(([sql, args]) => sql.startsWith("INSERT INTO audit_log") && args[1] === "workflow.settings_changed");
  assert(audit);
  const payload = JSON.parse(audit[1][4]);
  assert.equal(payload.auto, true);
  assert.equal(payload.after.enabled, true);
  assert.equal(payload.after.org, true);
  assert.equal(payload.after.contractor, false);
});

test("partial grants do not auto-enable workflow", async () => {
  const f = workflowHttpFixture();
  f.state.user.role_code = "admin";
  f.state.settings = { enabled: 0, org_enabled: 0, contractor_enabled: 0, version: 1 };
  f.state.activeCaps = ["workflow.create", "workflow.unit_approve"];
  await saveWorkflowGrant(f.db, f.session, {
    userId: 21,
    unitId: 1,
    capability: "workflow.unit_approve",
    includeDescendants: false,
    active: true,
    relationship: "ordinary",
    reason: "مجوز ناقص",
  });
  assert(!f.state.writes.some(([sql]) => sql.startsWith("UPDATE workflow_settings")));
});

test("already enabled workflow is not changed by saving another grant", async () => {
  const f = workflowHttpFixture();
  f.state.user.role_code = "admin";
  f.state.activeCaps = [
    "workflow.create",
    "workflow.unit_approve",
    "workflow.fleet_approve",
    "workflow.dispatch.org",
  ];
  await saveWorkflowGrant(f.db, f.session, {
    userId: 21,
    unitId: 1,
    capability: "workflow.unit_approve",
    includeDescendants: false,
    active: true,
    relationship: "ordinary",
    reason: "مجوز تازه",
  });
  assert(!f.state.writes.some(([sql]) => sql.startsWith("UPDATE workflow_settings")));
});

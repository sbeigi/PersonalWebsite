import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

const project = "tests/FullStackSmoke/FullStackSmoke.csproj";
const approvedConnection = "Host=127.0.0.1;Port=5432;Database=personalbranding_test;Username=test;Password=local-only;Pooling=false";

function validateDatabase(connectionString, extra = {}) {
  return spawnSync("dotnet", ["run", "--no-build", "--project", project, "--", "--validate-only"], {
    encoding: "utf8",
    env: {
      ...process.env,
      FULLSTACK_TEST_MODE: "1",
      TEST_DATABASE_CONNECTION: connectionString,
      FULLSTACK_TEST_APPROVED_REMOTE_HOST: "",
      FULLSTACK_TEST_REMOTE_HOST_APPROVAL: "",
      ...extra
    }
  });
}

test("accepts the explicitly opted-in approved loopback test database without connecting", () => {
  const result = validateDatabase(approvedConnection);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /explicitly authorized/);
});

test("FullStackSmoke requires explicit test-mode opt-in", () => {
  const result = validateDatabase(approvedConnection, { FULLSTACK_TEST_MODE: "" });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /FULLSTACK_TEST_MODE=1/);
});

test("FullStackSmoke rejects missing, production, and development database names", () => {
  for (const connection of [
    "",
    approvedConnection.replace("personalbranding_test", "personalbranding_prod"),
    approvedConnection.replace("personalbranding_test", "personalbranding")
  ]) {
    assert.equal(validateDatabase(connection).status, 2);
  }
});

test("FullStackSmoke rejects pooled and multi-host targets", () => {
  assert.equal(validateDatabase(approvedConnection.replace("Pooling=false", "Pooling=true")).status, 2);
  assert.equal(validateDatabase(approvedConnection.replace("Host=127.0.0.1", "Host=127.0.0.1,db.example.test")).status, 2);
});

test("FullStackSmoke rejects a remote host without an exact explicit isolated-host approval", () => {
  const connection = approvedConnection.replace("127.0.0.1", "db.example.test");
  assert.equal(validateDatabase(connection).status, 2);
  const approved = validateDatabase(connection, {
    FULLSTACK_TEST_APPROVED_REMOTE_HOST: "db.example.test",
    FULLSTACK_TEST_REMOTE_HOST_APPROVAL: "I_APPROVE_THIS_ISOLATED_TEST_DATABASE_HOST"
  });
  assert.equal(approved.status, 0, approved.stderr);
  assert.match(approved.stdout, /explicitly authorized/);
});

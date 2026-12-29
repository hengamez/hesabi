import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const environments = [
  { name: "development", baseUrl: "http://127.0.0.1:3000", badge: "محیط توسعه" },
  { name: "demo", baseUrl: "http://127.0.0.1:3001", badge: "محیط دمو" },
] as const;

for (const environment of environments) {
  const root = path.resolve(process.cwd(), ".local-data", environment.name);
  const markerPath = path.join(root, ".youx-environment.json");
  assert.ok(existsSync(markerPath), `${environment.name}: environment marker is missing`);
  const marker = JSON.parse(readFileSync(markerPath, "utf8")) as { environment: string; databaseDir: string; documentsDir: string };
  assert.equal(marker.environment, environment.name, `${environment.name}: marker mismatch`);
  assert.equal(marker.databaseDir, path.join(root, "postgres"));
  assert.equal(marker.documentsDir, path.join(root, "documents"));
  assert.ok(statSync(marker.databaseDir).isDirectory());
  assert.ok(statSync(marker.documentsDir).isDirectory());

  const signIn = await fetch(`${environment.baseUrl}/sign-in`);
  assert.equal(signIn.status, 200, `${environment.name}: sign-in did not render`);
  assert.match(await signIn.text(), new RegExp(environment.badge));

  const setup = await fetch(`${environment.baseUrl}/setup-owner`);
  assert.equal(setup.status, 200, `${environment.name}: owner setup did not render (database may be unavailable)`);
  assert.match(await setup.text(), new RegExp(environment.badge));

  const anonymousPrivateRoute = await fetch(`${environment.baseUrl}/transactions`, { redirect: "manual" });
  assert.equal(anonymousPrivateRoute.status, 307, `${environment.name}: private transactions should redirect anonymous users`);
  assert.match(anonymousPrivateRoute.headers.get("location") ?? "", /sign-in/);

  const unauthenticatedBootstrap = await fetch(`${environment.baseUrl}/api/setup-owner`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "wrong", name: "invalid", email: "invalid@example.test", password: "not-a-valid-password" }) });
  assert.equal(unauthenticatedBootstrap.status, 403, `${environment.name}: bootstrap endpoint must reject invalid tokens`);
}

assert.notEqual(environments[0].name, environments[1].name);
assert.notEqual(path.resolve(".local-data/development/postgres"), path.resolve(".local-data/demo/postgres"));
assert.notEqual(path.resolve(".local-data/development/documents"), path.resolve(".local-data/demo/documents"));
console.log("E2E smoke passed: development and demo are isolated, both render setup/sign-in, and anonymous transaction/bootstrap access is rejected.");

import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.mjs";

test("mobile client bearer token authentication and progress sync", async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "gemini-mobile-test-"));
  const filename = join(directory, "accounts.sqlite");
  const server = createApp({ databasePath: filename });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  context.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });

  // 1. Mobile register returns token in JSON
  const regRes = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer none", // testing mobile-style authorization
    },
    body: JSON.stringify({
      email: "mobile_user@example.com",
      password: "securePassword123!",
    }),
  });

  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token, "Register should return a session token for mobile clients");
  assert.equal(regData.user.email, "mobile_user@example.com");
  const mobileToken = regData.token;
  const accountId = regData.user.id;

  // 2. Mobile client can get session using Bearer token without cookies
  const sessionRes = await fetch(`${base}/api/auth/session`, {
    headers: {
      Authorization: `Bearer ${mobileToken}`,
    },
  });
  assert.equal(sessionRes.status, 200);
  const sessionData = await sessionRes.json();
  assert.equal(sessionData.user?.id, accountId);

  // 3. Mobile client can save learning progress with Bearer token
  const testProgress = {
    progress: {
      version: 1,
      level: "N4",
      goal: 20,
      events: [],
      learned: ["vocab-taberu", "kanji-shoku"],
    },
    history: [],
  };

  const putRes = await fetch(`${base}/api/progress`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${mobileToken}`,
      "X-Account-Id": accountId,
    },
    body: JSON.stringify(testProgress),
  });
  assert.equal(putRes.status, 200);

  // 4. Mobile client can retrieve learning progress with Bearer token
  const getRes = await fetch(`${base}/api/progress`, {
    headers: {
      Authorization: `Bearer ${mobileToken}`,
      "X-Account-Id": accountId,
    },
  });
  assert.equal(getRes.status, 200);
  const getData = await getRes.json();
  assert.deepEqual(getData.data, testProgress);

  // 5. Mobile login returns token
  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer none",
    },
    body: JSON.stringify({
      email: "mobile_user@example.com",
      password: "securePassword123!",
    }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.ok(loginData.token, "Login should return a session token");
});

import "./helpers/resolve-ts.mjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, mock, test } from "node:test";
import { fileURLToPath } from "node:url";

const { errorRefOf } = await import("../src/components/status/errorRef.ts");
const { cleanClientError } = await import("../src/components/status/clientError.ts");
const { backByText, readMaintenance, retryAfterSeconds } = await import("../src/config/maintenance.ts");
const { movedPaths, newPathFor, unknownExamPath } = await import("../src/components/status/routing.ts");
const { examPages } = await import("../src/data/exams/pages.ts");
const { redirects } = await import("../src/config/redirects.ts");

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

// ---------------------------------------------------------------- the error ref

test("the ref is the first 6 hex characters of the digest's SHA-256, so support can find it", async () => {
  for (const digest of ["1234567890", "2858133541@E394"]) {
    assert.equal(await errorRefOf(digest), createHash("sha256").update(digest).digest("hex").slice(0, 6));
  }
});

test("the server log and the browser use the same function for the ref", () => {
  for (const file of ["instrumentation.ts", "components/status/useErrorRef.ts"]) {
    assert.match(readFileSync(path.join(SRC, file), "utf8"), /errorRefOf\(/, file);
  }
});

// ---------------------------------------------------------------- errors sent by the browser

const REPORT = { errorRef: "7f3a2c", message: "boom", stack: "Error: boom\n at x", route: "/exams", userAgent: "UA" };

test("a client error keeps only known fields, cut to length, without query strings", () => {
  const cleaned = cleanClientError({
    ...REPORT,
    message: `Failed https://x.dev/a?email=a@b.co ${"m".repeat(2000)}`,
    stack: "Error\n at f (https://x.dev/_next/a.js?token=secret:1:2)",
    route: "/exams/b2c?session=abc#q1",
    cookies: "no",
  });
  assert.deepEqual(Object.keys(cleaned).sort(), ["errorRef", "message", "route", "stack", "userAgent"]);
  assert.equal(cleaned.route, "/exams/b2c");
  assert.ok(cleaned.message.length <= 500);
  assert.doesNotMatch(JSON.stringify(cleaned), /a@b\.co|secret|session=/);
});

test("an email address in an error text is removed", () => {
  assert.doesNotMatch(cleanClientError({ ...REPORT, message: "no user learner@example.com" }).message, /learner@/);
});

test("fragments go too (sign-in links carry tokens there), in every field", () => {
  const cleaned = cleanClientError({ errorRef: "abc123", message: "at https://x.test/a#access_token=secret", stack: "", route: "/a#token=secret", userAgent: "UA me@example.com" });
  assert.doesNotMatch(JSON.stringify(cleaned), /secret|example\.com/);
});

test("a huge message without spaces is cleaned at once, not in seconds", () => {
  const start = performance.now();
  cleanClientError({ errorRef: "abc123", message: "a".repeat(31_000), stack: "a@".repeat(15_000), route: "/", userAgent: "" });
  assert.ok(performance.now() - start < 200, `${performance.now() - start} ms`);
});

test("Safari and Firefox stack frames (name@address) are kept", () => {
  const stack = "check@https://readyline.test/_next/a.js:1:234\n@https://readyline.test/_next/b.js:9:9";
  assert.equal(cleanClientError({ ...REPORT, stack }).stack, stack);
});

test("a malformed client error is refused", () => {
  for (const bad of [null, [], "x", {}, { ...REPORT, errorRef: "<b>" }, { ...REPORT, errorRef: "7F3A2C" }, { ...REPORT, route: "https://evil.dev" }, { ...REPORT, message: 3 }]) {
    assert.equal(cleanClientError(bad), null, JSON.stringify(bad));
  }
});

// ---------------------------------------------------------------- maintenance

const NOW = Date.parse("2026-12-23T10:00:00Z");

test("the maintenance flag: off unless it says on, and a damaged one never takes the site down", () => {
  mock.method(console, "error", () => {});
  assert.deepEqual(readMaintenance(undefined), { on: false });
  assert.deepEqual(readMaintenance('{"on":false,"endsAt":"2026-12-23T14:00:00Z"}'), { on: false });
  assert.deepEqual(readMaintenance('{"on":true}'), { on: true });
  assert.deepEqual(readMaintenance('{"on":true,"endsAt":"2026-12-23T14:00:00Z"}'), { on: true, endsAt: "2026-12-23T14:00:00Z" });
  assert.deepEqual(readMaintenance('{"on":true,"endsAt":"soon"}'), { on: true });
  assert.deepEqual(readMaintenance("on"), { on: false });
  assert.equal(console.error.mock.callCount(), 2);
  mock.restoreAll();
});

test("the end time shows in the viewer's zone, 24-hour, and only while it is ahead", () => {
  const ends = "2026-12-23T14:00:00Z";
  assert.equal(backByText(ends, NOW, "Europe/Berlin"), "We expect to be back by 15:00, your time.");
  assert.equal(backByText(ends, NOW, "Asia/Karachi"), "We expect to be back by 19:00, your time.");
  assert.equal(backByText("2026-12-23T19:00:00Z", NOW, "Asia/Karachi"), "We expect to be back by 00:00, your time.");
  assert.equal(backByText(ends, NOW), "We expect to be back by 14:00 UTC.");
  assert.equal(backByText("2026-12-23T09:00:00Z", NOW, "Europe/Berlin"), null);
  assert.equal(backByText(undefined, NOW, "Europe/Berlin"), null);
});

test("Retry-After only when the end is known and ahead", () => {
  assert.equal(retryAfterSeconds("2026-12-23T10:30:00Z", NOW), 1800);
  assert.equal(retryAfterSeconds("2026-12-23T09:00:00Z", NOW), null);
  assert.equal(retryAfterSeconds(undefined, NOW), null);
});

// ---------------------------------------------------------------- moved URLs and unknown exams

const MOVED = movedPaths([{ slug: "new-exam", formerSlugs: ["old-exam", "older-exam"] }, { slug: "other", formerSlugs: [] }], [{ source: "/prices", destination: "/pricing" }]);

test("a former exam name goes to the current one and keeps the sub-path", () => {
  assert.equal(newPathFor("/exams/old-exam", MOVED), "/exams/new-exam");
  assert.equal(newPathFor("/exams/older-exam/guide/setup", MOVED), "/exams/new-exam/guide/setup");
  assert.equal(newPathFor("/exams/old-exam/", MOVED), "/exams/new-exam");
  assert.equal(newPathFor("/prices", MOVED), "/pricing");
  for (const path of ["/exams/new-exam", "/exams/old-exam-2", "/exams", "/", "/x/exams/old-exam"]) assert.equal(newPathFor(path, MOVED), null, path);
});

test("a moved URL can never lead to another site", () => {
  const moved = new Map([["/old", "/"], ["/older", "/exams/"]]);
  assert.equal(newPathFor("/old/evil.com", moved), "/evil.com");
  assert.equal(newPathFor("/old//evil.com", moved), "/evil.com");
  assert.equal(newPathFor("/older/x", moved), "/exams/x");
});

test("only unknown exam names are logged, as a path that can't grow without end", () => {
  const known = new Set(["new-exam"]);
  assert.equal(unknownExamPath("/exams/foo/check", known), "/exams/foo/check");
  for (const path of ["/exams", "/exams/new-exam/guide/nope", "/method"]) assert.equal(unknownExamPath(path, known), null, path);
  assert.equal(unknownExamPath(`/exams/${"x".repeat(900)}`, known).length, 200);
});

test("real redirect data: no former name is a current one, and none was invented", () => {
  const current = new Set(examPages.map(({ slug }) => slug));
  for (const { slug, formerSlugs } of examPages) {
    assert.ok(Array.isArray(formerSlugs), slug);
    for (const former of formerSlugs) assert.ok(!current.has(former), former);
  }
  for (const { source, destination } of redirects) assert.ok(source.startsWith("/") && destination.startsWith("/"));
});

// ---------------------------------------------------------------- the proxy

const { route } = await import("../src/proxy.ts");
const { missingExams } = await import("../src/components/status/missingExams.ts");
const { NextRequest } = await import("next/server");
const ask = (url, init) => new NextRequest(`http://localhost${url}`, init);

test("a former exam name answers 301 and keeps the sub-path and the query", async () => {
  const moved = movedPaths([{ slug: "b2c-commerce-developer", formerSlugs: ["old-name"] }], []);
  const response = await route(ask("/exams/old-name/guide/setup?from=mail"), moved);
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "http://localhost/exams/b2c-commerce-developer/guide/setup?from=mail");
});

test("unknown exam names are counted by path only, and the list can't grow without end", async (t) => {
  t.mock.method(console, "warn", () => {});
  await route(ask("/exams/foo?email=someone@example.com"));
  await route(ask("/exams/foo"));
  await route(ask("/exams/b2c-commerce-developer"));
  const [first, ...others] = missingExams();
  assert.deepEqual({ ...first, lastSeen: typeof first.lastSeen }, { path: "/exams/foo", count: 2, lastSeen: "string" });
  assert.equal(others.length, 0);
  for (let i = 0; i < 300; i++) await route(ask(`/exams/made-up-${i}`));
  assert.equal(missingExams().length, 200);
});

test("maintenance: 503 for every page and API, but not for the health check or a team member", async (t) => {
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async () => new Response("<h1>We're updating Readyline.</h1>"));
  const secret = "team-secret-0123456789";
  Object.assign(process.env, { MAINTENANCE: '{"on":true}', MAINTENANCE_BYPASS: secret });
  t.after(() => ["MAINTENANCE", "MAINTENANCE_BYPASS"].forEach((name) => delete process.env[name]));
  const status = async (url, init) => (await route(ask(url, init))).status;
  assert.equal(await status("/"), 503);
  assert.equal(await status("/maintenance"), 503);
  assert.equal(await status("/api/reports", { method: "POST" }), 503);
  assert.equal((await route(ask("/"))).headers.get("retry-after"), null, "the end isn't known");
  assert.equal(await status("/api/health"), 200);
  assert.equal(await status("/", { headers: { cookie: `readyline_bypass=${secret}` } }), 200);
  assert.equal(await status("/", { headers: { cookie: "readyline_bypass=wrong" } }), 503);
  process.env.MAINTENANCE_BYPASS = "";
  assert.equal(await status("/", { headers: { cookie: "readyline_bypass=" } }), 503, "no secret set: nobody passes");
  globalThis.fetch = async () => {
    throw new TypeError("no page");
  };
  const plain = await route(ask("/"));
  assert.equal(plain.status, 503);
  assert.match(await plain.text(), /We're updating Readyline\./);
});

// ---------------------------------------------------------------- copy

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : /\.(tsx?|css)$/.test(name) ? [full] : [];
  });

test("no state blames the learner, jokes, or prints an error's own text", () => {
  const states = [...files(path.join(SRC, "components/status")), ...files(path.join(SRC, "components/offline")), ...["not-found.tsx", "error.tsx", "global-error.tsx"].map((f) => path.join(SRC, "app", f))];
  for (const file of states) {
    const text = readFileSync(file, "utf8");
    assert.doesNotMatch(text, /oops|uh-oh|whoops|your fault|you broke/i, file);
    assert.doesNotMatch(text, /\{\s*error\.(message|stack|digest)\s*\}/, file);
  }
});

// ---------------------------------------------------------------- the connection

let connection;
let isOnline;
let isHealthy;
let probes;
const flush = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};
const pass = async (ms) => {
  mock.timers.tick(ms);
  await flush();
};
const go = (state) => {
  isOnline = state;
  window.dispatchEvent(new Event(state ? "online" : "offline"));
};

let copy = 0;
beforeEach(async () => {
  isOnline = true;
  isHealthy = true;
  probes = 0;
  mock.timers.enable({ apis: ["setTimeout"] });
  globalThis.window = new EventTarget();
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { get onLine() { return isOnline; } } });
  mock.method(globalThis, "fetch", async (url, init) => {
    probes += 1;
    assert.equal(url, "/api/health");
    assert.equal(init.method, "HEAD");
    if (!isHealthy) throw new TypeError("fetch failed");
    return { ok: true };
  });
  connection = await import(`../src/components/offline/connection.ts?copy=${copy++}`); // its state is per page
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
  delete globalThis.window;
});
const status = () => connection.getSnapshot().status;

test("offline shows after a second; a shorter blip never does", async () => {
  connection.subscribe(() => {});
  go(false);
  await pass(900);
  assert.equal(status(), "online");
  go(true);
  await pass(200);
  assert.equal(status(), "online");
  go(false);
  await pass(1000);
  assert.equal(status(), "offline");
});

test("back online only after the health check, for 2 s, then gone; failed checks back off from 5 s to 60 s", async () => {
  connection.subscribe(() => {});
  go(false);
  await pass(1000);
  isHealthy = false;
  go(true);
  await flush();
  assert.equal(status(), "offline");
  for (const wait of [5000, 10000, 20000, 40000, 60000, 60000]) {
    const before = probes;
    await pass(wait - 1);
    assert.equal(probes, before, `quiet for ${wait} ms`);
    await pass(1);
    assert.equal(probes, before + 1);
  }
  isHealthy = true;
  await pass(60000);
  assert.equal(status(), "back");
  await pass(1999);
  assert.equal(status(), "back");
  await pass(1);
  assert.equal(status(), "online");
});

test("a failed request alone shows offline only when the health check fails too", async () => {
  connection.subscribe(() => {});
  connection.noteFailure(new TypeError("fetch failed"));
  await pass(1000);
  assert.equal(status(), "online");
  isHealthy = false;
  connection.noteFailure(new Error("answered 500"));
  await pass(1000);
  assert.equal(status(), "online", "a server error isn't the connection");
  connection.noteFailure(new TypeError("fetch failed"));
  await pass(1000);
  assert.equal(status(), "offline");
});

test("opened while offline: offline at once", () => {
  isOnline = false;
  connection.subscribe(() => {});
  assert.equal(status(), "offline");
});

test("an answer sent while offline waits, and goes once", async () => {
  connection.subscribe(() => {});
  go(false);
  await pass(1000);
  const waiting = [];
  let sends = 0;
  const sent = connection.sendWhenConnected(async () => ((sends += 1), "checked"), (isWaiting) => waiting.push(isWaiting));
  await flush();
  assert.equal(sends, 0);
  assert.equal(connection.getSnapshot().hasUnsent, true);
  go(true);
  await flush();
  assert.equal(await sent, "checked");
  assert.equal(sends, 1);
  assert.deepEqual(waiting, [true, false]);
  await pass(2000);
  assert.deepEqual(connection.getSnapshot(), { status: "online", hasUnsent: false });
});

test("a queued answer the server can't take yet is tried again, without the bar coming back", async () => {
  connection.subscribe(() => {});
  go(false);
  await pass(1000);
  let sends = 0;
  const sent = connection.sendWhenConnected(async () => {
    sends += 1;
    if (sends < 3) throw Object.assign(new Error("answered 503"), { status: 503 });
    return "checked";
  }, () => {});
  go(true);
  await flush();
  await pass(5000);
  assert.equal(status(), "online");
  await pass(10000);
  assert.equal(await sent, "checked");
  assert.equal(sends, 3);
});

test("a refused answer, or a server error while online, is reported at once", async () => {
  connection.subscribe(() => {});
  for (const code of [409, 500]) {
    await assert.rejects(connection.sendWhenConnected(async () => { throw Object.assign(new Error("no"), { status: code }); }, () => {}));
  }
});

test("onReconnect runs once per return, also after a blip", async () => {
  let calls = 0;
  const stop = connection.onReconnect(() => (calls += 1));
  go(false);
  await pass(1000);
  go(true);
  await flush();
  assert.equal(calls, 1);
  await pass(2000);
  assert.equal(calls, 1);
  go(false);
  await pass(300);
  go(true);
  await pass(700);
  assert.equal(calls, 2);
  stop();
});

test("the connection drops again during the health check: still offline, and the answer goes at the real return", async () => {
  connection.subscribe(() => {});
  go(false);
  await pass(1000);
  let sent = 0;
  void connection.sendWhenConnected(async () => (sent += 1), () => {});
  go(true); // asks the server…
  go(false); // …and drops before the reply counts
  await flush();
  assert.equal(status(), "offline");
  assert.equal(sent, 0);
  go(true);
  await flush();
  assert.equal(status(), "back");
  assert.equal(sent, 1);
});

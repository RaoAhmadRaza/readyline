import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import "./helpers/resolve-ts.mjs";

const logic = await import("../src/components/report/logic.ts");
const { sideOf } = await import("../src/components/report/placement.ts");
const { processReport } = await import("../src/components/report/server.ts");
const { countChars, createLimiter, crossing } = await import("../src/components/contact/rules.ts");

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const UUID = "3f0e2b1c-5a6d-4e7f-8a9b-0c1d2e3f4a5b";
const NOW = Date.parse("2026-12-23T10:00:00Z");

const question = {
  id: "q", ref: "#B2C-0142", version: "2", section: "S", mode: "single",
  text: "Where is `dw.json` read?\nSecond line",
  correctOptionIds: ["a"], reasons: { a: "because" },
  options: [{ id: "c", text: "C", correct: true }, { id: "a", text: "A" }, { id: "b", text: "B" }],
};
const values = { ref: "", reason: "explanation", text: " Option C is right ", email: " ahmed@gmail.com " };
const extra = { reportId: UUID, now: new Date(NOW), pathname: "/exams/b2c?q=2#x", isSignedIn: false };
const target = logic.questionTarget(question, ["a"], "check");
const payload = logic.buildPayload(target, values, extra);

test("payload: the options in the order shown, the learner's choice, and nothing else", () => {
  assert.deepEqual(payload, {
    reportId: UUID, kind: "question", ref: "#B2C-0142", version: "2", optionOrder: ["c", "a", "b"], chosenOptionId: "a",
    context: "check", reason: "explanation", text: "Option C is right", email: "ahmed@gmail.com",
    pageUrl: "/exams/b2c", sentAt: "2026-12-23T10:00:00.000Z",
  });
  assert.equal(target.stemPlain, "Where is dw.json read?");
});

test("payload: unanswered and Choose-N questions send null; the mock sends its context", () => {
  const nothing = logic.buildPayload(logic.questionTarget(question, [], "mock"), values, extra);
  assert.equal(nothing.chosenOptionId, null);
  assert.equal(nothing.context, "mock");
  const multi = logic.questionTarget({ ...question, mode: "multi", choose: 2 }, ["a", "b"], "check");
  assert.equal(logic.buildPayload(multi, values, extra).chosenOptionId, null);
});

test("payload: signed in sends no email; guide and manual reports carry their own fields", () => {
  assert.equal("email" in logic.buildPayload(target, values, { ...extra, isSignedIn: true }), false);
  const guide = { kind: "guide", topicId: "cartridge-paths", topicTitle: "Cartridge paths", sectionSlug: "setup", sectionTitle: "Setup", version: "draft" };
  const fromGuide = logic.buildPayload(guide, values, extra);
  assert.deepEqual([fromGuide.kind, fromGuide.ref, fromGuide.topicId, fromGuide.sectionSlug], ["guide", null, "cartridge-paths", "setup"]);
  const manual = logic.buildPayload({ kind: "manual" }, { ...values, ref: "b2c 0142" }, extra);
  assert.deepEqual([manual.kind, manual.ref, manual.version, "context" in manual], ["question", "#B2C-0142", "unknown", false]);
});

test("no answer key: a payload can't carry one, and the dialog's code never imports a bank", () => {
  assert.doesNotMatch(JSON.stringify(payload), /correct|reasons|verdict/i);
  for (const file of readdirSync(path.join(ROOT, "src/components/report"))) {
    const imports = [...read(`src/components/report/${file}`).matchAll(/from "(@\/mocks\/[^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(imports.filter((name) => name !== "@/mocks/session"), [], file);
  }
});

test("validation: which fields are wrong, in page order", () => {
  const guest = { kind: "question", isSignedIn: false };
  const empty = { ref: "", reason: null, text: "", email: "" };
  assert.deepEqual(logic.invalidFields(empty, guest), ["reason"]);
  assert.deepEqual(logic.invalidFields(empty, { ...guest, kind: "manual" }), ["ref", "reason"]);
  assert.deepEqual(logic.invalidFields({ ...empty, reason: "other", text: "  " }, guest), ["text"]);
  assert.deepEqual(logic.invalidFields({ ...empty, reason: "typo_link" }, guest), []);
  for (const email of ["ahmed", "ahmed@gmial", "a@b.co, c@d.co"]) {
    assert.deepEqual(logic.invalidFields({ ...empty, reason: "typo_link", email }, guest), ["email"], email);
  }
  assert.deepEqual(logic.invalidFields({ ...empty, reason: "typo_link", email: "x" }, { ...guest, isSignedIn: true }), []);
});

test("counter: code points, so 1000 emoji fit; crossing the limit speaks about the report", () => {
  assert.equal(countChars("👩a"), 2);
  assert.equal(logic.isTooLong("👩".repeat(1000)), false);
  assert.equal(logic.isTooLong("a".repeat(1001)), true);
  assert.equal(crossing(1000, 1001, 1000, "report"), "Over 1000 characters. Shorten your report to send it.");
  assert.match(crossing(2000, 2001, 2000), /Shorten your message/);
});

test("typed: a chosen reason alone doesn't count", () => {
  assert.equal(logic.hasTyped({ ref: "x", reason: "other", text: " ", email: "" }), false);
  assert.equal(logic.hasTyped({ ref: "", reason: null, text: "", email: "a" }), true);
});

test("placement: right if it fits, else left, else centred", () => {
  assert.equal(sideOf({ left: 40, right: 640 }, 1280), "right");
  assert.equal(sideOf({ left: 640, right: 1240 }, 1280), "left");
  assert.equal(sideOf({ left: 320, right: 1120 }, 1440), "center");
  assert.equal(sideOf({ left: 40, right: 500 }, 1279), "center");
});

test("guide reasons drop the marked answer and talk about the section", () => {
  const labels = logic.reasonsFor("guide").map(({ label }) => label);
  assert.equal(labels.length, 5);
  assert.ok(labels.includes("This section is confusing"));
  assert.ok(!labels.includes("The marked answer is wrong"));
  assert.equal(logic.reasonsFor("manual").length, 6);
});

test("reported: 24 hours on the card, pruned after 30 days", () => {
  const old = { "#A-0001": NOW - logic.DAY, "#A-0002": NOW - logic.DAY + 1, "#A-0003": NOW - 31 * logic.DAY };
  assert.deepEqual(Object.keys(logic.reportedRecently(old, NOW)), ["#A-0002"]);
  assert.deepEqual(Object.keys(logic.addReported(old, "#A-0004", NOW)), ["#A-0001", "#A-0002", "#A-0004"]);
});

test("queue: backs off from 5 s to 5 min, keeps what the server refuses, lets go only when it's stored", () => {
  assert.deepEqual([1, 2, 3, 7, 50].map(logic.retryDelay), [5_000, 10_000, 20_000, 300_000, 300_000]);
  const item = { payload, tries: 0, nextAt: 0 };
  assert.equal(logic.afterAttempt(item, "stored", NOW), null);
  assert.equal(logic.afterAttempt(item, "duplicate", NOW), null);
  assert.deepEqual(logic.afterAttempt(item, "failed", NOW), { payload, tries: 1, nextAt: NOW + 5_000 });
  assert.equal(logic.afterAttempt(item, "limited", NOW).tries, 1);
  assert.equal(logic.afterAttempt(item, "refused", NOW).refused, true);
  assert.deepEqual([201, 200, 409, 429, 404, 400, 503].map(logic.outcomeOf), ["stored", "stored", "duplicate", "limited", "notFound", "refused", "failed"]);
});

// ---------- Server

function server(overrides = {}) {
  const rows = new Map();
  const notified = [];
  const deps = {
    questionsByRef: (ref) => (ref === question.ref ? [question] : []),
    hasTopic: (section, topic) => section === "setup" && topic === "cartridge-paths",
    store: { has: (id) => rows.has(id), add: (row) => rows.set(row.reportId, row) },
    limiter: createLimiter(), recent: new Map(), hashedIp: "ip-hash", hashedDevice: "device-hash", accountId: null,
    now: NOW, perIpPerHour: 30, notify: (row) => notified.push(row), ...overrides,
  };
  return { rows, notified, send: (body, more) => processReport(body, { ...deps, ...more }) };
}
const other = (n) => UUID.replace(/^.{8}/, String(n).padStart(8, "0"));

test("server: stores a new report for review, with nothing that identifies the device", () => {
  const { rows, notified, send } = server();
  assert.equal(send(payload).status, 201);
  const row = rows.get(UUID);
  assert.deepEqual([row.status, row.optionOrder, row.chosenOptionId], ["new", ["c", "a", "b"], "a"]);
  assert.doesNotMatch(JSON.stringify(row), /ip-hash|device-hash/);
  assert.equal(notified.length, 1);
});

test("server: one stored row for one reportId, however often it is sent", () => {
  const { rows, notified, send } = server();
  assert.deepEqual([send(payload).status, send(payload).status, send(payload).status], [201, 200, 200]);
  assert.equal(rows.size, 1);
  assert.equal(notified.length, 1);
});

test("server: the same thing from the same device within 24 hours is a 409, then allowed again", () => {
  const { send } = server();
  send(payload);
  assert.equal(send({ ...payload, reportId: other(1) }).status, 409);
  assert.equal(send({ ...payload, reportId: other(2) }, { hashedDevice: "someone-else" }).status, 201);
  assert.equal(send({ ...payload, reportId: other(3) }, { now: NOW + logic.DAY }).status, 201);
});

test("server: over the hourly limit is a 429, and an hour later it opens again", () => {
  const { send } = server({ perIpPerHour: 2 });
  const from = (n, now = NOW) => send({ ...payload, reportId: other(n) }, { hashedDevice: `device-${n}`, now }).status;
  assert.deepEqual([1, 2, 3].map((n) => from(n)), [201, 201, 429]);
  assert.equal(from(4, NOW + logic.HOUR), 201);
});

test("limiter: a sliding hour, so steady light use is never refused", () => {
  const limiter = createLimiter();
  const everyHalfHour = Array.from({ length: 20 }, (_, i) => limiter.allow("ip", 2, NOW + (i * logic.HOUR) / 2));
  assert.ok(everyHalfHour.every(Boolean));
});

test("server: a report from practice is accepted, an unknown place is still refused", () => {
  const { rows, send } = server();
  assert.equal(send({ ...payload, context: "practice" }).status, 201);
  assert.equal(rows.get(UUID).context, "practice");
  for (const [n, context] of ["exam", "Practice", "practice ", ""].entries()) {
    assert.equal(send({ ...payload, reportId: other(n + 1), context }, { hashedDevice: `device-${n}` }).status, 400, context);
  }
  assert.equal(rows.size, 1);
});

test("the practice story question can be reported, and the list holds nothing about its answer", async () => {
  const { questionsByRef } = await import("../src/mocks/reports.ts");
  const [story, ...others] = questionsByRef("#B2C-0145");
  assert.equal(others.length, 0);
  assert.deepEqual(Object.keys(story).sort(), ["id", "mode", "options", "ref", "section", "text", "version"]);
  for (const option of story.options) assert.deepEqual(Object.keys(option).sort(), ["id", "text"]);
});

test("server: checks everything again", () => {
  const { rows, send } = server();
  const cases = [
    [null, 400], [[], 400], [{ ...payload, reportId: "x" }, 400], [{ ...payload, reason: "spam" }, 400], [{ ...payload, reason: "toString" }, 400],
    [{ ...payload, kind: "answer" }, 400], [{ ...payload, ref: "B2C-0142" }, 400], [{ ...payload, ref: "#B2C-9999" }, 404],
    [{ ...payload, version: "3" }, 400], [{ ...payload, version: "0" }, 400], [{ ...payload, optionOrder: ["a", "b"] }, 400],
    [{ ...payload, optionOrder: ["a", "a", "b"] }, 400], [{ ...payload, optionOrder: ["a", "b", "z"] }, 400], [{ ...payload, chosenOptionId: "z" }, 400],
    [{ ...payload, context: "home" }, 400], [{ ...payload, text: "a".repeat(1001) }, 400], [{ ...payload, reason: "other", text: " " }, 400],
    [{ ...payload, email: "x" }, 400], [{ ...payload, pageUrl: "https://evil.example" }, 400], [{ ...payload, pageUrl: "/a?token=1" }, 400],
    [{ ...payload, sentAt: "soon" }, 400],
  ];
  for (const [body, status] of cases) assert.equal(send(body).status, status, JSON.stringify(body));
  assert.equal(rows.size, 0);
});

test("server: an older version still counts, line breaks are flattened, unknown fields are dropped", () => {
  const { rows, send } = server();
  assert.equal(send({ ...payload, version: "1", text: "one\r\ntwo", guestId: "g", status: "fixed", accountId: "me" }).status, 201);
  const row = rows.get(UUID);
  assert.deepEqual([row.text, row.status, row.accountId, "guestId" in row], ["one two", "new", null, false]);
});

test("server: a signed-in report keeps the account id, not the email", () => {
  const { rows, send } = server({ accountId: "acc_1" });
  send(payload);
  assert.deepEqual([rows.get(UUID).accountId, "email" in rows.get(UUID)], ["acc_1", false]);
});

test("server: guide topics and typed codes are looked up too", () => {
  const { send } = server();
  const guide = { ...payload, kind: "guide", ref: null, topicId: "cartridge-paths", sectionSlug: "setup", version: "draft" };
  assert.equal(send(guide).status, 201);
  assert.equal(send({ ...guide, reportId: other(1), topicId: "nope" }).status, 404);
  const manual = logic.buildPayload({ kind: "manual" }, { ...values, ref: "#b2c-0142" }, { ...extra, reportId: other(2) });
  assert.equal(send(manual).status, 201);
});

test("reports never publish: nothing on the way in touches corrections, updates or scoring, and no page reads them", () => {
  const files = ["src/app/api/reports/route.ts", "src/mocks/reports.ts", "src/components/report/server.ts"];
  const FORBIDDEN = /data\/corrections|changeLog|content\/updates|corrections\.|rescore\(|mocks\/verdict|check\/store|writeFile|appendFile/;
  for (const file of files) {
    assert.ok(existsSync(path.join(ROOT, file)), file);
    const imports = read(file).split("\n").filter((line) => /^import|require\(|import\(/.test(line)).join("\n");
    assert.doesNotMatch(imports, FORBIDDEN, file);
    assert.doesNotMatch(read(file), /writeFile|appendFile|rescore\(/, file);
  }
  const walk = (dir) => readdirSync(path.join(ROOT, dir)).flatMap((name) => {
    const file = `${dir}/${name}`;
    return statSync(path.join(ROOT, file)).isDirectory() ? walk(file) : /\.tsx?$/.test(name) ? [file] : [];
  });
  const users = walk("src").filter((file) => /mocks\/reports"|report\/server"/.test(read(file)));
  assert.deepEqual(users.sort(), ["src/app/api/questions/lookup/route.ts", "src/app/api/reports/route.ts", "src/mocks/reports.ts"]);
  // The rows are only ever checked for an id and added to.
  assert.deepEqual([...read("src/mocks/reports.ts").matchAll(/rows\.(\w+)/g)].map((m) => m[1]).sort(), ["has", "set"]);
  for (const file of users.filter((name) => name.startsWith("src/app"))) assert.doesNotMatch(read(file), /\brows\b/, file);
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { issueContext, reportText, validReport } from "../src/feedback.ts";
import type { IssueReport } from "../src/feedback.ts";
import type { Clip } from "../src/storage.ts";
import type { Word } from "../src/curriculum.ts";
import { handleIssue } from "../services/feedback/worker.ts";
import type { FeedbackEnv } from "../services/feedback/worker.ts";

function report(): IssueReport {
  return {
    id: "f1a65a60-b128-4da1-a068-91cbf260aead",
    createdAt: "2026-12-09T06:00:00.000Z",
    category: "meaning",
    description: "The sentence meaning does not match the word.",
    context: {
      page: "Word card",
      language: "ja",
      appVersion: "1.2.0",
      build: "test",
      platform: "android",
    },
  };
}
const allow = { limit: async () => ({ success: true }) };
function environment(): FeedbackEnv {
  return {
    GITHUB_TOKEN: "server-only-test-token",
    ALLOWED_ORIGINS: "https://localhost,https://hibiki.example",
    REPORT_LIMITER: allow,
    TOTAL_LIMITER: allow,
  };
}
function request(body: unknown = report(), origin = "https://localhost") {
  return new Request("https://feedback.example/issues", {
    method: "POST",
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      "CF-Connecting-IP": "192.0.2.1",
    },
    body: JSON.stringify(body),
  });
}
const noNetwork: typeof fetch = async () => {
  throw new Error("Unexpected network request");
};

test("report snapshots retain stable card/pack/audio IDs and exclude local recordings", () => {
  const base = report().context;
  const word: Word = {
    id: "ja-test",
    language: "ja",
    text: "本",
    reading: "hon",
    meaning: "book",
    clipId: "example",
    packId: "ja-level1",
  };
  const clip: Clip = {
    id: "example",
    language: "ja",
    text: "本です。",
    reading: "hon desu",
    meaning: "It is a book.",
    category: "native",
    packId: "ja-level1",
    url: "packs/audio/example.wav",
    source: "https://source.example",
    blob: new Blob(["private recording"]),
    tags: ["private"],
  };
  const context = issueContext(base, word, clip);
  assert.equal(context.word?.id, word.id);
  assert.equal(context.sentence?.packId, "ja-level1");
  assert.equal(context.sentence?.audio, clip.url);
  assert.ok(!JSON.stringify(context).includes("private"));
  assert.equal(
    issueContext(base, undefined, { ...clip, local: true }).sentence,
    undefined,
  );
  assert.equal(
    issueContext(base, undefined, {
      ...clip,
      packId: undefined,
      url: "blob:private",
    }).sentence?.audio,
    undefined,
  );
  assert.ok(validReport({ ...report(), context }));
  const installed = issueContext({ ...base, wordAudio: "blob:word" }, word, {
    ...clip,
    url: "blob:sentence",
    revision: "sha256",
  });
  assert.equal(installed.wordAudio, "pack:ja-level1/word:ja-test");
  assert.equal(installed.sentence?.audio, "pack:ja-level1/clip:example");
  assert.equal(installed.sentence?.revision, "sha256");
  assert.ok(validReport({ ...report(), context: installed }));
  assert.ok(reportText({ ...report(), context }).includes("本です。"));
});

test("report validation rejects unknown/private fields, invalid categories and unbounded input", () => {
  assert.ok(validReport(report()));
  assert.ok(validReport({ ...report(), description: "音" }));
  assert.equal(validReport({ ...report(), description: "" }), false);
  assert.ok(validReport({ ...report(), description: "" }, true));
  for (const invalid of [
    null,
    [],
    { ...report(), category: "__proto__" },
    { ...report(), id: "not-an-id" },
    { ...report(), description: "    " },
    { ...report(), description: "x".repeat(4001) },
    { ...report(), createdAt: "invalid" },
    { ...report(), recording: "private" },
    { ...report(), context: { ...report().context, progress: [] } },
    {
      ...report(),
      context: {
        ...report().context,
        word: {
          id: "a",
          text: "a",
          reading: "a",
          meaning: "a",
          blob: "private",
        },
      },
    },
    {
      ...report(),
      context: {
        ...report().context,
        sentence: { id: "a", text: "a", reading: "a", meaning: "a", audio: [] },
      },
    },
  ])
    assert.equal(validReport(invalid), false);
});

test("relay creates a GitHub issue and returns only its number and report receipt", async () => {
  const data = report();
  data.description = "Audio wrong ```\n@someone #1\n``` please check";
  const calls: { url: string; init?: RequestInit }[] = [];
  const response = await handleIssue(
    request(data),
    environment(),
    async (url, init) => {
      calls.push({ url: String(url), init });
      return Response.json(
        {
          number: 42,
          html_url: "https://private.example",
          body: "private details",
        },
        { status: 201 },
      );
    },
  );
  assert.equal(response.status, 201);
  assert.equal(
    response.headers.get("Access-Control-Allow-Origin"),
    "https://localhost",
  );
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { number: 42, reportId: data.id });
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://api.github.com/repos/prathyushsrinivasan/hibiki/issues",
  );
  assert.equal(
    new Headers(calls[0].init?.headers).get("Authorization"),
    "Bearer server-only-test-token",
  );
  const payload = JSON.parse(calls[0].init!.body as string);
  assert.deepEqual(payload.labels, ["user-feedback"]);
  assert.ok(payload.body.includes("````text"));
  assert.ok(payload.body.includes(data.id));
  assert.ok(!payload.body.includes("192.0.2.1"));
});

test("relay enforces origins, methods, preflights, and complete server configuration", async () => {
  assert.equal(
    (
      await handleIssue(
        request(report(), "https://attacker.example"),
        environment(),
        noNetwork,
      )
    ).status,
    403,
  );
  assert.equal(
    (await handleIssue(request(report(), ""), environment(), noNetwork)).status,
    403,
  );
  const preflight = await handleIssue(
    new Request("https://feedback.example/issues", {
      method: "OPTIONS",
      headers: { Origin: "https://localhost" },
    }),
    {},
    noNetwork,
  );
  assert.equal(preflight.status, 403);
  const allowed = await handleIssue(
    new Request("https://feedback.example/issues", {
      method: "OPTIONS",
      headers: { Origin: "https://localhost" },
    }),
    environment(),
    noNetwork,
  );
  assert.equal(allowed.status, 204);
  assert.equal(
    allowed.headers.get("Access-Control-Allow-Headers"),
    "Content-Type",
  );
  assert.equal(
    (
      await handleIssue(
        new Request("https://feedback.example/issues", {
          headers: { Origin: "https://localhost" },
        }),
        environment(),
        noNetwork,
      )
    ).status,
    405,
  );
  assert.equal(
    (
      await handleIssue(
        request(),
        { ...environment(), GITHUB_TOKEN: undefined },
        noNetwork,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      await handleIssue(
        request(),
        { ...environment(), REPORT_LIMITER: undefined },
        noNetwork,
      )
    ).status,
    503,
  );
  assert.equal(
    (
      await handleIssue(
        new Request("https://feedback.example/health"),
        environment(),
        noNetwork,
      )
    ).status,
    200,
  );
  assert.equal(
    (
      await handleIssue(
        new Request("https://feedback.example/health"),
        {},
        noNetwork,
      )
    ).status,
    503,
  );
});

test("relay rejects malformed, oversized and unexpected report data before contacting GitHub", async () => {
  assert.equal(
    (
      await handleIssue(
        request({ ...report(), recording: "private" }),
        environment(),
        noNetwork,
      )
    ).status,
    400,
  );
  for (const [body, contentType, status] of [
    ["{", "application/json", 400],
    ["x", "text/plain", 415],
    ["x".repeat(65537), "application/json", 413],
  ] as const) {
    const response = await handleIssue(
      new Request("https://feedback.example/issues", {
        method: "POST",
        headers: { Origin: "https://localhost", "Content-Type": contentType },
        body,
      }),
      environment(),
      noNetwork,
    );
    assert.equal(response.status, status);
  }
});

test("relay applies both per-IP and shared throttles and fails closed on limiter errors", async () => {
  for (const name of ["REPORT_LIMITER", "TOTAL_LIMITER"] as const) {
    const env = environment();
    env[name] = {
      limit: async ({ key }) => {
        assert.equal(
          key,
          name === "REPORT_LIMITER" ? "192.0.2.1" : "all-reports",
        );
        return { success: false };
      },
    };
    assert.equal((await handleIssue(request(), env, noNetwork)).status, 429);
  }
  assert.equal(
    (
      await handleIssue(
        request(),
        {
          ...environment(),
          REPORT_LIMITER: {
            limit: async () => {
              throw new Error("Unavailable");
            },
          },
        },
        noNetwork,
      )
    ).status,
    502,
  );
});

test("GitHub rejections, invalid receipts and network failures never report success or expose upstream details", async () => {
  const failures: (typeof fetch)[] = [
    async () =>
      Response.json({ message: "server-only-test-token" }, { status: 403 }),
    async () => Response.json({ number: -1 }, { status: 201 }),
    async () => {
      throw new Error("server-only-test-token");
    },
  ];
  for (const upstream of failures) {
    const response = await handleIssue(request(), environment(), upstream);
    assert.equal(response.status, 502);
    assert.ok(!(await response.text()).includes("server-only-test-token"));
  }
});

test("French feedback accepts the new language while rejecting unknown codes", () => {
  const value = report();
  value.context.language = "fr";
  assert.ok(validReport(value));
  assert.ok(
    !validReport({ ...value, context: { ...value.context, language: "xx" } }),
  );
});

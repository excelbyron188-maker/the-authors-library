import test from "node:test";
import assert from "node:assert/strict";
import { createOpaqueToken, sha256, constantTimeEqual } from "../src/lib/security/crypto";
import { assertSameOrigin } from "../src/lib/security/origin";
import { AppError } from "../src/lib/security/errors";
import { clamp, slugify } from "../src/lib/utils";

test("slugify normalizes accents and punctuation into stable URL slugs", () => {
  assert.equal(slugify("  L'été & Leadership: 101!  "), "l-ete-leadership-101");
  assert.equal(slugify("One   Two"), "one-two");
  assert.equal(slugify("!!!"), "");
});

test("clamp respects both inclusive bounds", () => {
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(4, 0, 10), 4);
  assert.equal(clamp(12, 0, 10), 10);
});

test("opaque tokens are URL-safe and SHA-256 digests are deterministic", () => {
  const token = createOpaqueToken(32);
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(sha256("test").length, 64);
  assert.equal(sha256("test"), sha256("test"));
  assert.notEqual(sha256(token), token);
});

test("constant-time comparison checks equal strings without accepting mismatches", () => {
  assert.equal(constantTimeEqual("same-value", "same-value"), true);
  assert.equal(constantTimeEqual("same-value", "different"), false);
});

test("same-origin guard permits same origin and rejects cross-origin requests", () => {
  const allowed = new Request("https://books.example/api/action", {
    method: "POST",
    headers: { origin: "https://books.example" },
  });
  assert.doesNotThrow(() => assertSameOrigin(allowed));

  const denied = new Request("https://books.example/api/action", {
    method: "POST",
    headers: { origin: "https://attacker.example" },
  });
  assert.throws(() => assertSameOrigin(denied), (error: unknown) => error instanceof AppError && error.code === "INVALID_ORIGIN");
});

test("same-origin guard rejects cross-site fetches without an Origin header", () => {
  const request = new Request("https://books.example/api/action", {
    method: "POST",
    headers: { "sec-fetch-site": "cross-site" },
  });
  assert.throws(() => assertSameOrigin(request), (error: unknown) => error instanceof AppError && error.status === 403);
});

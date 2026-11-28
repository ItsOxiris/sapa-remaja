// MASTER_PROMPT §14 #16: private API responses and pages are never stored in PWA caches.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

globalThis.self = { location: { origin: "http://localhost" }, addEventListener() {} };
const { isCacheable } = createRequire(import.meta.url)("../public/sw.js");
const u = (p) => new URL(p, "http://localhost");

test("API responses are never cacheable", () => {
  for (const p of ["/api/v1/timeline", "/api/v1/journal-entries", "/api/v1/staff/referrals/abc", "/api/v1/me"]) {
    assert.equal(isCacheable(u(p)), false, p);
  }
});

test("private pages are never cacheable", () => {
  for (const p of ["/beranda", "/jurnal", "/riwayat", "/dukungan/abc", "/staff", "/admin", "/"]) {
    assert.equal(isCacheable(u(p)), false, p);
  }
});

test("static assets are cacheable; cross-origin never", () => {
  assert.equal(isCacheable(u("/_next/static/chunks/app.js")), true);
  assert.equal(isCacheable(u("/icon.svg")), true);
  assert.equal(isCacheable(new URL("https://evil.example/_next/static/x.js")), false);
});

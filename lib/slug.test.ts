// 실행: node --test lib/slug.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { toSlug, imagesWithoutAlt, imageUrls, isAllowedImage } from "./slug.ts";

test("toSlug: 한글 유지, 공백→하이픈, 특수문자 제거", () => {
  assert.equal(toSlug("  김치 찌개 (2인분)  "), "김치-찌개-2인분");
  assert.equal(toSlug("Pad Thai / 팟타이!"), "pad-thai-팟타이");
  assert.equal(toSlug("a__b   c"), "a-b-c");
  assert.equal(toSlug("?#/"), "");
});

test("imagesWithoutAlt / imageUrls", () => {
  const md = "![](https://a.com/1.jpg)\n![ ](/2.jpg)\n![김치](https://a.com/3.jpg)";
  assert.deepEqual(imagesWithoutAlt(md), ["https://a.com/1.jpg", "/2.jpg"]);
  assert.deepEqual(imageUrls(md), ["https://a.com/1.jpg", "/2.jpg", "https://a.com/3.jpg"]);
});

test("isAllowedImage", () => {
  const hosts = ["x.supabase.co"];
  assert.ok(isAllowedImage("https://x.supabase.co/a.jpg", hosts));
  assert.ok(isAllowedImage("/local.jpg", hosts));
  assert.ok(!isAllowedImage("//evil.com/a.jpg", hosts));
  assert.ok(!isAllowedImage("http://x.supabase.co/a.jpg", hosts));
  assert.ok(!isAllowedImage("https://other.com/a.jpg", hosts));
  assert.ok(!isAllowedImage("not a url", hosts));
});

// 원고의 깨진 굵게 표기만 빠르게 검사 (발행일 TBD 인 원고 포함). 사용: node scripts/check-bold.mts
import { readdirSync, readFileSync } from "node:fs";
import { findBrokenBold } from "./read-posts.mts";

const dir = new URL("../content/posts/", import.meta.url);
let bad = 0;
for (const f of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  const hit = findBrokenBold(readFileSync(new URL(f, dir), "utf8"));
  if (hit) { bad++; console.log(`${f}: "${hit}"`); }
}
console.log(bad ? `깨진 굵게 ${bad}건` : "깨진 굵게 없음");

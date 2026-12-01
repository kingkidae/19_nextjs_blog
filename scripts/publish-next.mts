// 발행 대기열(publish_at: TBD)에서 번호가 가장 빠른 원고 1편을 "지금" 발행한다.
// 1) 원고의 publish_at 을 현재 시각(KST)으로 바꾸고  2) 그 1편의 upsert SQL 을 파일로 만든다.
// DB 반영(psql)과 git 커밋은 .github/workflows/publish-post.yml 이 한다.
// 사용: node scripts/publish-next.mts [--dry-run]   (dry-run: 원고를 바꾸지 않고 무엇을 발행할지만 출력)
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readPosts } from "./read-posts.mts";
import { upsertSql } from "./upsert-sql.mts";

const dryRun = process.argv.includes("--dry-run");
const output = (key: string, value: string) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
};

const posts = readPosts(); // 전체 검사(링크, 썸네일 파일, 굵게 표기 등)를 통과해야 발행한다
const queue = posts.filter((p) => !p.publishAt);
const next = queue[0];
if (!next) {
  console.log("발행 대기 원고가 없습니다.");
  output("slug", "");
  process.exit(0);
}

const now = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 19) + "+09:00";
console.log(`${dryRun ? "[dry-run] " : ""}발행: ${next.file} (${next.category}) → ${now}`);
console.log(`남은 대기 원고: ${queue.length - 1}편`);
if (dryRun) process.exit(0);

const path = new URL(`../content/posts/${next.file}`, import.meta.url);
const raw = readFileSync(path, "utf8");
const updated = raw.replace(/^publish_at:\s*TBD\s*$/m, `publish_at: ${now}`);
if (updated === raw) throw new Error(`${next.file}: publish_at: TBD 줄을 찾지 못했습니다`);
writeFileSync(path, updated);

const sqlFile = join(process.env.RUNNER_TEMP ?? tmpdir(), "publish-post.sql");
writeFileSync(sqlFile, upsertSql([{ ...next, publishAt: now }]));

output("slug", next.slug);
output("file", next.file);
output("title", next.title);
output("sql", sqlFile);
output("remaining", String(queue.length - 1));

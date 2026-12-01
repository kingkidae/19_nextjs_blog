// 발행 시각이 정해진 원고 전체를 upsert SQL 로 만든다 (대기열 TBD 원고는 제외). DB 를 원고와 다시 맞출 때 쓴다.
// 사용: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
// 적용: supabase db query --remote --yes --file supabase/seed-posts.sql
// (db push --include-seed 는 이미 넣은 시드가 바뀌어도 다시 실행하지 않으므로 글 반영에는 쓰지 않는다)
import { readPosts } from "./read-posts.mts";
import { upsertSql } from "./upsert-sql.mts";

const posts = readPosts().filter((p) => p.publishAt);
console.log(`-- 자동 생성 파일: node scripts/posts-to-sql.mts > supabase/seed-posts.sql
-- 적용: supabase db query --remote --yes --file supabase/seed-posts.sql   여러 번 실행해도 안전하다.
-- 발행 시각이 정해진 원고만 담는다. 대기열(TBD) 원고는 GitHub Actions(.github/workflows/publish-post.yml)가 12시간마다 1편씩 발행한다.
-- 같은 slug 가 있으면 원고 내용으로 덮어쓴다. 연재 글은 관리자 화면이 아니라 content/posts/*.md 에서 고칠 것.
${upsertSql(posts)}`);

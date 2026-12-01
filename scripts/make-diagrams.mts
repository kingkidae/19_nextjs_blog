// 본문 도해(SVG)를 데이터로 만든다. 사용: node scripts/make-diagrams.mts
// steps: 단계 상자 N개를 화살표로 잇는 그림 / rows: 왼쪽 → 오른쪽으로 바꾸는 예시 표
// 손으로 그린 도해(예: 004/backward-schedule.svg, 020/plot-curve.svg)는 여기서 다루지 않는다.
import { mkdirSync, writeFileSync } from "node:fs";

type Step = { title: string; sub?: string; lines: string[] };
type Diagram =
  | { kind: "steps"; file: string; title: string; steps: Step[]; note?: [string, string?] }
  | { kind: "rows"; file: string; title: string; heads: [string, string]; rows: [string, string][]; note?: string };

const STYLE = `<style>
    text { font-family: 'Apple SD Gothic Neo', 'Malgun Gothic', 'Noto Sans KR', sans-serif; fill: #111827; }
    .b { font-weight: 700; } .m { fill: #4b5563; } .c { text-anchor: middle; } .w { fill: #ffffff; }
  </style>`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const frame = (title: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" width="1200" height="675">
  ${STYLE}
  <rect width="1200" height="675" fill="#ffffff"/>
  <text x="600" y="64" font-size="34" class="b c">${esc(title)}</text>
${body}
</svg>
`;

function steps(d: Extract<Diagram, { kind: "steps" }>): string {
  const n = d.steps.length;
  const gap = 44;
  const boxW = (1100 - gap * (n - 1)) / n;
  const y = 110;
  const h = d.note ? 330 : 440;
  const out: string[] = [];
  d.steps.forEach((s, i) => {
    const x = 50 + i * (boxW + gap);
    const cx = x + boxW / 2;
    out.push(`  <rect x="${x}" y="${y}" width="${boxW}" height="${h}" rx="20" fill="#eff6ff" stroke="#bfdbfe" stroke-width="2"/>`);
    out.push(`  <circle cx="${cx}" cy="${y + 52}" r="26" fill="#1d4ed8"/><text x="${cx}" y="${y + 62}" font-size="26" class="b c w">${i + 1}</text>`);
    out.push(`  <text x="${cx}" y="${y + 126}" font-size="28" class="b c">${esc(s.title)}</text>`);
    if (s.sub) out.push(`  <text x="${cx}" y="${y + 158}" font-size="18" class="c" style="fill:#1d4ed8">${esc(s.sub)}</text>`);
    s.lines.forEach((l, j) => out.push(`  <text x="${cx}" y="${y + 210 + j * 34}" font-size="22" class="m c">${esc(l)}</text>`));
    if (i < n - 1) {
      const ax = x + boxW + 8;
      const ay = y + h / 2;
      out.push(`  <path d="M${ax} ${ay - 8} h${gap - 30} v-10 l14 18 l-14 18 v-10 h-${gap - 30} z" fill="#1d4ed8"/>`);
    }
  });
  if (d.note) {
    out.push(`  <rect x="50" y="470" width="1100" height="130" rx="20" fill="#1d4ed8"/>`);
    const [a, b] = d.note;
    out.push(`  <text x="600" y="${b ? 528 : 545}" font-size="27" class="b c w">${esc(a)}</text>`);
    if (b) out.push(`  <text x="600" y="570" font-size="21" class="c" style="fill:#dbeafe">${esc(b)}</text>`);
  }
  return frame(d.title, out.join("\n"));
}

function rows(d: Extract<Diagram, { kind: "rows" }>): string {
  const out = [
    `  <text x="220" y="128" font-size="22" class="m c b">${esc(d.heads[0])}</text>`,
    `  <text x="800" y="128" font-size="22" class="c b" style="fill:#1d4ed8">${esc(d.heads[1])}</text>`,
  ];
  d.rows.forEach(([from, to], i) => {
    const y = 150 + i * 140;
    out.push(`  <rect x="60" y="${y}" width="320" height="110" rx="18" fill="#f1f5f9"/>`);
    out.push(`  <text x="220" y="${y + 64}" font-size="28" class="m c">${esc(from)}</text>`);
    out.push(`  <path d="M398 ${y + 47} h30 v-10 l18 18 l-18 18 v-10 h-30 z" fill="#1d4ed8"/>`);
    out.push(`  <rect x="460" y="${y}" width="680" height="110" rx="18" fill="#eff6ff" stroke="#bfdbfe" stroke-width="2"/>`);
    out.push(`  <text x="800" y="${y + 64}" font-size="26" class="b c">${esc(to)}</text>`);
  });
  if (d.note) out.push(`  <text x="600" y="${150 + d.rows.length * 140 + 30}" font-size="22" class="m c">${esc(d.note)}</text>`);
  return frame(d.title, out.join("\n"));
}

const DIAGRAMS: Diagram[] = [
  {
    kind: "steps", file: "008/writing-three-steps", title: "글쓰기를 쉽게 만드는 3단계",
    steps: [
      { title: "생각 모으기", lines: ["떠오르는 것을", "순서 없이 적는다"] },
      { title: "초고 쓰기", lines: ["고치지 말고", "끝까지 쓴다"] },
      { title: "퇴고하기", lines: ["소리 내어 읽으며", "빼고 고친다"] },
    ],
    note: ["한 번에 잘 쓰려 하지 말고, 단계를 나눈다", "쓰는 나와 고치는 나를 따로 둔다"],
  },
  {
    kind: "steps", file: "009/blog-structure", title: "끝까지 읽히는 블로그 글의 구조",
    steps: [
      { title: "제목", lines: ["검색어를 넣고", "얻을 것을 약속"] },
      { title: "도입", lines: ["독자의 고민에", "공감하고 답 예고"] },
      { title: "본문", lines: ["소제목으로 나눠", "한 단락 한 메시지"] },
      { title: "마무리", lines: ["핵심 요약과", "다음 행동 안내"] },
    ],
    note: ["독자가 검색한 질문에 빠르고 정확하게 답한다"],
  },
  {
    kind: "steps", file: "010/review-four-parts", title: "도움이 되는 상품 리뷰의 4단 구성",
    steps: [
      { title: "구매 이유", lines: ["왜 이 제품을", "골랐는지"] },
      { title: "사용 경험", lines: ["언제, 어디서,", "얼마나 써 봤는지"] },
      { title: "장점과 단점", lines: ["구체적인 근거와", "함께 솔직하게"] },
      { title: "추천 대상", lines: ["누구에게 맞고", "누구에게 안 맞는지"] },
    ],
    note: ["읽는 사람이 '나에게 맞을까?'를 판단할 수 있게 쓴다"],
  },
  {
    kind: "rows", file: "012/show-dont-tell", title: "감정을 말하지 말고 장면을 보여 주기",
    heads: ["감정을 말하면", "장면을 보여 주면"],
    rows: [
      ["슬펐다", "식은 국을 한 숟갈도 뜨지 못했다"],
      ["외로웠다", "하루 종일 휴대폰이 한 번도 울리지 않았다"],
      ["봄이 왔다", "운동화 끈에 벚꽃잎 하나가 걸려 있었다"],
    ],
    note: "독자는 장면을 보고 감정을 스스로 느낀다",
  },
  {
    kind: "steps", file: "013/exam-answer-structure", title: "논술 답안의 기본 구조",
    steps: [
      { title: "서론", sub: "분량 약 15%", lines: ["문제의 핵심과", "내 입장을 밝힌다"] },
      { title: "본론", sub: "분량 약 70%", lines: ["근거와 제시문으로", "입장을 논증한다"] },
      { title: "결론", sub: "분량 약 15%", lines: ["논지를 정리하고", "의의를 덧붙인다"] },
    ],
    note: ["분량 비율은 출발점일 뿐, 문제의 요구가 먼저다", "논제가 묻는 것과 글자 수 조건을 반드시 먼저 확인"],
  },
  {
    kind: "steps", file: "014/aida", title: "홍보 글의 기본 공식 AIDA",
    steps: [
      { title: "주목", sub: "Attention", lines: ["첫 줄에서", "눈길을 끈다"] },
      { title: "흥미", sub: "Interest", lines: ["읽는 사람의", "문제와 연결한다"] },
      { title: "욕구", sub: "Desire", lines: ["얻게 될 변화를", "구체적으로 보여 준다"] },
      { title: "행동", sub: "Action", lines: ["지금 할 일을", "하나만 알려 준다"] },
    ],
    note: ["읽는 사람이 다음에 무엇을 할지 분명하게"],
  },
  {
    kind: "steps", file: "015/star", title: "자기소개서 경험 쓰기: STAR 구조",
    steps: [
      { title: "상황", sub: "Situation", lines: ["언제, 어디서,", "어떤 상황이었나"] },
      { title: "과제", sub: "Task", lines: ["내가 맡은 역할과", "해결할 문제"] },
      { title: "행동", sub: "Action", lines: ["내가 직접", "한 일과 그 이유"] },
      { title: "결과", sub: "Result", lines: ["숫자나 변화로", "보여 주는 결과"] },
    ],
    note: ["행동에 가장 많은 분량을 쓴다", "'우리'가 아니라 '내가' 한 일이 드러나게"],
  },
  {
    kind: "steps", file: "016/experience-to-thought", title: "에세이는 경험에서 생각으로 간다",
    steps: [
      { title: "경험", sub: "장면", lines: ["구체적인 한 장면을", "보여 준다"] },
      { title: "생각", sub: "깨달음", lines: ["그 일로 무엇을", "새로 보게 되었나"] },
      { title: "확장", sub: "나와 독자", lines: ["나의 이야기를", "독자의 삶과 잇는다"] },
    ],
    note: ["경험만 있으면 일기, 생각만 있으면 설교가 된다"],
  },
];

for (const d of DIAGRAMS) {
  const url = new URL(`../public/images/posts/${d.file}.svg`, import.meta.url);
  mkdirSync(new URL(".", url), { recursive: true });
  writeFileSync(url, d.kind === "steps" ? steps(d) : rows(d));
  console.log(`/images/posts/${d.file}.svg`);
}

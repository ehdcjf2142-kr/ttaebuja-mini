import { formatWon, formatGrams, formatGuests } from "./format.js";
import { readBest } from "./storage.js";

/* 칭호는 모드마다 따로 잡는다.
   1분은 손님 몇 명만 받아도 매출이 금방 오르고,
   3분은 콤보와 황금 거품이 길어져 같은 실력도 매출이 훨씬 커진다.
   견습 → 솜씨 → 세신사 → 이태리타월 → 명인 → 전설 */

const RANK_STEPS = {
  60: [60000, 100000, 200000, 320000, 520000],
  180: [250000, 420000, 720000, 1000000, 1650000]
};

const TITLES = [
  { name: "때밀이 견습생", lines: ["때밀이", "견습생"], ink: "blue" },
  { name: "솜씨 좋은 때밀이", lines: ["솜씨 좋은", "때밀이"], ink: "blue" },
  { name: "동네 소문난 세신사", lines: ["동네 소문난", "세신사"], ink: "red" },
  { name: "인간 이태리타월", lines: ["인간", "이태리타월"], ink: "red" },
  { name: "황금 손길 명인", lines: ["황금 손길", "명인"], ink: "red" },
  { name: "전설의 때부자 회장", lines: ["전설의", "때부자 회장"], ink: "red" }
];

const REVIEWS = [
  [
    "문지르다 말길래 당황했지만 시원했어요 ★★★☆☆",
    "타월이 왔다 갔다 해서 등이 살짝 어리둥절 ★★☆☆☆",
    "다음엔 끝까지 밀어 주세요, 사장님 ★★☆☆☆"
  ],
  [
    "조금 따가웠지만 3년 묵은 때가 싹! ★★★★☆",
    "알바 맞아요? 손끝이 제법 프로예요 ★★★★☆",
    "간지러운 데도 있었는데 결과는 깨끗 ★★★★☆"
  ],
  [
    "동네 소문 듣고 왔어요. 소문 그대로예요 ★★★★☆",
    "등짝이 매끈해져서 옷이 잘 미끄러져요 ★★★★★",
    "단골 각입니다. 다음 주도 이 침대요 ★★★★☆"
  ],
  [
    "살살 밀어달라니까 진짜 솜털처럼 감동 ★★★★★",
    "인간 이태리타월 맞네, 때가 국수처럼 빠져요 ★★★★★",
    "피부과 갈 돈을 이 침대에서 아꼈어요 ★★★★★"
  ],
  [
    "등짝이 거울처럼 빛나서 눈이 부셔요 ★★★★★",
    "황금 손이 맞아요. 거품까지 고급졌어요 ★★★★★",
    "나갈 때 목걸이가 더 빛나 보인다는 손님 ★★★★★"
  ],
  [
    "전설은 전설이더라, 때가 먼저 항복했습니다 ★★★★★",
    "목욕탕 간판을 이 손으로 바꿔야겠어요 ★★★★★",
    "손주한테도 여기 사장님만 찾으라 할래요 ★★★★★"
  ]
];

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const FAMILY = '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
const W = 640;
const SCALE = 2;
const OUTER = 22;
const TOOTH = 16;
const GUTTER = 22;
const PAPER = "#fffdf8";

function face(weight, size) {
  return weight + " " + size + "px " + FAMILY;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatWhen(date) {
  return date.getFullYear() + "." + pad(date.getMonth() + 1) + "." + pad(date.getDate())
    + " (" + DAYS[date.getDay()] + ") "
    + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

function titleFor(seconds, revenue) {
  const steps = RANK_STEPS[seconds] || RANK_STEPS[60];
  let tier = 0;
  const amount = Math.max(0, Math.round(revenue) || 0);
  for (let i = 0; i < steps.length; i += 1) {
    if (amount >= steps[i]) tier = i + 1;
  }
  return Object.assign({ tier }, TITLES[tier]);
}

function pickReview(tier) {
  const list = REVIEWS[tier] || REVIEWS[0];
  return list[(Math.random() * list.length) | 0];
}

function dirtQuip(grams) {
  const amount = Math.max(0, Math.round(Number(grams) || 0));
  if (amount <= 0) return "오늘은 때가 휴무였나 봐요";
  if (amount < 500) return "스마트폰 2대 무게!";
  if (amount < 1000) return "생수 한 병 무게!";
  if (amount < 2000) return "수박 반 통 무게!";
  if (amount < 3000) return "큰 수박 한 통 무게!";
  if (amount < 5000) return "볼링공 1개 무게!";
  return "갓 태어난 아기 몸무게!";
}

export function createReport(summary, when) {
  const date = when || new Date();
  const seconds = summary.modeSeconds === 180 ? 180 : 60;
  const title = titleFor(seconds, summary.revenue);
  const revenueText = formatWon(summary.revenue);
  const gramsText = formatGrams(summary.grams);
  const mode = seconds === 180 ? "3분 정식 영업" : "1분 맛보기";
  const modeShort = seconds === 180 ? "3분" : "1분";
  return {
    when: formatWhen(date),
    mode,
    modeFull: seconds === 180,
    revenueText,
    bestLine: bestLineFor(summary, seconds),
    isRecord: !!summary.isRecord,
    servedText: formatGuests(summary.served),
    angryText: formatGuests(summary.angry || 0),
    gramsText,
    quip: dirtQuip(summary.grams),
    comboText: Math.max(0, Math.round(summary.combo) || 0) + "연속",
    title: title.name,
    titleLines: title.lines,
    ink: title.ink,
    review: pickReview(title.tier),
    share: "[초소형 때부자] " + modeShort + " 영업으로 때 " + gramsText
      + " 밀고 '" + title.name + "' 달성! 매출 " + revenueText + " 🛁"
  };
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  const push = (chunk) => {
    const next = line + chunk;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line.trimEnd());
      line = chunk.trimStart();
    } else {
      line = next;
    }
  };
  text.split(/(\s+)/).forEach((token) => {
    if (!token) return;
    if (ctx.measureText(token).width > maxWidth) {
      Array.from(token).forEach((ch) => push(ch));
    } else {
      push(token);
    }
  });
  if (line.trim()) lines.push(line.trimEnd());
  return lines.length ? lines : [""];
}

function bestLineFor(summary, seconds) {
  const previous = Object.prototype.hasOwnProperty.call(summary, "previousBest")
    ? summary.previousBest
    : readBest(seconds);
  if (summary.isRecord && !(previous > 0)) return "첫 최고 기록!";
  if (previous > 0) {
    return (summary.isRecord ? "기존 최고 기록 " : "최고 기록 ") + formatWon(previous);
  }
  const stored = readBest(seconds);
  if (stored > 0) return "최고 기록 " + formatWon(stored);
  return "최고 기록 아직 없음";
}

function tracePaper(ctx, x, y, w, h, depth) {
  const n = Math.max(12, Math.round(w / 18));
  const tw = w / n;
  ctx.beginPath();
  ctx.moveTo(x, y + depth);
  for (let i = 0; i < n; i += 1) {
    const x0 = x + tw * i;
    ctx.lineTo(x0 + tw / 2, y);
    ctx.lineTo(x0 + tw, y + depth);
  }
  ctx.lineTo(x + w, y + h - depth);
  for (let i = n; i > 0; i -= 1) {
    const x0 = x + tw * (i - 1);
    ctx.lineTo(x0 + tw / 2, y + h);
    ctx.lineTo(x0, y + h - depth);
  }
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function paintSeal(ctx, cx, cy, report) {
  const color = report.ink === "blue" ? "#0b6ea8" : "#d0122d";
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 20;
  ctx.font = face(900, size);
  while (size > 13) {
    const widest = Math.max(
      ctx.measureText(report.titleLines[0]).width,
      ctx.measureText(report.titleLines[1]).width
    );
    if (widest <= 84) break;
    size -= 1;
    ctx.font = face(900, size);
  }
  ctx.fillText(report.titleLines[0], 0, -12);
  ctx.fillText(report.titleLines[1], 0, 12);
  ctx.restore();
}

function paintRecord(ctx, cx, top) {
  const label = "NEW RECORD!";
  ctx.save();
  ctx.font = face(900, 24);
  const width = ctx.measureText(label).width + 28;
  const height = 40;
  ctx.translate(cx, top + height / 2);
  ctx.rotate(-0.16);
  ctx.strokeStyle = "#e10600";
  ctx.fillStyle = "#e10600";
  ctx.lineWidth = 3;
  ctx.strokeRect(-width / 2, -height / 2, width, height);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-width / 2 + 5, -height / 2 + 5, width - 10, height - 10);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function scene(ctx, report, paint, pageH) {
  const left = 58;
  const right = W - 58;
  const center = W / 2;
  const paperW = W - 52;
  let y = OUTER + TOOTH + GUTTER;

  if (paint) {
    const sky = ctx.createLinearGradient(0, 0, 0, pageH);
    sky.addColorStop(0, "#e7f7f3");
    sky.addColorStop(1, "#cfe8e2");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, pageH);
    ctx.save();
    ctx.translate(0, 6);
    tracePaper(ctx, 26, OUTER, paperW, pageH - OUTER * 2, TOOTH);
    ctx.fillStyle = "rgba(16, 42, 46, 0.14)";
    ctx.fill();
    ctx.restore();
    tracePaper(ctx, 26, OUTER, paperW, pageH - OUTER * 2, TOOTH);
    ctx.fillStyle = PAPER;
    ctx.fill();
  }

  function centerText(value, font, color, gap) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    if (paint) ctx.fillText(value, center, y);
    y += gap;
  }

  function rule() {
    y += 12;
    if (paint) {
      ctx.save();
      ctx.strokeStyle = "#e0d9cc";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.restore();
    }
    y += 18;
  }

  function row(label, value) {
    const mid = y + 14;
    ctx.textBaseline = "middle";
    ctx.font = face(700, 24);
    ctx.fillStyle = "#5e675f";
    ctx.textAlign = "left";
    const labelWidth = ctx.measureText(label).width;
    if (paint) ctx.fillText(label, left, mid);
    ctx.font = face(900, 26);
    ctx.fillStyle = "#1c2426";
    ctx.textAlign = "right";
    const valueWidth = ctx.measureText(value).width;
    if (paint) ctx.fillText(value, right, mid);
    if (paint && right - valueWidth - 12 > left + labelWidth + 12) {
      ctx.save();
      ctx.strokeStyle = "#d9d1c4";
      ctx.lineWidth = 2;
      ctx.setLineDash([2, 6]);
      ctx.beginPath();
      ctx.moveTo(left + labelWidth + 10, mid);
      ctx.lineTo(right - valueWidth - 10, mid);
      ctx.stroke();
      ctx.restore();
    }
    y += 42;
  }

  centerText("초소형 때부자 목욕탕", face(900, 34), "#14343c", 42);
  centerText("(영업 정산서)", face(800, 22), "#5e675f", 32);
  centerText(report.when, face(700, 20), "#6d675c", 30);

  ctx.font = face(900, 22);
  const pillW = ctx.measureText(report.mode).width + 36;
  const pillH = 36;
  if (paint) {
    roundRect(ctx, center - pillW / 2, y, pillW, pillH, 18);
    ctx.fillStyle = report.modeFull ? "#e5f4fa" : "#e7f6ee";
    ctx.fill();
    ctx.fillStyle = report.modeFull ? "#0b6ea8" : "#0f7a3a";
    ctx.font = face(900, 22);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(report.mode, center, y + pillH / 2 + 1);
  }
  y += pillH;

  rule();
  centerText("총 매출액", face(800, 18), "#8a8478", 28);
  centerText(report.revenueText, face(900, 56), "#14343c", 64);
  centerText(report.bestLine, face(800, 22), "#5e675f", 30);
  if (report.isRecord) {
    y += 6;
    if (paint) paintRecord(ctx, center, y);
    y += 52;
  }

  rule();
  row("씻겨낸 손님", report.servedText);
  row("화내며 나간 손님", report.angryText);
  row("오늘 밀어낸 총 때 무게", report.gramsText);
  y += 4;
  centerText(report.quip, face(900, 24), "#0f7a3a", 34);
  y += 6;
  row("최대 연속 콤보", report.comboText);

  rule();
  centerText("획득 칭호", face(800, 18), "#8a8478", 24);
  if (paint) paintSeal(ctx, center, y + 62, report);
  y += 132;

  rule();
  centerText("오늘의 손님 베스트 한 줄 후기", face(800, 18), "#8a8478", 28);
  ctx.font = face(800, 24);
  const lines = wrap(ctx, report.review, right - left);
  lines.forEach((line) => {
    ctx.font = face(800, 24);
    ctx.fillStyle = "#1c2426";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    if (paint) ctx.fillText(line, center, y);
    y += 34;
  });

  y += 8;
  centerText("감사합니다 · 또 오세요", face(800, 18), "#8a8478", 24);
  y += GUTTER + TOOTH + OUTER;
  return y;
}

export function renderReceipt(report) {
  const probe = document.createElement("canvas").getContext("2d");
  const height = scene(probe, report, false, 0);
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = Math.ceil(height * SCALE);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  scene(ctx, report, true, height);
  return canvas;
}

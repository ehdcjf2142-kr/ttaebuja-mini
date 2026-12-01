const LINES = {
  normal: ["이태리로 박박!", "시원하게 밀어줘!"],
  sensitive: ["부드러운 거요!", "살살 밀어주세요!"]
};

const ROSTER = [
  {
    id: "uncle",
    name: "동네 아저씨",
    skinType: "normal",
    tool: "italy",
    pay: 8000,
    grams: 56,
    skin: "#f3c7ab",
    skinDeep: "#e2ad8e",
    towel: "#1f8a4c",
    hair: "#3a332f",
    lip: "#c47d72",
    rx: 64,
    arm: 22,
    armX: 46
  },
  {
    id: "student",
    name: "민감성 학생",
    skinType: "sensitive",
    tool: "soft",
    pay: 7000,
    grams: 30,
    skin: "#f8d6c6",
    skinDeep: "#efc0ad",
    towel: "#8ecff2",
    hair: "#241c1a",
    lip: "#e08a90",
    rx: 50,
    arm: 16,
    armX: 64
  },
  {
    id: "auntie",
    name: "단골 아주머니",
    skinType: "sensitive",
    tool: "soft",
    pay: 10000,
    grams: 38,
    skin: "#f6cbb6",
    skinDeep: "#e7b49d",
    towel: "#f5a4c0",
    hair: "#6b3a32",
    lip: "#d4276a",
    rx: 56,
    arm: 18,
    armX: 56
  },
  {
    id: "gym",
    name: "근육질 헬스남",
    skinType: "normal",
    tool: "italy",
    pay: 12000,
    grams: 78,
    skin: "#e8b08a",
    skinDeep: "#d3966e",
    towel: "#2a7f88",
    hair: "#2a241f",
    lip: "#c47d72",
    rx: 74,
    arm: 26,
    armX: 36
  }
];

const SPECIAL_CHANCE = 0.18;

const SPECIALS = [
  {
    id: "boss",
    name: "금목걸이 회장님",
    skinType: "normal",
    tool: "italy",
    pay: 14000,
    payMul: 2.5,
    tip: 12000,
    patienceRate: 1.3,
    grams: 48,
    lines: ["이태리로 빨리빨리!", "시간은 금이야, 박박!"],
    skin: "#e7b894",
    skinDeep: "#d6a07e",
    towel: "#1c2c4a",
    hair: "#1a120e",
    lip: "#c47d72",
    rx: 66,
    arm: 20,
    armX: 48
  },
  {
    id: "foreman",
    name: "공사장 반장님",
    skinType: "normal",
    tool: "italy",
    pay: 24000,
    dirt: 2,
    grams: 1800,
    lines: ["묵은 때 두 배, 이태리로!", "힘껏 박박 밀어 줘!"],
    skin: "#e0a888",
    skinDeep: "#c98968",
    towel: "#3e6f86",
    hair: "#2a241f",
    lip: "#b56a58",
    rx: 70,
    arm: 24,
    armX: 40
  }
];

const BY_ID = Object.fromEntries([...ROSTER, ...SPECIALS].map((row) => [row.id, row]));
let uid = 1;

export function makeGuest(avoidId) {
  const source = Math.random() < SPECIAL_CHANCE ? SPECIALS : ROSTER;
  let pool = source.filter((row) => row.id !== avoidId);
  if (!pool.length) pool = source;
  const src = pool[(Math.random() * pool.length) | 0];
  const lines = src.lines || LINES[src.skinType];
  return {
    uid: uid++,
    id: src.id,
    name: src.name,
    skinType: src.skinType,
    tool: src.tool,
    pay: src.pay,
    payMul: src.payMul || 1,
    tip: src.tip || 0,
    patienceRate: src.patienceRate || 1,
    dirt: src.dirt || 1,
    grams: src.grams,
    line: lines[(Math.random() * lines.length) | 0]
  };
}

function look(id) {
  return BY_ID[id] || ROSTER[0];
}

function star(cx, cy, r, fill) {
  let points = "";
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.38;
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    points += (i ? " " : "") + (cx + Math.cos(angle) * radius).toFixed(1);
    points += "," + (cy + Math.sin(angle) * radius).toFixed(1);
  }
  return `<polygon points="${points}" fill="${fill}"/>`;
}

function towel(person) {
  const left = 120 - person.rx + 6;
  const right = 120 + person.rx - 6;
  return `
    <path d="M${left} 188 C ${left + 12} 228, ${right - 12} 228, ${right} 188
             C ${right - 8} 210, 132 222, 120 222
             C 108 222, ${left + 8} 210, ${left} 188 Z" fill="${person.towel}"/>
    <path d="M${left + 16} 198 C 120 214, 120 214, ${right - 16} 196"
      fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="3.2" stroke-linecap="round"/>
  `;
}

function jewel(person) {
  if (person.id !== "boss") return "";
  return `
    <path d="M92 146 Q120 172 148 146" fill="none" stroke="#b8860b" stroke-width="7" stroke-linecap="round"/>
    <path d="M96 148 Q120 166 144 148" fill="none" stroke="#ffe7a2" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="120" cy="170" r="8" fill="#f2c84b" stroke="#8d6410" stroke-width="1.5"/>
    <circle cx="120" cy="170" r="3" fill="#fff6cf"/>
    <path class="glint" d="M116 166 h5" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`;
}

function marks(person) {
  if (person.id === "foreman") {
    return `
      <path d="M98 150 L120 166 L142 150 L138 198 L102 198 Z" fill="#f08a12"/>
      <path d="M114 162 h12 v30 h-12 Z" fill="#ffe08a"/>
      <path d="M104 174 h32" stroke="#fff1c4" stroke-width="4" stroke-linecap="round" opacity=".85"/>
      <path d="M104 186 h32" stroke="#fff1c4" stroke-width="3" stroke-linecap="round" opacity=".45"/>`;
  }
  if (person.id === "gym") {
    return `
      <g fill="none" stroke="${person.skinDeep}" stroke-linecap="round" opacity=".6">
        <path d="M120 156 v36" stroke-width="2.6"/>
        <path d="M104 166 h32" stroke-width="2.3"/>
        <path d="M104 178 h32" stroke-width="2.3"/>
        <path d="M106 190 h28" stroke-width="2.3"/>
      </g>`;
  }
  if (person.id === "uncle") {
    return `
      <ellipse cx="124" cy="186" rx="26" ry="16" fill="${person.skin}"/>
      <circle cx="124" cy="188" r="3.3" fill="${person.skinDeep}" opacity=".55"/>`;
  }
  if (person.id === "auntie") {
    return `
      <path d="M96 132 q24 16 46 0" fill="none" stroke="#f2d56b" stroke-width="2.5"/>
      <circle cx="118" cy="146" r="3.5" fill="#f2d56b"/>`;
  }
  return "";
}

function dirt(person) {
  const spots = [
    [112, 158, 16, 10, "#6b5342", 0.88],
    [140, 152, 12, 8, "#5c493a", 0.8],
    [124, 176, 18, 11, "#7b624e", 0.86],
    [102, 188, 11, 8, "#8a705c", 0.74],
    [146, 186, 13, 8, "#645244", 0.82],
    [122, 168, 30, 18, "#6e5844", 0.26]
  ];
  if (person && person.id === "foreman") {
    spots.push(
      [118, 160, 22, 13, "#4a3b30", 0.95],
      [136, 172, 16, 11, "#3d322a", 0.92],
      [108, 184, 15, 10, "#5a4638", 0.9],
      [128, 196, 20, 11, "#5c4a3c", 0.9],
      [146, 164, 11, 8, "#6a5644", 0.88]
    );
  }
  return `<g class="dirt-layer">${spots.map(([x, y, rx, ry, fill, spot]) =>
    `<ellipse class="dirt" style="--spot:${spot}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
  ).join("")}</g>`;
}

function hairBack(person) {
  const hair = person.hair;
  if (person.id === "auntie") {
    return `
      <circle cx="74" cy="48" r="16" fill="${hair}"/>
      <circle cx="108" cy="36" r="18" fill="${hair}"/>
      <circle cx="144" cy="48" r="16" fill="${hair}"/>
      <circle cx="62" cy="74" r="14" fill="${hair}"/>
      <circle cx="156" cy="74" r="14" fill="${hair}"/>
      <circle cx="70" cy="102" r="12" fill="${hair}"/>
      <circle cx="148" cy="104" r="12" fill="${hair}"/>`;
  }
  return "";
}

function hairFront(person) {
  const hair = person.hair;
  if (person.id === "boss") {
    return `
      <path d="M68 74 Q108 16 150 72 Q136 46 108 40 Q78 48 68 74Z" fill="${hair}"/>
      <path d="M90 38 Q112 24 132 36" fill="none" stroke="#3d312b" stroke-width="3" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="118" cy="32" rx="14" ry="4" fill="#ffffff" opacity=".2"/>`;
  }
  if (person.id === "uncle") {
    return `
      <path d="M70 78 q-8 22 12 24 q-14 -10 -12 -24z" fill="${hair}"/>
      <path d="M146 76 q10 24 -10 26 q14 -12 10 -26z" fill="${hair}"/>
      <ellipse cx="100" cy="48" rx="16" ry="8" fill="#ffffff" opacity=".28"/>`;
  }
  if (person.id === "student") {
    return `
      <path d="M68 70 Q108 28 150 72 Q108 52 68 70Z" fill="${hair}"/>
      <rect x="66" y="66" width="12" height="24" rx="6" fill="${hair}"/>
      <rect x="142" y="66" width="12" height="24" rx="6" fill="${hair}"/>
      <circle cx="150" cy="62" r="4.5" fill="#ff8fb3"/>
      <circle cx="150" cy="62" r="1.8" fill="#ffffff" opacity=".8"/>`;
  }
  if (person.id === "gym") {
    return `
      <path d="M70 72 Q108 34 148 74 Q108 58 70 72Z" fill="${hair}"/>
      <path d="M72 66 h74" stroke="#e23d3d" stroke-width="7" stroke-linecap="round"/>
      <path d="M74 64 h70" stroke="#ffb0aa" stroke-width="2" stroke-linecap="round"/>`;
  }
  return "";
}

function bossFace(person, mood) {
  const lip = person.lip;
  const hurt = mood === "hurt";
  const smile = mood === "sparkle" || mood === "happy"
    ? `<path d="M94 100 q18 18 36 0" fill="${lip}"/><path d="M104 106 q8 8 16 0" fill="#ffd0dc"/>`
    : hurt
      ? `<path d="M98 112 q16 -14 32 0" fill="none" stroke="#d4536a" stroke-width="3.4" stroke-linecap="round"/>`
      : `<path d="M98 102 q16 10 32 0" fill="none" stroke="${lip}" stroke-width="3" stroke-linecap="round"/>`;
  const moodBits = mood === "sparkle"
    ? `${star(46, 50, 7, "#fff4b0")}${star(168, 42, 9, "#ffffff")}${star(170, 96, 5, "#ffe7a0")}`
    : hurt
      ? `<path d="M164 48 l8 8 M172 48 l-8 8" stroke="#e23d3d" stroke-width="3.2" stroke-linecap="round"/>
         <ellipse cx="78" cy="98" rx="3.2" ry="5.4" fill="#7ec8f0"/>`
      : "";
  const tilt = hurt ? ` transform="rotate(-8 108 74)"` : "";
  return `
    ${smile}
    <ellipse cx="74" cy="92" rx="8" ry="4" fill="#ffb3c7" opacity=".82"/>
    <ellipse cx="144" cy="92" rx="8" ry="4" fill="#ffb3c7" opacity=".82"/>
    <path d="M108 84 q8 8 0 14" fill="none" stroke="${person.skinDeep}" stroke-width="2.4" stroke-linecap="round"/>
    <g${tilt}>
      <path d="M66 74 L56 68" stroke="#141414" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M150 74 L160 68" stroke="#141414" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="70" y="64" width="34" height="20" rx="6" fill="#161616" stroke="#e6c15a" stroke-width="1.6"/>
      <rect x="112" y="64" width="34" height="20" rx="6" fill="#161616" stroke="#e6c15a" stroke-width="1.6"/>
      <path d="M104 72 h10" stroke="#161616" stroke-width="4" stroke-linecap="round"/>
      <path class="glint" d="M76 70 h16" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <path class="glint" d="M118 70 h14" stroke="#ffe9a0" stroke-width="2" stroke-linecap="round"/>
    </g>
    ${moodBits}`;
}

function face(person, mood) {
  if (person.id === "boss") return bossFace(person, mood);
  const brow = person.id === "uncle" || person.id === "gym" ? 3.6 : 2.3;
  const hair = person.hair;
  const lip = person.lip;
  const drop = person.id === "uncle" ? 7 : 0;
  const blush = mood === "hurt" ? "#ff8aa0" : "#ffb3c7";
  const blushA = mood === "happy" || mood === "sparkle" ? 0.95 : 0.75;
  const cheeks = `
    <ellipse cx="74" cy="${90 + drop * 0.15}" rx="9" ry="4.5" fill="${blush}" opacity="${blushA}"/>
    <ellipse cx="144" cy="${90 + drop * 0.15}" rx="9" ry="4.5" fill="${blush}" opacity="${blushA}"/>`;
  const nose = `<path d="M110 82 q7 8 0 12" fill="none" stroke="${person.skinDeep}" stroke-width="2.6" stroke-linecap="round"/>`;
  let features = "";

  if (mood === "happy") {
    features = `
      <path d="M80 60 q14 -10 24 2" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      <path d="M116 62 q12 -12 24 0" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      <path d="M82 78 q12 -16 24 0" fill="none" stroke="#243036" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M116 78 q12 -16 24 0" fill="none" stroke="#243036" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M96 ${96 + drop} q16 16 36 0" fill="none" stroke="${lip}" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M150 58 q7 10 0 16 q-6 -6 0 -16z" fill="#b7e6fb"/>`;
  } else if (mood === "hurt") {
    features = `
      <path d="M78 62 L104 76" fill="none" stroke="${hair}" stroke-width="${brow + 0.8}" stroke-linecap="round"/>
      <path d="M116 76 L142 62" fill="none" stroke="${hair}" stroke-width="${brow + 0.8}" stroke-linecap="round"/>
      <path d="M84 76 l9 10 M93 76 l-9 10" fill="none" stroke="#243036" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M120 76 l9 10 M129 76 l-9 10" fill="none" stroke="#243036" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="76" cy="100" rx="3.6" ry="6.4" fill="#7ec8f0"/>
      <ellipse cx="146" cy="98" rx="3.2" ry="5.6" fill="#7ec8f0"/>
      <path d="M98 ${112 + drop} q16 -16 36 0" fill="none" stroke="#d4536a" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M160 46 l8 8 M168 46 l-8 8" stroke="#e23d3d" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (mood === "sparkle") {
    features = `
      <path d="M80 58 q14 -8 24 2" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      <path d="M116 58 q12 -8 24 2" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      ${star(94, 76, 13, "#ffd45a")}
      ${star(126, 76, 13, "#ffd45a")}
      ${star(94, 76, 5, "#fff8d8")}
      ${star(126, 76, 5, "#fff8d8")}
      <path d="M96 ${94 + drop} q18 20 38 0" fill="${lip}"/>
      <path d="M106 ${102 + drop} q8 8 18 0" fill="#ffd0dc"/>
      ${star(48, 58, 8, "#fff4b0")}
      ${star(168, 48, 10, "#ffffff")}
      ${star(172, 102, 6, "#c8f4ff")}
      ${star(42, 108, 5, "#ffe1ef")}`;
  } else {
    features = `
      <path d="M80 62 q12 -7 22 1" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      <path d="M116 62 q12 -7 22 1" fill="none" stroke="${hair}" stroke-width="${brow}" stroke-linecap="round"/>
      <ellipse cx="94" cy="76" rx="11.5" ry="12.5" fill="#fffdf8"/>
      <ellipse cx="126" cy="76" rx="11.5" ry="12.5" fill="#fffdf8"/>
      <circle cx="96.5" cy="78" r="5.2" fill="#243036"/>
      <circle cx="128.5" cy="78" r="5.2" fill="#243036"/>
      <circle cx="98.6" cy="75.6" r="1.8" fill="#ffffff"/>
      <circle cx="130.6" cy="75.6" r="1.8" fill="#ffffff"/>
      <path d="M98 ${96 + drop} q14 12 30 0" fill="none" stroke="${lip}" stroke-width="3" stroke-linecap="round"/>`;
  }

  return features + cheeks + nose;
}

function extras(person, mood) {
  if (person.id === "foreman") {
    const tilt = mood === "hurt" ? ` transform="rotate(-7 108 58)"` : "";
    return `
      <g${tilt}>
        <path d="M66 64 Q108 12 150 64 Q108 36 66 64Z" fill="#ffd84a"/>
        <path d="M88 36 Q108 22 124 34" fill="none" stroke="#fff6c8" stroke-width="3" stroke-linecap="round" opacity=".85"/>
        <rect x="56" y="54" width="104" height="14" rx="6" fill="#e6ae00"/>
        <rect x="98" y="40" width="20" height="11" rx="3" fill="#fff6c8" stroke="#e0a800" stroke-width="1"/>
      </g>
      <path d="M94 112 q14 8 28 0" fill="none" stroke="#6a5348" stroke-width="2" opacity=".45" stroke-linecap="round"/>`;
  }
  if (person.id === "uncle") {
    const y = mood === "sparkle" ? 100 : 96;
    return `<path d="M94 ${y} q16 14 36 0 q-8 6 -18 6 q-10 0 -18 -6z" fill="${person.hair}"/>`;
  }
  if (person.id === "student") {
    return `
      <circle cx="94" cy="76" r="16" fill="none" stroke="#2c3a44" stroke-width="2.4"/>
      <circle cx="126" cy="76" r="16" fill="none" stroke="#2c3a44" stroke-width="2.4"/>
      <path d="M110 76 h12" stroke="#2c3a44" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  if (person.id === "auntie") {
    return `
      <circle cx="138" cy="96" r="1.7" fill="#c47a6a"/>
      <circle cx="158" cy="92" r="3.6" fill="#f2d56b" stroke="#e0b84a" stroke-width=".8"/>`;
  }
  return "";
}

export function customerSvg(id, mood) {
  const person = look(id);
  const armL = person.armX;
  const armR = 240 - person.armX;
  return `<svg class="customer-svg" data-mood="${mood}" viewBox="0 0 240 270" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <ellipse cx="120" cy="214" rx="74" ry="13" fill="rgba(8,50,30,.16)"/>
    <ellipse cx="104" cy="100" rx="64" ry="28" fill="#efe0cc"/>
    <ellipse cx="104" cy="94" rx="58" ry="22" fill="#fffaf3"/>
    <ellipse cx="86" cy="88" rx="22" ry="9" fill="#ffffff" opacity=".85"/>
    <ellipse cx="${armL}" cy="158" rx="${person.arm}" ry="34" fill="${person.skinDeep}" transform="rotate(-28 ${armL} 158)"/>
    <ellipse cx="${armR}" cy="158" rx="${person.arm}" ry="34" fill="${person.skinDeep}" transform="rotate(28 ${armR} 158)"/>
    <circle cx="${armL - 8}" cy="188" r="${person.arm * 0.62}" fill="${person.skin}"/>
    <circle cx="${armR + 8}" cy="188" r="${person.arm * 0.62}" fill="${person.skin}"/>
    <ellipse cx="120" cy="136" rx="${Math.max(36, person.rx - 6)}" ry="26" fill="${person.skin}"/>
    <ellipse cx="120" cy="172" rx="${person.rx + 4}" ry="56" fill="${person.skinDeep}"/>
    <ellipse cx="120" cy="170" rx="${person.rx}" ry="54" fill="${person.skin}"/>
    <ellipse cx="102" cy="154" rx="16" ry="10" fill="#ffffff" opacity=".18"/>
    ${marks(person)}
    ${dirt(person)}
    ${jewel(person)}
    <g class="gleam">
      <ellipse cx="98" cy="154" rx="14" ry="7" fill="#ffffff"/>
      <ellipse cx="136" cy="166" rx="8" ry="4" fill="#ffffff"/>
      <ellipse cx="118" cy="188" rx="20" ry="8" fill="#ffffff"/>
    </g>
    ${towel(person)}
    <ellipse cx="96" cy="232" rx="24" ry="15" fill="${person.skin}"/>
    <ellipse cx="146" cy="232" rx="24" ry="15" fill="${person.skin}"/>
    <ellipse cx="112" cy="124" rx="18" ry="14" fill="${person.skin}"/>
    <g transform="rotate(-14 108 118)">
      <ellipse cx="64" cy="84" rx="8" ry="11" fill="${person.skinDeep}"/>
      <ellipse cx="152" cy="84" rx="8" ry="11" fill="${person.skinDeep}"/>
      ${hairBack(person)}
      <circle cx="108" cy="78" r="40" fill="${person.skin}"/>
      ${hairFront(person)}
      ${face(person, mood)}
      ${extras(person, mood)}
    </g>
  </svg>`;
}

function miniHair(person) {
  const hair = person.hair;
  if (person.id === "uncle") {
    return `
      <path d="M30 32 q-2 12 7 13 q-7 -5 -7 -13z" fill="${hair}"/>
      <path d="M60 32 q2 12 -7 13 q7 -5 7 -13z" fill="${hair}"/>
      <ellipse cx="42" cy="22" rx="6" ry="3" fill="#ffffff" opacity=".28"/>
      <path d="M36 39 h18 q-2 4 -9 4 q-7 0 -9 -4z" fill="${hair}"/>`;
  }
  if (person.id === "student") {
    return `<path d="M30 34 Q45 14 60 34 Q45 24 30 34Z" fill="${hair}"/>`;
  }
  if (person.id === "auntie") {
    return `
      <circle cx="32" cy="22" r="7" fill="${hair}"/>
      <circle cx="45" cy="16" r="8" fill="${hair}"/>
      <circle cx="58" cy="22" r="7" fill="${hair}"/>
      <circle cx="28" cy="34" r="6" fill="${hair}"/>
      <circle cx="62" cy="34" r="6" fill="${hair}"/>
      <circle cx="58" cy="40" r="2.2" fill="#f2d56b"/>`;
  }
  if (person.id === "boss" || person.id === "foreman") return "";
  return `
    <path d="M31 33 Q45 16 59 33 Q45 26 31 33Z" fill="${hair}"/>
    <path d="M32 29 h26" stroke="#e23d3d" stroke-width="3.2" stroke-linecap="round"/>`;
}

function miniGear(person) {
  if (person.id === "boss") {
    return `
      <path d="M30 31 Q45 14 60 31 Q45 24 30 31Z" fill="#1a120e"/>
      <rect x="32" y="31" width="12" height="7" rx="2" fill="#161616" stroke="#e6c15a" stroke-width=".6"/>
      <rect x="46" y="31" width="12" height="7" rx="2" fill="#161616" stroke="#e6c15a" stroke-width=".6"/>
      <path d="M44 34 h2" stroke="#161616" stroke-width="2"/>
      <path class="glint" d="M34 33 h6" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M36 56 Q45 65 54 56" fill="none" stroke="#e6b422" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="45" cy="64" r="2.5" fill="#ffd76a" stroke="#a87410" stroke-width=".6"/>`;
  }
  if (person.id === "foreman") {
    return `
      <path d="M26 29 Q45 8 64 29 Q45 20 26 29Z" fill="#ffd84a"/>
      <rect x="23" y="25" width="44" height="8" rx="3" fill="#e6ae00"/>
      <rect x="40" y="17" width="10" height="7" rx="2" fill="#fff6c8"/>
      <rect x="30" y="52" width="30" height="4" rx="1" fill="#ffe08a"/>`;
  }
  return "";
}

export function miniSvg(id) {
  const person = look(id);
  const wide = id === "gym" || id === "foreman";
  const bodyX = wide ? 20 : 26;
  const bodyW = wide ? 50 : 38;
  const armX = wide ? 10 : 16;
  const armW = wide ? 12 : 10;
  const armR = wide ? 68 : 64;
  return `<svg class="guest" data-guest="${id}" viewBox="0 0 90 108" width="90" height="108" aria-hidden="true">
    <rect x="30" y="96" width="6" height="10" rx="1.5" fill="#b6783c"/>
    <rect x="54" y="96" width="6" height="10" rx="1.5" fill="#b6783c"/>
    <rect x="18" y="88" width="54" height="11" rx="5" fill="#e4a45e"/>
    <rect x="22" y="90" width="46" height="3" rx="1.5" fill="#f8d7a8"/>
    <rect x="${armX}" y="50" width="${armW}" height="18" rx="5" fill="${person.skin}"/>
    <rect x="${armR}" y="50" width="${armW}" height="18" rx="5" fill="${person.skin}"/>
    <rect x="34" y="74" width="8" height="16" rx="3" fill="${person.skin}"/>
    <rect x="48" y="74" width="8" height="16" rx="3" fill="${person.skin}"/>
    <rect x="${bodyX}" y="44" width="${bodyW}" height="34" rx="16" fill="${person.towel}"/>
    ${person.id === "auntie" ? miniHair(person) : ""}
    <circle cx="45" cy="34" r="16" fill="${person.skin}"/>
    ${person.id === "auntie" ? "" : miniHair(person)}
    <circle cx="39" cy="35" r="1.8" fill="#243036"/>
    <circle cx="51" cy="35" r="1.8" fill="#243036"/>
    <path d="M39 41 q6 4 12 0" fill="none" stroke="${person.lip}" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="33" cy="39" rx="3" ry="1.6" fill="#ffb7c8" opacity=".85"/>
    <ellipse cx="57" cy="39" rx="3" ry="1.6" fill="#ffb7c8" opacity=".85"/>
    ${person.id === "student" ? `<circle cx="39" cy="35" r="5.1" fill="none" stroke="#243036" stroke-width="1.15"/><circle cx="51" cy="35" r="5.1" fill="none" stroke="#243036" stroke-width="1.15"/><path d="M44 35 h2" stroke="#243036" stroke-width="1.1"/>` : ""}
    ${miniGear(person)}
  </svg>`;
}

export function iconSvg(kind) {
  if (kind === "soft") {
    return `<svg viewBox="0 0 64 48" aria-hidden="true">
      <path d="M6 32c4-20 48-22 52 0 2 12-8 14-26 14S4 44 6 32z" fill="#f7a8c2"/>
      <path d="M12 30c12-12 32-10 42 2" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>
      <path d="M14 20c8-10 18-10 26 0" fill="none" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" opacity=".7"/>
    </svg>`;
  }
  if (kind === "water") {
    return `<svg viewBox="0 0 64 48" aria-hidden="true">
      <path d="M8 28c2-14 12-20 24-20s22 6 24 20" fill="#7ec8f0"/>
      <path d="M8 28c2-14 12-20 24-20s22 6 24 20" fill="none" stroke="#0b6ea8" stroke-width="2.2"/>
      <ellipse cx="32" cy="28" rx="24" ry="9" fill="#d7f1ff" stroke="#0b6ea8" stroke-width="2.2"/>
      <ellipse cx="26" cy="26" rx="8" ry="3" fill="#ffffff" opacity=".85"/>
      <path d="M50 18c8 1 12 6 11 12" fill="none" stroke="#0b6ea8" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  if (kind === "sparkle") {
    return `<svg viewBox="0 0 64 48" aria-hidden="true">
      <polygon points="32,4 36.5,18 52,22 36.5,26 32,42 27.5,26 12,22 27.5,18" fill="#ffd45a"/>
      <polygon points="14,8 16,14 22,16 16,18 14,24 12,18 6,16 12,14" fill="#fff6c8"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 64 48" aria-hidden="true">
    <rect x="6" y="6" width="52" height="36" rx="7" fill="#1f8a4c"/>
    <path d="M6 16h52M6 26h52M6 36h52M18 6v36M30 6v36M42 6v36M54 6v36" stroke="#d7ffe8" stroke-width="1.7" opacity=".92"/>
    <path d="M12 12h16" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".4"/>
  </svg>`;
}

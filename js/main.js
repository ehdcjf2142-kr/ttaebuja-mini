import { formatClock, formatWon, formatGrams, formatGuests } from "./format.js";
import { labelBest, readBest } from "./storage.js";
import { customerSvg, miniSvg, iconSvg } from "./customers.js";
import { createFx } from "./particles.js";
import { createSession } from "./session.js";
import { hooks } from "./hooks.js";
import { createSound } from "./sound.js";
import { createReport, renderReceipt } from "./receipt.js";

const session = createSession();
const sound = createSound();
const byId = (id) => document.getElementById(id);

function tapHook(name, fn) {
  const prev = hooks[name];
  hooks[name] = (detail) => {
    if (typeof prev === "function") prev(detail);
    fn(detail);
  };
}

tapHook("scrub", (detail) => sound.scrub(detail && detail.speed));
tapHook("wrong", () => sound.wrong());
tapHook("rinse", () => sound.rinse());
tapHook("combo", (detail) => {
  if (detail && detail.fever) sound.fever();
});
tapHook("shiftEnd", () => {
  sound.cut();
});

const screen = byId("screen");
const title = byId("title");
const result = byId("result");
const stage = byId("stage");
const shop = byId("shop-state");
const bed = byId("bed");
const bedWrap = byId("bed-wrap");
const banner = byId("banner");
const feverBanner = byId("fever-banner");
const scrubber = byId("scrubber");
const timerEl = byId("timer");
const timeStat = timerEl.parentElement;
const comboStat = byId("combo-stat");
const muteButton = byId("mute");
const customer = byId("customer");
const tilt = byId("customer-tilt");
const pop = byId("customer-pop");
const bench = byId("bench");
const queue = byId("queue");
const bubble = byId("order");
const bubbleCopy = byId("bubble-copy");
const bubbleIco = byId("bubble-ico");
const waterButton = document.querySelector('[data-tool="water"]');
const fx = createFx(byId("fx"));
const app = byId("app");

const drawn = {
  guest: "",
  uid: 0,
  queue: "",
  bubble: "",
  icon: "",
  tilt: "",
  tool: "",
  texts: {}
};

let bannerTimer = 0;
let followTimer = 0;
let bannerSticky = false;
let scrubX = 0;
let scrubY = 0;
let report = null;
let toastTimer = 0;

function text(id, value) {
  if (drawn.texts[id] === value) return;
  drawn.texts[id] = value;
  byId(id).textContent = value;
}

function paintBests() {
  text("best-60", labelBest(readBest(60)));
  text("best-180", labelBest(readBest(180)));
}

function showBanner(message, sticky, ms) {
  window.clearTimeout(bannerTimer);
  banner.textContent = message;
  banner.classList.add("is-on");
  bannerSticky = !!sticky;
  if (!bannerSticky) {
    bannerTimer = window.setTimeout(() => {
      banner.classList.remove("is-on");
      bannerSticky = false;
    }, ms || 1500);
  }
}

function hideBanner() {
  window.clearTimeout(bannerTimer);
  window.clearTimeout(followTimer);
  bannerSticky = false;
  banner.classList.remove("is-on");
}

function clearSpectacle() {
  hideBanner();
  hideScrubber();
  fx.clear();
  sound.cut();
  bed.classList.remove("is-shake", "is-rub");
  pop.classList.remove("is-arriving");
  screen.classList.remove("is-fever", "is-rush");
  timerEl.classList.remove("is-rush", "is-urgent");
  timeStat.classList.remove("is-rush", "is-urgent");
  comboStat.classList.remove("is-fever");
  feverBanner.hidden = true;
  byId("combo").classList.remove("is-break");
  waterButton.classList.remove("is-call");
  bedWrap.querySelectorAll(".floater").forEach((node) => node.remove());
  screen.querySelectorAll(".is-pop").forEach((node) => node.classList.remove("is-pop"));
  drawn.tilt = "";
  tilt.style.transform = "";
}

function pulse(id) {
  const node = byId(id);
  node.classList.remove("is-pop");
  void node.offsetWidth;
  node.classList.add("is-pop");
}

function showFloater(message, hot) {
  const node = document.createElement("p");
  node.className = hot ? "floater is-hot" : "floater";
  node.textContent = message;
  bedWrap.appendChild(node);
  window.setTimeout(() => node.remove(), 1100);
}

function shownSeconds(remaining) {
  if (remaining <= 0) return 0;
  return Math.ceil(remaining - 1e-6);
}

function placeScrubber(x, y, rot) {
  scrubX = x;
  scrubY = y;
  scrubber.hidden = false;
  scrubber.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg)`;
}

function hideScrubber() {
  scrubber.hidden = true;
}

function paint() {
  const view = session.view();
  text("timer", formatClock(shownSeconds(view.remaining)));
  const urgent = view.rush && view.remaining <= 10;
  timerEl.classList.toggle("is-rush", view.rush);
  timerEl.classList.toggle("is-urgent", urgent);
  timeStat.classList.toggle("is-rush", view.rush);
  timeStat.classList.toggle("is-urgent", urgent);
  text("revenue", formatWon(view.revenue));
  text("combo", String(view.combo));
  const comboRatio = view.fever ? view.feverRatio : (view.combo % 3) / 3;
  byId("combo-fill").style.width = `${comboRatio * 100}%`;
  comboStat.classList.toggle("is-fever", view.fever);
  screen.classList.toggle("is-fever", view.fever);
  screen.classList.toggle("is-rush", view.rush);
  feverBanner.hidden = !view.fever;
  sound.sync(view.phase, view.remaining);
  text("served", formatGuests(view.served));
  text("grams", formatGrams(view.grams));
  text("queue-count", String(view.queue.length));

  const dirt = Math.round(view.progress);
  const patience = Math.round(view.patience);
  byId("dirt-fill").style.width = `${dirt}%`;
  byId("patience-fill").style.width = `${patience}%`;
  text("dirt-pct", `${dirt}%`);
  text("patience-pct", `${patience}%`);
  byId("dirt-meter").setAttribute("aria-valuenow", String(dirt));
  byId("patience-meter").setAttribute("aria-valuenow", String(patience));
  byId("patience-fill").classList.toggle("is-low", patience < 34);
  byId("patience-fill").classList.toggle("is-mid", patience >= 34 && patience < 67);
  customer.style.setProperty("--dirt", ((100 - view.progress) / 100).toFixed(3));
  customer.classList.toggle("is-sparkle", view.mood === "sparkle");
  bed.classList.toggle("is-rub", view.rubbing);
  if (screen.dataset.phase !== view.phase) screen.dataset.phase = view.phase;

  document.querySelectorAll("#tray [data-tool]").forEach((button) => {
    const on = button.dataset.tool === view.tool;
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  waterButton.classList.toggle("is-call", view.ready);
  waterButton.setAttribute("aria-label", view.ready ? "물 바가지로 헹구기, 준비됨" : "물 바가지 헹구기");
  screen.dataset.tool = view.tool || "";

  const transform = `translate(${view.nudgeX.toFixed(2)}px, ${view.nudgeY.toFixed(2)}px) rotate(${view.tilt.toFixed(2)}deg)`;
  if (drawn.tilt !== transform) {
    drawn.tilt = transform;
    tilt.style.transform = transform;
  }

  if (view.rubbing && view.tool) {
    if (drawn.tool !== view.tool) {
      drawn.tool = view.tool;
      scrubber.innerHTML = iconSvg(view.tool);
    }
    placeScrubber(scrubX, scrubY, view.tilt);
  } else if (!scrubber.hidden) {
    hideScrubber();
  }

  if (!view.guest) {
    if (drawn.guest) {
      pop.innerHTML = "";
      pop.classList.remove("is-arriving");
      bench.innerHTML = "";
      drawn.guest = "";
      drawn.uid = 0;
      drawn.queue = "";
      drawn.bubble = "";
      drawn.icon = "";
      fx.clear();
    }
    if (bubble.dataset.guest) bubble.dataset.guest = "";
    return;
  }

  const guestKey = `${view.guest.uid}:${view.mood}`;
  if (drawn.guest !== guestKey) {
    const arriving = drawn.uid !== view.guest.uid;
    pop.innerHTML = customerSvg(view.guest.id, view.mood);
    if (arriving) {
      pop.classList.remove("is-arriving");
      void pop.offsetWidth;
      pop.classList.add("is-arriving");
      text("bed-desc", `${view.guest.name} 손님이 침대에 누워 있습니다.`);
      fx.clear();
    }
    drawn.guest = guestKey;
    drawn.uid = view.guest.uid;
  }

  if (drawn.bubble !== view.bubble) {
    bubbleCopy.textContent = view.bubble;
    drawn.bubble = view.bubble;
  }
  if (drawn.icon !== view.icon) {
    bubbleIco.innerHTML = iconSvg(view.icon);
    bubble.dataset.want = view.guest.tool;
    drawn.icon = view.icon;
  }
  if (bubble.dataset.guest !== view.guest.id) bubble.dataset.guest = view.guest.id;

  const queueKey = view.queue.map((guest) => guest.uid).join(".");
  if (drawn.queue !== queueKey) {
    bench.innerHTML = view.queue.map((guest) => miniSvg(guest.id)).join("");
    queue.setAttribute("aria-label", `대기 손님 ${view.queue.map((guest) => guest.name).join(", ")}`);
    drawn.queue = queueKey;
  }
}

function applyEvents() {
  const batch = session.flush();
  batch.forEach((event) => {
    if (event.type === "hint") {
      if (!bannerSticky) showBanner(event.detail.text);
      return;
    }
    if (event.type === "ready") {
      showBanner("다 밀었다! 헹구기!", true);
      return;
    }
    if (event.type === "shake") {
      bed.classList.remove("is-shake");
      void bed.offsetWidth;
      bed.classList.add("is-shake");
      return;
    }
    if (event.type === "paid") {
      hideBanner();
      const size = fx.size();
      fx.clear();
      fx.burst(size.w * 0.5, size.h * 0.42);
      showFloater(`+${formatWon(event.detail.pay)}`, event.detail.feverPay);
      pulse("revenue");
      pulse("served");
      pulse("grams");
      pulse("combo");
      return;
    }
    if (event.type === "rush") {
      const restoreReady = session.view().ready && session.view().phase === "play";
      showBanner("⏰ 마감 임박! 마지막 스퍼트!", false, 2000);
      if (restoreReady) {
        window.clearTimeout(followTimer);
        followTimer = window.setTimeout(() => {
          const next = session.view();
          if (next.ready && next.phase === "play") showBanner("다 밀었다! 헹구기!", true);
        }, 2100);
      }
      return;
    }
    if (event.type === "angry") {
      hideBanner();
      showBanner("손님이 화를 내며 나갔어요");
      const combo = byId("combo");
      combo.classList.remove("is-break");
      void combo.offsetWidth;
      combo.classList.add("is-break");
      return;
    }
    if (event.type === "over") {
      session.pointerUp();
      clearSpectacle();
      shop.textContent = "마감";
      shop.classList.remove("is-live");
      shop.classList.add("is-closed");
      showResult(event.detail);
    }
  });
}

function openShift(seconds) {
  sound.unlock();
  closeShot();
  if (session.view().phase !== "idle") return;
  if (seconds !== 60 && seconds !== 180) return;
  session.start(seconds);
  clearSpectacle();
  drawn.texts = {};
  title.classList.add("is-hidden");
  title.setAttribute("aria-hidden", "true");
  title.setAttribute("aria-modal", "false");
  title.inert = true;
  result.classList.add("is-hidden");
  result.inert = true;
  result.setAttribute("aria-hidden", "true");
  stage.inert = false;
  screen.dataset.mode = String(seconds);
  shop.textContent = "영업중";
  shop.classList.add("is-live");
  shop.classList.remove("is-closed");
  paint();
  screen.classList.add("is-open");
  showBanner("타월을 골라 주세요", false, 3200);
  screen.focus({ preventScroll: true });
}

function showResult(summary) {
  report = createReport(summary);
  byId("r-when").textContent = report.when;
  const mode = byId("r-mode");
  mode.textContent = report.mode;
  mode.classList.toggle("is-full", report.modeFull);
  byId("r-money").textContent = report.revenueText;
  byId("r-best").textContent = report.bestLine;
  byId("r-served").textContent = report.servedText;
  byId("r-angry").textContent = report.angryText;
  byId("r-grams").textContent = report.gramsText;
  byId("r-quip").textContent = report.quip;
  byId("r-combo").textContent = report.comboText;
  byId("r-rank").textContent = "획득 칭호 " + report.title;
  byId("r-seal-a").textContent = report.titleLines[0];
  byId("r-seal-b").textContent = report.titleLines[1];
  byId("r-seal").dataset.ink = report.ink;
  byId("r-review").textContent = report.review;
  const stamp = byId("r-stamp");
  stamp.hidden = !report.isRecord;
  stamp.classList.remove("is-in");
  if (report.isRecord) {
    void stamp.offsetWidth;
    stamp.classList.add("is-in");
  }
  const sheet = byId("result-sheet");
  sheet.scrollTop = 0;
  const receipt = sheet.querySelector(".receipt");
  if (receipt) receipt.scrollTop = 0;
  result.classList.remove("is-hidden");
  result.inert = false;
  result.setAttribute("aria-hidden", "false");
  stage.inert = true;
  sheet.focus({ preventScroll: true });
}

function replaySame() {
  const seconds = session.view().mode === 180 ? 180 : 60;
  closeShot();
  session.pointerUp();
  session.stop();
  report = null;
  hideBanner();
  openShift(seconds);
}

function toast(message) {
  const node = byId("toast");
  node.textContent = message;
  node.classList.remove("is-on");
  void node.offsetWidth;
  node.classList.add("is-on");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.classList.remove("is-on"), 2200);
}

function legacyCopy(text) {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.width = "2em";
  area.style.height = "2em";
  area.style.padding = "0";
  area.style.border = "none";
  area.style.outline = "none";
  area.style.boxShadow = "none";
  area.style.background = "transparent";
  area.style.fontSize = "16px";
  area.style.userSelect = "text";
  area.style.webkitUserSelect = "text";
  document.body.appendChild(area);
  area.focus();
  area.select();
  try {
    area.setSelectionRange(0, area.value.length);
  } catch (error) {
    /* 구형 브라우저는 select만으로 충분하다 */
  }
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (error) {
    ok = false;
  }
  area.remove();
  return ok;
}

function copyResult() {
  if (!report) return;
  const text = report.share;
  const done = (ok) => {
    toast(ok ? "복사 완료! 카톡에 붙여넣어 보세요" : "복사를 못 했어요. 다시 눌러 주세요");
  };
  /* 클립보드 API는 거절이 늦게 돌아온다. 그때는 클릭이 풀려서
     구형 복사가 막히므로, 클릭이 살아있는 지금 먼저 받아 둔다. */
  const legacyOk = legacyCopy(text);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(legacyOk));
    return;
  }
  done(legacyOk);
}

function dataUrlToBlob(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const header = dataUrl.slice(0, comma);
  const mime = (header.match(/:(.*?);/) || [])[1] || "image/png";
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function inAppBrowser() {
  return /KAKAOTALK|Instagram|FBAN|FBAV|Line\/|NAVER\(/i.test(navigator.userAgent || "");
}

function saveFile(dataUrl) {
  const url = URL.createObjectURL(dataUrlToBlob(dataUrl));
  const link = document.createElement("a");
  link.href = url;
  link.download = "때부자_영업영수증.png";
  if (inAppBrowser()) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function openShot(url) {
  const modal = byId("shot-modal");
  byId("shot-img").src = url;
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  app.inert = true;
  byId("shot-close").focus({ preventScroll: true });
}

function closeShot() {
  const modal = byId("shot-modal");
  if (modal.hidden) return;
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
  byId("shot-img").removeAttribute("src");
  app.inert = false;
  if (!result.classList.contains("is-hidden")) {
    byId("save-shot").focus({ preventScroll: true });
  }
}

function downloadReceipt() {
  if (!report) return;
  let dataUrl = "";
  try {
    dataUrl = renderReceipt(report).toDataURL("image/png");
  } catch (error) {
    toast("영수증 사진을 만들지 못했어요");
    return;
  }
  try {
    saveFile(dataUrl);
  } catch (error) {
    /* 저장이 막혀도 아래 팝업에서 사진을 받을 수 있다 */
  }
  openShot(dataUrl);
}

function showTitle() {
  closeShot();
  session.pointerUp();
  session.stop();
  clearSpectacle();
  result.classList.add("is-hidden");
  result.inert = true;
  result.setAttribute("aria-hidden", "true");
  title.classList.remove("is-hidden");
  title.inert = false;
  title.removeAttribute("aria-hidden");
  title.setAttribute("aria-modal", "true");
  stage.inert = true;
  screen.classList.remove("is-open");
  shop.textContent = "준비중";
  shop.classList.remove("is-live", "is-closed");
  paintBests();
  paint();
}

function scrubPoint(event) {
  const rect = bed.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  if (x < -20 || y < -20 || x > rect.width + 20 || y > rect.height + 20) return null;
  return {
    x: Math.max(4, Math.min(rect.width - 4, x)),
    y: Math.max(4, Math.min(rect.height - 4, y))
  };
}

function onPointerDown(event) {
  if (!event.isPrimary || event.button !== 0) return;
  if (event.cancelable) event.preventDefault();
  const started = session.pointerDown(event.clientX, event.clientY, performance.now(), event.pointerId);
  applyEvents();
  if (!started) {
    paint();
    return;
  }
  try {
    bed.setPointerCapture(event.pointerId);
  } catch (error) {
    /* 포인터가 이미 사라진 경우 */
  }
  scrubX = event.clientX;
  scrubY = event.clientY;
  paint();
}

function onPointerMove(event) {
  if (!session.isScrubbing(event.pointerId)) return;
  if (event.cancelable) event.preventDefault();
  const point = scrubPoint(event);
  const moved = session.pointerMove(event.clientX, event.clientY, performance.now(), !!point);
  if (point) {
    moved.particles.forEach((particle) => {
      fx.spawn(particle.kind, point.x, point.y, particle.dx, particle.dy);
    });
  }
  scrubX = event.clientX;
  scrubY = event.clientY;
  applyEvents();
  paint();
}

function onPointerUp(event) {
  if (!session.isScrubbing(event.pointerId)) return;
  session.pointerUp();
  hideScrubber();
  paint();
}

function bind() {
  const armAudio = () => sound.unlock();
  document.addEventListener("pointerdown", armAudio, { capture: true, passive: true });
  document.addEventListener("touchend", armAudio, { capture: true, passive: true });

  muteButton.addEventListener("click", () => {
    sound.unlock();
    const off = sound.toggleMuted();
    muteButton.classList.toggle("is-off", off);
    muteButton.setAttribute("aria-pressed", off ? "true" : "false");
    muteButton.setAttribute("aria-label", off ? "소리 켜기" : "소리 끄기");
    muteButton.title = off ? "소리 켜기" : "소리 끄기";
  });

  title.addEventListener("click", (event) => {
    const button = event.target.closest("[data-mode]");
    if (!button) return;
    openShift(Number(button.dataset.mode));
  });

  byId("replay").addEventListener("click", replaySame);
  byId("to-title").addEventListener("click", showTitle);
  byId("save-shot").addEventListener("click", downloadReceipt);
  byId("copy-result").addEventListener("click", () => {
    copyResult();
  });
  byId("shot-close").addEventListener("click", closeShot);
  byId("shot-modal").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeShot();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !byId("shot-modal").hidden) {
      event.preventDefault();
      closeShot();
    }
  });

  byId("tray").addEventListener("click", (event) => {
    const button = event.target.closest("[data-tool]");
    if (!button) return;
    const tool = button.dataset.tool;
    if (tool === "water" && session.canRinse()) {
      session.pointerUp();
      session.rinse();
      applyEvents();
      paint();
      return;
    }
    if (!session.chooseTool(tool)) return;
    if (tool === "italy" || tool === "soft") hideBanner();
    applyEvents();
    paint();
  });

  bed.addEventListener("pointerdown", onPointerDown, { passive: false });
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  bed.addEventListener("lostpointercapture", onPointerUp);
  window.addEventListener("blur", () => {
    session.pointerUp();
    hideScrubber();
    paint();
  });

  bed.addEventListener("animationend", (event) => {
    if (event.animationName === "bed-shake") bed.classList.remove("is-shake");
  });

  screen.addEventListener("contextmenu", (event) => event.preventDefault());

  document.addEventListener("touchmove", (event) => {
    if (event.target.closest("#title .title-card, #result .receipt, #shot-modal")) return;
    event.preventDefault();
  }, { passive: false });

  const observer = new ResizeObserver((entries) => {
    const rect = entries[0].contentRect;
    fx.resize(rect.width, rect.height);
  });
  observer.observe(bed);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  session.tick(now);
  fx.tick(dt);
  applyEvents();
  paint();
  requestAnimationFrame(frame);
}

paintBests();
bind();
paint();
requestAnimationFrame(frame);

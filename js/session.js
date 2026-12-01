import { emit } from "./hooks.js";
import { commitBest, readBest } from "./storage.js";
import { makeGuest } from "./customers.js";

const DISTANCE_FOR_FULL = 2100;
const MIN_SPEED = 0.08;
const WRONG_FACTOR = 0.15;
const BASE_DRAIN = 2.5;
const WRONG_DRAIN = 16;
const FEVER_NEED = 3;
const FEVER_TIME = 10;
const RUSH_RATIO = 0.3;
const RUSH_TRANSITION = 0.5;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function payoutOf(guest, combo, feverPay) {
  const stacks = Math.min(Math.max(combo - 1, 0), 5);
  let pay = guest.pay * (1 + stacks * 0.12);
  pay *= guest.payMul || 1;
  pay += guest.tip || 0;
  if (feverPay) pay *= 2;
  return Math.round(pay / 100) * 100;
}

export function createSession() {
  const events = [];
  const session = {
    phase: "idle",
    mode: 60,
    duration: 60,
    startedAt: 0,
    lastTick: 0,
    remaining: 0,
    revenue: 0,
    served: 0,
    grams: 0,
    combo: 0,
    bestCombo: 0,
    angry: 0,
    feverLeft: 0,
    rushSent: false,
    tool: null,
    lastTowel: null,
    guest: null,
    queue: [],
    progress: 0,
    patience: 100,
    scrubbing: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    lastDir: null,
    step: 0,
    nudgeX: 0,
    nudgeY: 0,
    tilt: 0,
    hurtUntil: 0,
    lastBadAt: 0,
    lastGoodAt: 0,
    readySent: false,
    lastHint: 0,
    lastHintText: "",
    lastShake: -1e9,
    lastScrubEmit: -1e9
  };

  function push(type, detail) {
    events.push({ type, detail });
  }

  function hint(text) {
    const now = performance.now();
    if (text === session.lastHintText && now - session.lastHint < 1600) return;
    session.lastHint = now;
    session.lastHintText = text;
    push("hint", { text });
  }

  function busyFor(base) {
    const rush = session.remaining > 0 && session.remaining <= session.duration * RUSH_RATIO;
    return base * (rush ? RUSH_TRANSITION : 1);
  }

  function spawnNext() {
    const avoid = session.queue.length ? session.queue[session.queue.length - 1].id : null;
    session.guest = session.queue.shift();
    session.queue.push(makeGuest(avoid));
    session.progress = 0;
    session.patience = 100;
    session.readySent = false;
    session.hurtUntil = 0;
    session.lastBadAt = 0;
    session.lastGoodAt = 0;
    session.step = 0;
    session.tool = session.lastTowel || null;
    session.scrubbing = false;
    session.nudgeX = 0;
    session.nudgeY = 0;
    session.tilt = 0;
  }

  function finishEnd() {
    if (session.phase === "over" || session.phase === "idle") return;
    session.phase = "over";
    session.scrubbing = false;
    session.pointerId = null;
    session.remaining = 0;
    session.feverLeft = 0;
    session.nudgeX = 0;
    session.nudgeY = 0;
    session.tilt = 0;
    session.hurtUntil = 0;
    session.lastGoodAt = 0;
    session.lastBadAt = 0;
    const previousBest = readBest(session.mode);
    const isRecord = commitBest(session.mode, session.revenue);
    const summary = {
      modeSeconds: session.mode,
      revenue: session.revenue,
      served: session.served,
      angry: session.angry,
      grams: session.grams,
      combo: session.bestCombo,
      previousBest,
      isRecord
    };
    emit("shiftEnd", summary);
    push("over", summary);
  }

  function finishBusy(now) {
    if (session.remaining <= 0) {
      finishEnd();
      return;
    }
    spawnNext();
    session.phase = "play";
    session.lastTick = now;
  }

  function beginLeave() {
    if (session.phase !== "play") return;
    session.phase = "leave";
    session.scrubbing = false;
    session.pointerId = null;
    session.combo = 0;
    session.feverLeft = 0;
    session.angry += 1;
    session.busyLeft = busyFor(0.72);
    emit("angry", { guestId: session.guest && session.guest.id });
    emit("combo", { combo: 0, fever: false });
    push("angry");
  }

  return {
    hint,
    canRinse() {
      return session.phase === "play" && session.progress >= 100 && !!session.guest;
    },
    isScrubbing(pointerId) {
      return session.scrubbing && session.pointerId === pointerId;
    },
    start(seconds) {
      const now = performance.now();
      session.phase = "play";
      session.mode = seconds;
      session.duration = seconds;
      session.startedAt = now;
      session.lastTick = now;
      session.remaining = seconds;
      session.revenue = 0;
      session.served = 0;
      session.grams = 0;
      session.combo = 0;
      session.bestCombo = 0;
      session.angry = 0;
      session.feverLeft = 0;
      session.rushSent = false;
      session.tool = null;
      session.lastTowel = null;
      session.progress = 0;
      session.patience = 100;
      session.scrubbing = false;
      session.pointerId = null;
      session.readySent = false;
      session.hurtUntil = 0;
      session.lastBadAt = 0;
      session.lastGoodAt = 0;
      session.step = 0;
      session.nudgeX = 0;
      session.nudgeY = 0;
      session.tilt = 0;
      session.lastShake = -1e9;
      session.lastScrubEmit = -1e9;
      session.guest = makeGuest(null);
      const second = makeGuest(session.guest.id);
      const third = makeGuest(second.id);
      const fourth = makeGuest(third.id);
      session.queue = [second, third, fourth];
    },
    stop() {
      session.phase = "idle";
      session.scrubbing = false;
      session.pointerId = null;
      session.guest = null;
      session.queue = [];
      session.tool = null;
      session.lastTowel = null;
      session.revenue = 0;
      session.served = 0;
      session.grams = 0;
      session.combo = 0;
      session.bestCombo = 0;
      session.angry = 0;
      session.feverLeft = 0;
      session.rushSent = false;
      session.progress = 0;
      session.patience = 100;
      session.remaining = 0;
      session.nudgeX = 0;
      session.nudgeY = 0;
      session.tilt = 0;
      session.readySent = false;
      session.lastShake = -1e9;
      session.lastScrubEmit = -1e9;
    },
    chooseTool(tool) {
      if (session.phase !== "play") return false;
      session.tool = tool;
      session.scrubbing = false;
      if (tool === "italy" || tool === "soft") session.lastTowel = tool;
      if (tool === "water" && session.progress < 100) {
        hint("때를 다 밀면 헹굴 수 있어요");
      }
      return true;
    },
    rinse() {
      if (session.phase !== "play" || session.progress < 100 || !session.guest) return false;
      const guest = session.guest;
      const during = session.feverLeft > 0;
      session.phase = "rinse";
      session.tool = "water";
      session.scrubbing = false;
      session.combo += 1;
      if (session.combo > session.bestCombo) session.bestCombo = session.combo;
      const trigger = session.combo % FEVER_NEED === 0;
      const feverPay = during || trigger;
      if (trigger) session.feverLeft = FEVER_TIME;
      const pay = payoutOf(guest, session.combo, feverPay);
      session.revenue += pay;
      session.served += 1;
      session.grams += guest.grams;
      session.busyLeft = busyFor(0.92);
      session.hurtUntil = 0;
      const detail = {
        pay,
        grams: guest.grams,
        combo: session.combo,
        guestId: guest.id,
        fever: trigger,
        feverPay
      };
      emit("rinse", detail);
      emit("combo", { combo: session.combo, fever: trigger });
      push("paid", detail);
      return true;
    },
    pointerDown(x, y, now, pointerId) {
      if (session.phase !== "play" || !session.guest) return false;
      if (!session.tool) {
        hint("타월을 먼저 골라 주세요");
        return false;
      }
      if (session.tool === "water") {
        hint(session.progress >= 100 ? "아래 물 바가지를 눌러 헹궈 주세요" : "다 민 다음에 헹궈 주세요");
        return false;
      }
      session.scrubbing = true;
      session.pointerId = pointerId;
      session.lastX = x;
      session.lastY = y;
      session.lastTime = now;
      session.lastDir = null;
      return true;
    },
    pointerMove(x, y, now, over) {
      const particles = [];
      if (!session.scrubbing || session.phase !== "play" || !session.guest) return { particles };
      const dx = x - session.lastX;
      const dy = y - session.lastY;
      const dist = Math.hypot(dx, dy);
      const dtMs = Math.max(8, now - session.lastTime);
      session.lastX = x;
      session.lastY = y;
      session.lastTime = now;
      if (!over || dist < 1.2) return { particles };

      session.nudgeX = clamp(dx * 0.28, -8, 8);
      session.nudgeY = clamp(dy * 0.2, -6, 6);
      session.tilt = clamp(dx * 0.16, -8, 8);

      if (session.progress >= 100) {
        session.lastGoodAt = now;
        return { particles };
      }

      const speed = dist / dtMs;
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = session.lastDir ? session.lastDir.x * nx + session.lastDir.y * ny : 1;
      session.lastDir = { x: nx, y: ny };
      const fever = session.feverLeft > 0;
      const wrong = !fever && session.tool !== session.guest.tool;
      if (wrong) {
        session.lastBadAt = now;
        session.hurtUntil = now + 700;
        session.lastGoodAt = 0;
        if (now - session.lastShake > 380) {
          session.lastShake = now;
          emit("wrong", { guestId: session.guest.id });
          push("shake");
        }
      }

      if (speed < MIN_SPEED) return { particles };

      const speedFactor = clamp((speed - MIN_SPEED) / 0.85, 0, 1);
      const reverse = dot < -0.2 ? 0.3 : 0;
      const mult = (0.72 + 0.5 * speedFactor) * (1 + reverse);
      const toolFactor = wrong ? WRONG_FACTOR : 1;
      if (!wrong) {
        session.lastGoodAt = now;
        session.hurtUntil = 0;
      }
      const feverFactor = fever ? 2 : 1;
      const dirtFactor = session.guest.dirt || 1;
      const gain = dist * mult * toolFactor * feverFactor / dirtFactor;
      session.progress = Math.min(100, session.progress + (gain / DISTANCE_FOR_FULL) * 100);
      if (session.progress >= 100 && !session.readySent) {
        session.readySent = true;
        session.progress = 100;
        push("ready");
      }
      const gap = 128 - speedFactor * 44;
      if (!wrong && now - session.lastScrubEmit > gap) {
        session.lastScrubEmit = now;
        emit("scrub", { progress: session.progress, speed });
      }

      session.step += dist;
      const every = wrong ? 46 : 30;
      while (session.step >= every) {
        session.step -= every;
        particles.push({ kind: "noodle", x, y, dx, dy });
        if (Math.random() < (wrong ? 0.2 : 0.42)) {
          particles.push({ kind: "drop", x, y, dx, dy });
        }
        if (fever && Math.random() < 0.45) {
          particles.push({ kind: "bubble", x, y, dx, dy });
        }
      }
      return { particles };
    },
    pointerUp() {
      session.scrubbing = false;
      session.pointerId = null;
    },
    tick(now) {
      if (session.phase === "idle" || session.phase === "over") return;
      const rawDt = Math.max(0, (now - session.lastTick) / 1000);
      const dt = Math.min(1, rawDt);
      session.lastTick = now;
      session.remaining = Math.max(0, session.duration - (now - session.startedAt) / 1000);
      if (session.remaining <= 0) {
        finishEnd();
        return;
      }
      if (session.feverLeft > 0) {
        session.feverLeft = Math.max(0, session.feverLeft - rawDt);
      }
      if (!session.rushSent && session.remaining <= session.duration * RUSH_RATIO) {
        session.rushSent = true;
        push("rush");
      }
      const keep = Math.exp(-8 * Math.min(dt, 0.05));
      session.nudgeX *= keep;
      session.nudgeY *= keep;
      session.tilt *= keep;

      if (session.phase === "play") {
        const rate = (session.guest && session.guest.patienceRate) || 1;
        let drain = BASE_DRAIN * rate * dt;
        if (session.feverLeft <= 0 && now - session.lastBadAt < 180) drain += WRONG_DRAIN * dt;
        session.patience = Math.max(0, session.patience - drain);
        if (session.patience <= 0) beginLeave();
        return;
      }

      if (session.phase === "rinse" || session.phase === "leave") {
        session.busyLeft -= dt;
        if (session.busyLeft <= 0) finishBusy(now);
      }
    },
    flush() {
      const batch = events.splice(0, events.length);
      return batch;
    },
    view() {
      const now = performance.now();
      let mood = "calm";
      if (session.phase === "rinse") mood = "sparkle";
      else if (session.phase === "leave" || now < session.hurtUntil) mood = "hurt";
      else if (now - session.lastGoodAt < 420) mood = "happy";

      let bubble = "";
      if (session.guest) {
        if (session.phase === "rinse") bubble = "아~ 뽀송해!";
        else if (session.phase === "leave") bubble = "더는 못 참아!";
        else if (now < session.hurtUntil) bubble = "앗 따가워! 타월 바꿔줘!";
        else bubble = session.guest.line;
      }

      let icon = "italy";
      if (session.phase === "rinse") icon = "sparkle";
      else if (session.guest) icon = session.guest.tool;

      const fever = session.feverLeft > 0;
      return {
        phase: session.phase,
        mode: session.mode,
        tool: session.tool,
        remaining: session.remaining,
        revenue: session.revenue,
        served: session.served,
        grams: session.grams,
        combo: session.combo,
        fever,
        feverRatio: fever ? session.feverLeft / FEVER_TIME : 0,
        rush: session.phase !== "idle" && session.phase !== "over" && session.remaining > 0 && session.remaining <= session.duration * RUSH_RATIO,
        progress: session.progress,
        patience: session.patience,
        mood,
        bubble,
        icon,
        nudgeX: session.nudgeX,
        nudgeY: session.nudgeY,
        tilt: session.tilt,
        rubbing: session.scrubbing,
        ready: session.phase === "play" && session.progress >= 100,
        guest: session.guest
          ? {
            uid: session.guest.uid,
            id: session.guest.id,
            name: session.guest.name,
            tool: session.guest.tool,
            skinType: session.guest.skinType,
            line: session.guest.line
          }
          : null,
        queue: session.queue.map((guest) => ({
          uid: guest.uid,
          id: guest.id,
          name: guest.name
        }))
      };
    }
  };
}

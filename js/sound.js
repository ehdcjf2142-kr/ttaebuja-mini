/* 효과음은 파일 없이 Web Audio 오실레이터와 노이즈만 사용한다. */

const MASTER = 0.82;

export function createSound() {
  let ctx = null;
  let master = null;
  let noise = null;
  let muted = false;
  let warmed = false;
  let lastScrub = 0;
  let lastWrong = 0;
  let lastTickSecond = null;
  const active = new Set();

  function watch(node) {
    active.add(node);
    node.addEventListener("ended", () => {
      active.delete(node);
    });
  }

  function cut() {
    const nodes = Array.from(active);
    active.clear();
    nodes.forEach((node) => {
      try {
        node.stop();
      } catch (error) {
        /* 이미 끝난 소리 */
      }
    });
    lastTickSecond = null;
  }

  function ensure() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch (error) {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 8;
    comp.ratio.value = 2.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;
    master.connect(comp);
    comp.connect(ctx.destination);
    const length = ctx.sampleRate;
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function canPlay() {
    return !!(ctx && master && ctx.state === "running" && !muted);
  }

  function env(t, peak, attack, dur) {
    const gain = ctx.createGain();
    const start = Math.max(0.0001, peak);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(start, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
    gain.connect(master);
    return gain;
  }

  function tone(type, freq, t, dur, peak) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t);
    osc.connect(env(t, peak, Math.min(0.012, dur * 0.35), dur));
    osc.start(t);
    osc.stop(t + dur + 0.03);
    watch(osc);
    return osc;
  }

  function noiseBurst(t, dur, peak, fromHz, toHz, filterType, q) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, fromHz), t);
    if (toHz !== fromHz) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, toHz), t + dur);
    }
    src.connect(filter);
    filter.connect(env(t, peak, Math.min(0.02, dur * 0.28), dur));
    const offset = Math.random() * 0.55;
    src.start(t, offset, dur + 0.04);
    src.stop(t + dur + 0.05);
    watch(src);
  }

  function bell(t, freq, dur, peak) {
    tone("sine", freq, t, dur, peak);
    tone("sine", freq * 2.02, t, dur * 0.62, peak * 0.22);
  }

  function blip(t, freq, dur, peak) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc.connect(env(t, peak, 0.008, dur));
    osc.start(t);
    osc.stop(t + dur + 0.03);
    watch(osc);
    tone("sine", freq * 2, t, dur * 0.7, peak * 0.2);
  }

  function pop(t, freq) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.42), t + 0.07);
    osc.connect(env(t, 0.11, 0.006, 0.07));
    osc.start(t);
    osc.stop(t + 0.09);
    watch(osc);
  }

  function playTick(second) {
    if (!canPlay()) return;
    const t = ctx.currentTime;
    const urgent = second <= 3;
    noiseBurst(t, 0.028, urgent ? 0.09 : 0.055, 2200, 1400, "highpass", 0.7);
    blip(t, urgent ? 1480 : 932, urgent ? 0.07 : 0.045, urgent ? 0.07 : 0.05);
  }

  return {
    unlock() {
      const audio = ensure();
      if (!audio) return;
      if (audio.state !== "running") {
        const pending = audio.resume();
        if (pending && typeof pending.catch === "function") pending.catch(() => {});
      }
      if (warmed) return;
      warmed = true;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      gain.gain.value = 0.001;
      osc.frequency.value = 440;
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(audio.currentTime + 0.02);
      watch(osc);
    },
    cut,
    toggleMuted() {
      muted = !muted;
      if (ctx && master) master.gain.setValueAtTime(muted ? 0 : MASTER, ctx.currentTime);
      return muted;
    },
    scrub(speed) {
      if (!canPlay()) return;
      const now = performance.now();
      if (now - lastScrub < 78) return;
      lastScrub = now;
      const s = Math.max(0, Math.min(1.3, Number(speed) || 0.35));
      const t = ctx.currentTime;
      const bright = 880 + s * 720;
      noiseBurst(t, 0.04, 0.075 + Math.min(s, 1) * 0.045, bright, bright * 0.78, "bandpass", 0.9);
      tone("triangle", 150 + s * 40, t, 0.028, 0.022);
    },
    wrong() {
      if (!canPlay()) return;
      const now = performance.now();
      if (now - lastWrong < 280) return;
      lastWrong = now;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(720, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.11);
      osc.frequency.exponentialRampToValueAtTime(390, t + 0.17);
      osc.frequency.exponentialRampToValueAtTime(180, t + 0.3);
      osc.connect(env(t, 0.15, 0.012, 0.32));
      osc.start(t);
      osc.stop(t + 0.34);
      watch(osc);
      const body = ctx.createOscillator();
      body.type = "triangle";
      body.frequency.setValueAtTime(360, t);
      body.frequency.exponentialRampToValueAtTime(140, t + 0.28);
      body.connect(env(t, 0.04, 0.01, 0.28));
      body.start(t);
      body.stop(t + 0.3);
      watch(body);
    },
    rinse() {
      if (!canPlay()) return;
      const t = ctx.currentTime;
      noiseBurst(t, 0.4, 0.15, 2300, 460, "lowpass", 0.55);
      noiseBurst(t + 0.02, 0.32, 0.07, 980, 520, "bandpass", 0.45);
      pop(t + 0.05, 1040);
      pop(t + 0.13, 1380);
      pop(t + 0.21, 820);
      bell(t + 0.16, 880, 0.36, 0.1);
      bell(t + 0.21, 1318, 0.32, 0.065);
      bell(t + 0.3, 1175, 0.42, 0.09);
      bell(t + 0.34, 1760, 0.38, 0.05);
    },
    fever() {
      if (!canPlay()) return;
      const t = ctx.currentTime + 0.18;
      [523, 659, 784, 1047, 1319].forEach((freq, index) => {
        blip(t + index * 0.072, freq, index === 4 ? 0.32 : 0.16, 0.07);
      });
      noiseBurst(t + 0.26, 0.11, 0.045, 3200, 1700, "highpass", 0.4);
    },
    sync(phase, remaining) {
      const live = phase === "play" || phase === "rinse" || phase === "leave";
      if (!live || !(remaining > 0)) {
        lastTickSecond = null;
        return;
      }
      const second = Math.ceil(remaining - 1e-6);
      if (second > 10 || second < 1) {
        lastTickSecond = null;
        return;
      }
      if (second === lastTickSecond) return;
      lastTickSecond = second;
      playTick(second);
    }
  };
}

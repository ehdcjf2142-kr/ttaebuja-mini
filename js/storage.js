import { formatWon } from "./format.js";

const BEST_KEYS = {
  60: "ttaebuja.best.60",
  180: "ttaebuja.best.180"
};

export function readBest(seconds) {
  try {
    const raw = localStorage.getItem(BEST_KEYS[seconds]);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch (error) {
    return null;
  }
}

export function commitBest(seconds, revenue) {
  if (!(revenue > 0)) return false;
  const prev = readBest(seconds);
  if (prev !== null && revenue <= prev) return false;
  try {
    localStorage.setItem(BEST_KEYS[seconds], String(Math.round(revenue)));
    return true;
  } catch (error) {
    return false;
  }
}

export function labelBest(value) {
  if (value === null || !(value > 0)) return "아직 기록 없음";
  return "최고 기록 " + formatWon(value);
}

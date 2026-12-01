export function formatWon(amount) {
  return "₩" + Math.max(0, Math.round(amount)).toLocaleString("ko-KR");
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

export function formatGrams(amount) {
  const value = Math.max(0, Math.round(amount));
  if (value >= 1000) {
    const rounded = Math.round(value / 100) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return text + "kg";
  }
  return value.toLocaleString("ko-KR") + "g";
}

export function formatGuests(count) {
  return Math.max(0, Math.round(count)).toLocaleString("ko-KR") + "명";
}

/* Phase 3·4가 구독하는 자리.
   scrub / wrong / rinse / angry / combo → 효과음, 피버
   shiftEnd(summary) → 영수증, 이미지 저장
   summary: { modeSeconds, revenue, served, angry, grams, combo, previousBest, isRecord }
   combo는 이번 영업의 최대 연속 콤보, angry는 화내며 나간 손님 수
*/

export const hooks = {
  scrub() {},
  wrong() {},
  rinse() {},
  angry() {},
  combo() {},
  shiftEnd() {}
};

export function emit(name, detail) {
  const fn = hooks[name];
  if (typeof fn === "function") fn(detail);
}

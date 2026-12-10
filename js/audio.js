/* 공용 소리 — 다섯 화면(나무·연못·쇠·흙·불)이 소리 엔진(AudioContext) 하나를 함께 씀.
   화면마다 출구(out)가 따로 있어서, 그 화면에 있고 탭이 보일 때만 들림.
   화면을 나가거나 탭을 바꾸면 그 화면의 출구가 0.25초 만에 줄어들어, 길게 울리던 소리도 다른 화면까지 따라가지 않음.
   이 파일이 없거나 깨져도 각 화면은 소리만 안 나고 그대로 돌아감 (window.hangulAudio 가 없으면 소리를 건너뜀). */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null;
  const outs = new Map(); // 화면 이름 → GainNode

  const heard = (view) => document.body.dataset.view === view && !document.hidden;

  // 소리 엔진 (브라우저는 손이 닿기 전엔 소리를 막으므로, 누를 때 불러 깨움)
  function ctx() {
    if (!AC) return null;
    if (!ac) {
      try { ac = new AC(); } catch (_) { return null; }
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }

  // 화면 하나의 소리 출구
  function out(view) {
    const c = ctx();
    if (!c) return null;
    let g = outs.get(view);
    if (!g) {
      g = c.createGain();
      g.gain.value = heard(view) ? 1 : 0;
      g.connect(c.destination);
      outs.set(view, g);
    }
    return g;
  }

  function update() {
    if (!ac) return;
    const t = ac.currentTime;
    outs.forEach((g, view) => {
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(heard(view) ? 1 : 0, t + 0.25);
    });
  }
  new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  document.addEventListener('visibilitychange', update);

  window.hangulAudio = { ctx, out };
})();

/* 공용 소리 — 다섯 화면(나무·연못·쇠·흙·불)이 소리 엔진(AudioContext) 하나를 함께 씀.
   화면마다 출구(out)가 따로 있어서, 그 화면에 있고 탭이 보일 때만 들림.
   화면을 나가거나 탭을 바꾸면 그 화면의 출구가 0.25초 만에 줄어들어, 길게 울리던 소리도 다른 화면까지 따라가지 않음.
   이 파일이 없거나 깨져도 각 화면은 소리만 안 나고 그대로 돌아감 (window.hangulAudio 가 없으면 소리를 건너뜀). */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null;
  const outs = new Map(); // 화면 이름 → GainNode

  const heard = (view) => document.body.dataset.view === view && !document.hidden;
  // 화면마다 전체 소리 크기 (사이트가 잔잔하게: 나무·흙·불은 절반쯤으로 줄임)
  const LEVEL = { tree: 0.45, earth: 0.45, fire: 0.4 };
  const level = (view) => (heard(view) ? (LEVEL[view] ?? 1) : 0);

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
      g.gain.value = level(view);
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
      g.gain.linearRampToValueAtTime(level(view), t + 0.25);
    });
  }
  new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });

  // 소리 엔진을 처음 만들 때 기기에 따라 0.2초쯤 멈칫함 → 원판을 돌리거나 화면이 날아드는 중에 걸리지 않게,
  // 페이지를 여는 순간(아직 아무것도 움직이지 않을 때) 미리 만들어 둠. 브라우저 규칙상 멈춘 채로 있다가 첫 누름에서 ctx() 가 깨움
  if (AC) { try { ac = new AC(); } catch (_) { ac = null; } }
  document.addEventListener('visibilitychange', update);

  window.hangulAudio = { ctx, out };
})();

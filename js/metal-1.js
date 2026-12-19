/* 01 자음 — ㅅ 쇠 (金 · 단단함 · 날카로움). index.html 원판의 ㅅ 칸에서 열림 (js/penta.js).
   해례본: "이는 단단하고 끊으니 金" — 무거운 쇠 글자를 들고, 떨어뜨리고, 바닥에 긁는다.
   · 들기: 잡은 자리에 매달려 마우스를 한 박자 늦게 따라옴. 휘두르면 관성으로 흔들림. 모양은 절대 안 변함(단단함)
   · 놓기: 기울기 그대로 떨어져 쿵 — 튀지 않고 박힘. 먼저 닿은 끝에서 불똥이 터지고 화면이 살짝 눌렸다 돌아옴
   · 끌기: 바닥에 닿은 채 끌면 다리 끝이 긁히며 불똥 꼬리 + 바닥에 달아오른 자국 (빨리 끌수록 많이)
   세 원리:
   · 가획: 높이 들어(가장 낮은 끝이 바닥에서 화면 높이 30% 위) 손으로 바닥에 내려찍으면 획이 돋음 ㅅ → ㅈ → ㅊ.
     잡은 채 내려찍기 · 아래로 휘두르며 놓기 · 공중에서 Space. 그냥 놓아 떨어뜨리면 안 돋음.
     들고 있는 동안 그 높이에 옅은 점선, 넘으면 진해짐. 획이 늘수록 무거워짐(늦게 딸려 옴, 낮고 큰 소리, 불똥 많이)
   · 병서: 같은 글자끼리 옆으로 세게 부딪히면 맞붙어 ㅅ+ㅅ → ㅆ, ㅈ+ㅈ → ㅉ (가장 무거움).
     다른 글자끼리는 쨍 하고 튕겨 나감.
   · 처음엔 ㅅ 둘. 글자가 바뀔 때마다(가획 · 병서 · 이체) 잠시 뒤 빈자리에 새 ㅅ 이 떨어짐.
     글자는 사라지지 않고 쌓여 감 (12개가 되면 더는 안 떨어짐).
     새 ㅅ 은 크기가 랜덤(0.6~1.45배, 있는 글자들과 되도록 다른 크기). 클수록 무거움(넓이만큼):
     늦게 딸려 오고, 쿵이 낮고 크고, 불똥이 많음. 병서로 붙으면 두 크기의 넓이 평균
   · 이체: ㅅ 을 바닥에 오래·빨리 긁으면 달아오름(아래부터 바래 오르고 열기가 피어오름) → 다 달면 물러져 ㅿ.
     ㅿ 은 여린 소리(반시옷): 쿵이 둔하고 불똥이 적음. 다른 글자는 달아올라도 모양이 안 바뀜
   · 소리: 닿을 때 쇳소리(쨍) + 둔탁한 쿵, 긁을 때 쇠 긁는 소리
   끝: 쇠 글자를 쌓아 탑 꼭대기가 화면 위 끝에 닿으면 — 맞닿은 곳마다 아래부터 불똥이 튀며 탑이 달아올라 한 덩어리 쇠로 굳음 (틈은 메우지 않음) (이제 통째로 움직임).
     탑이 높아질수록 화면 위 끝의 가는 선이 진해짐.
   키보드: Space 로 들어 던지기 → 공중에서 한 번 더 Space 면 내려찍기, ← → 를 누르고 있으면 바닥에서 밀기 (마지막으로 잡은 글자), ↑ ↓ 로 다른 글자 고르기.
   글자 모양(닿는 점, 무게중심, 관성)은 페이지 글꼴의 글자를 픽셀로 재서 만듦 (ㅿ 은 Noto Sans KR).
   흐림 없이 선과 밝기만. 불똥도 무채색 (글자색 → 회색으로 식음). */
(() => {
  const canvas = document.getElementById('metal');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live');
  const tr = (ko, en) => (document.documentElement.lang === 'en' ? en : ko); // 말에 맞춰 (js/lang.js)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 지금 쇠 화면인가 (원판에서 ㅅ 을 골라 들어왔을 때, 또는 주소 #metal)
  const metalOn = () => document.body.dataset.view === 'metal';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = Math.random;

  /* ---------- 캔버스 · 색 ---------- */
  let W = 0, H = 0, dpr = 1, uu = 1, floorY = 0, G = 0, SIZE = 200;
  let ink = [14, 14, 14], paper = [255, 255, 255];
  const rgb = (s) => (s.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  // 색은 밝게/어둡게가 바뀌는 동안(바탕 전환 0.6초 + 여유)만 매 프레임 다시 읽음. 평소엔 읽어 둔 값 그대로
  // (getComputedStyle 를 매 프레임 부르면 스타일 계산을 자꾸 시켜 무거움)
  let colorsRead = false, colorsUntil = 0;
  // 밝게/어둡게가 바뀔 때, 화면(장면)이 바뀔 때, 처음 열린 뒤 잠깐은 다시 읽음 (색이 전환 중일 때 읽은 옅은 값에 멈추지 않게)
  const recolor = () => { colorsUntil = performance.now() + 1200; };
  new MutationObserver(recolor).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(recolor).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  colorsUntil = performance.now() + 3000;
  window.addEventListener('load', recolor);
  function readColors() {
    if (colorsRead && performance.now() > colorsUntil) return;
    colorsRead = true;
    const cs = getComputedStyle(document.body);
    ink = rgb(cs.color);
    paper = rgb(cs.backgroundColor);
  }

  /* ---------- 글자 모양: 글꼴을 픽셀로 재서 껍질(닿는 점) · 무게중심 · 관성 ---------- */
  const FONT = 400;
  let fam = 'sans-serif';
  const CHARS = ['ㅅ', 'ㅈ', 'ㅊ', 'ㅆ', 'ㅉ', 'ㅿ'];
  const NEXT = { 'ㅅ': 'ㅈ', 'ㅈ': 'ㅊ' };     // 가획
  const DOUBLE = { 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };   // 병서
  const MASS = { 'ㅅ': 1, 'ㅈ': 1.4, 'ㅊ': 1.8, 'ㅆ': 2, 'ㅉ': 2.8, 'ㅿ': 0.9 }; // 획이 늘수록 무거움
  const SOFT = { 'ㅿ': true };                // 여린 소리
  const FLAT = { 'ㅆ': true, 'ㅉ': true };    // 가운데 발을 살짝 끌어올려 세 발 끝을 한 줄로 (makeShape 의 warp)
  // 글자마다 { hull:[{x,y}] (글꼴 px, 무게중심 기준), parts (글자끼리 부딪힐 때 쓰는 세로 조각 껍질들),
  //   prof (세로줄마다 맨 위 · 맨 아래 잉크), edge (획 가장자리 점 + 바깥 방향), ox, oy, inkH, top, bottom,
  //   I (단위 질량 관성), mask · mx · my (ㅆ · ㅉ 만: 휜 모양 그림) }
  const shapes = {};
  // missing: 아직 안 만든 글자만 (미리 만들어 둔 것은 건너뜀)
  function buildShapes(missing) {
    fam = getComputedStyle(document.body).fontFamily;
    for (const c of CHARS) { if (missing && shapes[c]) continue; const s = makeShape(c); if (s) shapes[c] = s; }
    for (const b of bodies) if (shapes[b.ch]) b.shape = shapes[b.ch];
  }
  // 글자 모양 계산은 여섯 글자에 0.1초 넘게 걸려, 쇠 화면에 처음 들어가는 순간 한 번 멈칫했음 →
  // 원판이 가만히 있어 브라우저가 한가할 때 한 글자씩 미리 만들어 둠 (소개 중에는 기다림)
  let pressing = 0, pressedAt = 0;
  document.addEventListener('pointerdown', () => { pressing++; pressedAt = performance.now(); }, true);
  const unpress = () => { pressing = 0; pressedAt = performance.now(); };
  document.addEventListener('pointerup', unpress, true);
  document.addEventListener('pointercancel', unpress, true);
  function prebuild(dl) {
    const c = CHARS.find((ch) => !shapes[ch]);
    if (!c) return;
    const calm = !document.getElementById('intro') && !pressing && performance.now() - pressedAt > 1500 &&
      document.body.dataset.view === 'penta' && dl.timeRemaining() > 6;
    if (calm) {
      fam = getComputedStyle(document.body).fontFamily;
      const s = makeShape(c);
      if (!s) return;
      shapes[c] = s;
    }
    setTimeout(() => requestIdleCallback(prebuild, { timeout: 60000 }), calm ? 120 : 400);
  }
  function makeShape(chr) {
    const S = Math.round(FONT * 1.5);
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    const ox = FONT * 0.25, base = FONT * 1.15;
    g.font = `600 ${FONT}px ${fam}`;
    g.textBaseline = 'alphabetic';
    g.fillStyle = '#000';
    g.fillText(chr, ox, base);
    const d = g.getImageData(0, 0, S, S).data;
    // ㅆ · ㅉ: 글꼴에서 가운데 발(두 글자가 맞붙은 곳)이 바깥 두 발보다 조금 아래로 튀어나와 바닥에 평평하게 안 앉음 →
    // 자르지 않고, 가운데 아래쪽만 부드럽게 살짝 끌어올려 (모양은 그대로) 세 발 끝을 한 줄로 맞춤
    let mask = null;
    if (FLAT[chr]) {
      const lowAt = (x) => { for (let y = S - 1; y >= 0; y--) if (d[(y * S + x) * 4 + 3] > 127) return y; return -1; };
      let x0 = S, x1 = -1, top = S;
      const lows = [];
      for (let x = 0; x < S; x++) { lows.push(lowAt(x)); if (lows[x] >= 0) { x0 = Math.min(x0, x); x1 = x; } }
      for (let y = 0; y < S && top === S; y++) for (let x = x0; x <= x1; x++) if (d[(y * S + x) * 4 + 3] > 127) { top = y; break; }
      const span = (x1 - x0) * 0.25;
      let footL = -1, footR = -1;
      for (let x = x0; x <= x0 + span; x++) footL = Math.max(footL, lows[x]);
      for (let x = Math.round(x1 - span); x <= x1; x++) footR = Math.max(footR, lows[x]);
      const cut = Math.min(footL, footR) + 1;          // 세 발이 맞춰 설 줄
      // 칸마다 끌어올릴 양: 가장 튀어나온 곳(xm, D)을 꼭대기로 하는 넓은 종 하나 (꺾임 없게 매끄럽게)
      let xm = -1, D = 0;
      for (let x = x0; x <= x1; x++) if (lows[x] + 1 - cut > D) { D = lows[x] + 1 - cut; xm = x; }
      const lift = new Float32Array(S);
      if (D > 0) {
        let wd = (x1 - x0) * 0.22;
        // 종이 튀어나온 곳을 다 덮을 만큼 넓게
        for (let x = x0; x <= x1; x++) {
          const e = lows[x] + 1 - cut;
          if (e <= 0) continue;
          while (wd < (x1 - x0) * 0.5 && D * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(x - xm) / wd))) < e) wd *= 1.1;
        }
        for (let x = 0; x < S; x++) {
          const t = Math.abs(x - xm) / wd;
          if (t < 1) lift[x] = D * (0.5 + 0.5 * Math.cos(Math.PI * t));
        }
      }
      const band = (cut - top) * 0.5;                 // 아래 절반 안에서만 서서히 눌림
      const yb = cut - band;
      const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u)); // 시작과 끝 모두 부드럽게
      // f 배 해상도의 픽셀(dd)을 같은 꼴로 휘게
      const warp = (dd, SS, f) => {
        const col = new Float32Array(SS);
        for (let X = 0; X < SS; X++) {
          const xf = Math.min(S - 1, (X + 0.5) / f - 0.5), xi = Math.max(0, Math.floor(xf)), xt = Math.max(0, xf - xi);
          const L = (lift[xi] + ((lift[Math.min(S - 1, xi + 1)] - lift[xi]) * xt)) * f;
          if (L <= 0) continue;
          for (let Y = 0; Y < SS; Y++) col[Y] = dd[(Y * SS + X) * 4 + 3];
          const Yb = yb * f, B = band * f;
          for (let Y = Math.floor(Yb); Y < SS; Y++) {
            let y = Y;
            for (let it = 0; it < 12; it++) y = Y + L * ease((y - Yb) / B);
            const y0 = Math.floor(y), t = y - y0;
            const a0 = y0 < SS ? col[y0] : 0, a1 = y0 + 1 < SS ? col[y0 + 1] : 0;
            dd[(Y * SS + X) * 4 + 3] = a0 + (a1 - a0) * t;
          }
        }
      };
      warp(d, S, 1);
      // 그릴 때 쓸 고해상도 본 (2배)
      const f = 2, SS = S * f;
      mask = document.createElement('canvas');
      mask.width = mask.height = SS;
      const mg = mask.getContext('2d', { willReadFrequently: true });
      mg.font = `600 ${FONT * f}px ${fam}`;
      mg.textBaseline = 'alphabetic';
      mg.fillStyle = '#000';
      mg.fillText(chr, ox * f, base * f);
      const im = mg.getImageData(0, 0, SS, SS);
      warp(im.data, SS, f);
      mg.putImageData(im, 0, 0);
    }
    let n = 0, sx = 0, sy = 0, minY = S, maxY = 0;
    const pts = [];
    for (let y = 0; y < S; y++) {
      let l = -1, r = -1;
      for (let x = 0; x < S; x++) {
        if (d[(y * S + x) * 4 + 3] > 127) { n++; sx += x; sy += y; if (l < 0) l = x; r = x; }
      }
      if (l >= 0) {
        pts.push({ x: l, y }, { x: r + 1, y }, { x: l, y: y + 1 }, { x: r + 1, y: y + 1 });
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
    }
    if (!n) return null;
    const cx = sx / n, cy = sy / n;
    let I = 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = 0; x < S; x++) {
        if (d[(y * S + x) * 4 + 3] > 127) I += (x - cx) * (x - cx) + (y - cy) * (y - cy);
      }
    }
    // 획의 가장자리 점 + 바깥 방향 (이체 때 불똥이 획 둘레에서 튐)
    const on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 127;
    const edge = [];
    const step = Math.max(2, Math.round(FONT * 0.012));
    for (let y = minY; y <= maxY; y += step) {
      for (let x = 0; x < S; x += step) {
        if (!on(x, y)) continue;
        let nx = 0, ny = 0;
        for (let oy = -1; oy <= 1; oy++) for (let ox2 = -1; ox2 <= 1; ox2++) if (!on(x + ox2 * step, y + oy * step)) { nx += ox2; ny += oy; }
        if (nx || ny) { const L = Math.hypot(nx, ny); edge.push({ x: x - cx, y: y - cy, nx: nx / L, ny: ny / L }); }
      }
    }
    // 볼록 껍질 → 너무 가까운 점은 덜어 냄 → 무게중심 기준 좌표로
    const hullOf = (P) => {
      const h = [], minD = FONT * 0.012;
      for (const p of convexHull(P)) { const q = h[h.length - 1]; if (!q || Math.hypot(p.x - q.x, p.y - q.y) > minD) h.push(p); }
      return h.map((p) => ({ x: p.x - cx, y: p.y - cy }));
    };
    const hull = hullOf(pts);
    // 세로줄마다 맨 위 · 맨 아래 잉크 (끝 장면에서 글자 사이 틈을 잴 때)
    const prof = [];
    for (let x = 0; x < S; x++) {
      let hi = -1, lo2 = -1;
      for (let y = minY; y <= maxY; y++) if (d[(y * S + x) * 4 + 3] > 127) { if (hi < 0) hi = y; lo2 = y; }
      if (hi >= 0) prof.push({ x: x + 0.5 - cx, y: hi - cy }, { x: x + 0.5 - cx, y: lo2 + 1 - cy });
    }
    // 글자끼리 부딪힐 때는 세로 조각마다 따로 껍질 → 팔 · 다리 사이 오목한 곳으로 조금 들어감 (빈틈이 덜 큼)
    let ix0 = S, ix1 = 0;
    for (const p of pts) { ix0 = Math.min(ix0, p.x); ix1 = Math.max(ix1, p.x); }
    const NP = FLAT[chr] ? 4 : 2;
    const parts = [];
    for (let s = 0; s < NP; s++) {
      const a = ix0 + ((ix1 - ix0) * s) / NP, b2 = ix0 + ((ix1 - ix0) * (s + 1)) / NP;
      const P = [];
      for (let y = minY; y <= maxY; y++) {
        let l = -1, r = -1;
        for (let x = Math.floor(a); x < Math.ceil(b2); x++) if (d[(y * S + x) * 4 + 3] > 127) { if (l < 0) l = x; r = x; }
        if (l >= 0) P.push({ x: l, y }, { x: r + 1, y }, { x: l, y: y + 1 }, { x: r + 1, y: y + 1 });
      }
      if (P.length >= 3) parts.push(hullOf(P));
    }
    return {
      hull,
      parts,
      prof,
      edge,
      ox: ox - cx, oy: base - cy,
      inkH: maxY - minY + 1,
      top: minY - cy, bottom: maxY + 1 - cy,
      I: I / n,
      mask, mx: -cx, my: -cy,               // ㅆ · ㅉ: 휜 모양 그림 (2배 해상도, 무게중심 기준 위치)
    };
  }

  /* ---------- 몸: 쇠 글자들 (강체) ---------- */
  let bodies = [];
  let uid = 0;
  let focus = null;          // 키보드로 움직일 글자 (마지막으로 잡은 것)
  // k: 글자 크기 (1 = 기본 ㅅ 높이 SIZE). 새로 떨어지는 ㅅ 은 크기가 제각각
  function makeBody(ch, x, y, k = 1) {
    return { id: ++uid, ch, k, shape: shapes[ch], x, y, a: 0, vx: 0, vy: 0, w: 0, heat: 0, armed: false, high: false, slam: false, restT: 0, wh: null, prev: null, morphT: -9 };
  }
  // 글꼴 px → 화면 px (크기 1 인 ㅅ 높이 = SIZE, 글자 b 는 그 k 배)
  const sc = (b) => (SIZE / shapes['ㅅ'].inkH) * (b ? b.k : 1);
  const massOf = (b) => b.mass || MASS[b.ch] * b.k * b.k;   // 크기가 클수록 무거움 (넓이만큼). 굳은 탑은 글자들 무게의 합
  const inertiaOf = (b) => b.shape.I * sc(b) * sc(b) * massOf(b);
  const K_MIN = 0.6, K_MAX = 1.45, K_MERGE_MAX = 1.6;
  let home = { x: 0, left: 0 };

  // 잡기: 잡은 글자 · 잡은 자리(글꼴 px, 몸 기준) + 손 위치
  let grab = null;           // { b, lx, ly, id }
  let hand = { x: 0, y: 0 };
  const keys = { left: false, right: false };

  const MU = 0.32;           // 바닥 마찰
  const UPRIGHT_T = 0.9, UPRIGHT_MAX = 0.4; // 얹을 때 똑바로 세우기: 얹힌 뒤 이 시간(초) 동안, 이만큼(라디안, 약 23°) 안쪽으로 기운 것만
  const MU_PAIR = 0.55;      // 글자끼리 마찰 (높을수록 얹은 글자가 덜 미끄러져 탑 쌓기 쉬움)
  const E = 0.04;            // 바닥에서 튐 (거의 안 튐)
  const E_PAIR = 0.22;       // 다른 글자끼리 부딪힐 때 튐 (쨍)
  const K = 110, C = 17;     // 손과 잡은 자리 사이 용수철 (낮을수록 늦게 따라옴 = 무거움, C 가 크면 덜 출렁임)
  const FMAX = 3;            // 손이 낼 수 있는 가장 큰 힘 (중력의 배) — 확 잡아채도 무거워서 천천히 딸려 옴

  // 가획: 가장 낮은 끝을 이 높이 위로 들었다가, 손으로 바닥에 내려찍으면 획이 돋음.
  // 그냥 놓아 떨어뜨리는 것은 안 됨 — 잡은 채 내려찍거나, 아래로 내리꽂듯 던지거나, 공중에서 Space
  const LIFT = 0.3;          // 화면 높이의 배
  const vNeed = () => Math.sqrt(2 * G * LIFT * H) * 0.97; // 그 높이에서 그냥 떨어질 때의 빠르기
  const SLAM = 0.45;         // 내려찍을 때 바닥에 닿는 빠르기가 vNeed 의 이만큼은 되어야 함 (손이 잡아 끌어서 느림)
  // 뜻하지 않은 가획 막기:
  //  · 높이는 '이번에 손으로(또는 Space 로) 들어 올린 것'만 셈 — 탑 위에 얹혀 있던 글자를 잡아 내리는 건 아님
  //  · 가획 높이 위에서 LIFT_HOLD 초 머물러야 준비됨 (반대편으로 옮기며 잠깐 스치는 건 아님)
  //  · 거의 곧게 내려찍어야 함 (옆으로 빠르게 옮기다 닿는 건 아님)
  const LIFT_HOLD = 0.25;
  const SLAM_SLANT = 0.6;    // 닿을 때 옆 빠르기가 아래 빠르기의 이 배를 넘으면 내려찍기가 아님
  const V_MERGE = 0.42;      // 병서: 이만큼(화면 높이/초) 빨리 옆으로 부딪혀야 붙음
  const HEAT_RATE = 0.9, COOL = 0.12; // 이체: 긁을 때 달아오르는 빠르기, 식는 빠르기 (1 이 되면 ㅿ)
  const COOL_SOFT = 0.45;    // ㅿ 이 된 뒤 식는 빠르기
  let freeze = 0;            // 글자가 바뀌는 순간 잠깐 멈칫 (초)
  // 글자가 바뀔 때마다(가획 · 병서 · 이체) 잠시 뒤 새 ㅅ 이 떨어짐 → 여러 가지를 한 화면에서 해 볼 수 있음.
  // 글자는 사라지지 않고 쌓여 감. 다만 화면이 넘치지 않게 MAX_BODIES 개가 되면 더는 안 떨어짐
  const MAX_BODIES = 12;
  const SPAWN_DELAY = 0.9;   // 바뀐 뒤 새 ㅅ 이 떨어지기까지 (초)
  let spawnAt = [];          // 새 ㅅ 이 떨어질 때들
  const events = [];

  function worldHull(b) {
    const s = sc(b), c = Math.cos(b.a), sn = Math.sin(b.a);
    return b.shape.hull.map((p) => {
      const rx = (c * p.x - sn * p.y) * s, ry = (sn * p.x + c * p.y) * s;
      return { x: b.x + rx, y: b.y + ry, rx, ry, side: p.x < 0 ? 'L' : 'R' };
    });
  }
  function worldParts(b) {
    const s = sc(b), c = Math.cos(b.a), sn = Math.sin(b.a);
    return b.shape.parts.map((P) => {
      const poly = P.map((p) => ({ x: b.x + (c * p.x - sn * p.y) * s, y: b.y + (sn * p.x + c * p.y) * s }));
      poly.bb = bbox(poly);
      return poly;
    });
  }
  const lowestY = (b) => Math.max(...worldHull(b).map((p) => p.y));

  /* ---------- 불똥 · 자국 · 흔들림 ---------- */
  const sparks = [];
  const trails = [];        // 바닥의 달아오른 자국 { x1, x2, t }
  const lastSlide = {};     // 다리마다 지난 긁힌 자리 { x, t }
  const lastHit = {};       // 다리·짝마다 지난 쿵 (같은 충돌로 여러 번 안 터지게)
  const emitAcc = {};
  let shake = { a: 0, t: 0 };
  let now = 0;

  function addSpark(x, y, vx, vy, life, heat = 1, g = 1) {
    if (sparks.length > 1800) sparks.shift();
    sparks.push({ x, y, vx, vy, age: 0, life, heat, g, bounced: false });
  }
  function burst(x, y, s, side, m = 1, soft = false) {
    let n = Math.round((3 + 85 * Math.pow(s, 0.8)) * (0.6 + 0.4 * m));
    if (soft) n = Math.round(n * 0.15);
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (rand() - 0.5) * Math.PI * 0.95 + side * 0.35;
      const sp = H * (0.3 + rand() * 0.95) * (0.45 + s * 0.95) * (soft ? 0.5 : 1);
      addSpark(x + (rand() - 0.5) * 4, y - 1, Math.cos(ang) * sp, Math.sin(ang) * sp, 0.3 + rand() * 0.6 * (0.6 + s));
    }
  }
  // 글자끼리 부딪힌 자리: 맞닿은 면을 따라 위아래로 갈라져 튐
  function sideBurst(x, y, s, m = 1) {
    const n = Math.round((6 + 60 * s) * (0.6 + 0.4 * m));
    for (let i = 0; i < n; i++) {
      const sp = H * (0.25 + rand() * 0.8) * (0.5 + s);
      const up = rand() < 0.7 ? -1 : 1;               // 대부분 위로
      const vx = (rand() - 0.5) * 1.2 * sp;           // 양옆으로 조금씩
      const vy = up * (0.4 + rand() * 0.6) * sp;
      addSpark(x, y, vx, vy, 0.3 + rand() * 0.5);
    }
  }

  /* ---------- 소리 (첫 누름 뒤에 켜짐) ---------- */
  let ac = null, master = null, noiseBuf = null, scrapeGain = null, scrapeBP = null;
  function audioOn() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const HA = window.hangulAudio; // 공용 소리 엔진 (js/audio.js) — 없으면 소리만 안 남
    ac = HA ? HA.ctx() : null;
    if (!ac) return;
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(HA.out('metal')); // 쇠 화면을 나가면 이 출구가 줄어듦
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const chd = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) chd[i] = rand() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    scrapeBP = ac.createBiquadFilter();
    scrapeBP.type = 'bandpass';
    scrapeBP.frequency.value = 3000;
    scrapeBP.Q.value = 1.2;
    scrapeGain = ac.createGain();
    scrapeGain.gain.value = 0;
    src.connect(scrapeBP).connect(scrapeGain).connect(master);
    src.start();
  }
  function thud(s, freq = 240, len = 0.14) {
    const t = ac.currentTime;
    const nz = ac.createBufferSource();
    nz.buffer = noiseBuf;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = freq;
    const g = ac.createGain();
    g.gain.setValueAtTime(1.1 * (0.1 + s), t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + len);
    nz.connect(lp).connect(g).connect(master);
    nz.start(t, rand());
    nz.stop(t + len + 0.02);
  }
  // 쇠가 닿는 소리: 무거운 쇳덩이를 모루에 내려치는 "꽝 — 우웅".
  //  무게는 아래의 큰 쿵(몸통)이, 쇠 느낌은 어긋난 배음이 오래 떨며 남는 꼬리가 맡음.
  //  · 꽝: 480Hz 언저리의 바탕음 + 쇠막대처럼 어긋난 배음(2.76, 5.40, 8.93배). 배음마다 두 줄을 살짝 어긋나게 겹쳐 쇠 떨림(맥놀이).
  //        울림은 1초 안팎으로 남기고, 아주 높은 소리만 조금 깎음
  //  · 탁: 맞부딪히는 순간의 짧은 중음 잡음 + 아주 짧은 쇳소리 '칭'
  //  · 쿵: 아래에 크게 — 낮은 잡음 + 낮게 꺼지는 울림(몸통)
  //  s = 0..1. 무거울수록(획이 많을수록) 낮고 크고 오래 울림. ㅿ 은 울림 없이 둔하게
  function clang(s, b, pitch = 1) {
    if (!ac) return;
    const m = massOf(b);
    if (SOFT[b.ch]) { thud(s * 0.7, 160, 0.18); return; }
    const t = ac.currentTime;
    s = Math.min(1.4, s * (0.7 + 0.3 * m));
    // 쇳소리는 한데 모아 높은 소리를 깎음
    const bus = ac.createBiquadFilter();
    bus.type = 'lowpass';
    bus.frequency.value = 6500 / Math.sqrt(m);
    bus.Q.value = 0.5;
    bus.connect(master);
    const f0 = ((470 + rand() * 50) / Math.pow(m, 0.3)) * pitch;
    const ring = (0.6 + 0.5 * s) * Math.sqrt(m);          // 울림 길이(초) — 쇠처럼 꼬리를 남김
    const parts = [[1, 1, 1], [2.76, 0.7, 0.8], [5.4, 0.4, 0.55], [8.93, 0.2, 0.35]];
    for (const [r, amp, dec] of parts) {
      for (const det of [-0.003, 0.003]) {
        const o = ac.createOscillator();
        o.frequency.value = f0 * r * (1 + det + (rand() - 0.5) * 0.004);
        const g = ac.createGain();
        const A = amp * 0.07 * (0.2 + s);
        const T = Math.max(0.05, dec * ring);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(A + 1e-4, t + 0.002);
        g.gain.exponentialRampToValueAtTime(1e-4, t + T);
        o.connect(g).connect(bus);
        o.start(t);
        o.stop(t + T + 0.05);
      }
    }
    // 탁: 맞부딪히는 순간의 짧은 중음 잡음
    const nz = ac.createBufferSource();
    nz.buffer = noiseBuf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    bp.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.7 * (0.2 + s), t);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.035);
    nz.connect(bp).connect(g).connect(master);
    nz.start(t, rand());
    nz.stop(t + 0.05);
    // 칭: 쇠끼리 맞닿는 아주 짧은 높은 소리
    const nz2 = ac.createBufferSource();
    nz2.buffer = noiseBuf;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3500;
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.22 * (0.2 + s), t);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + 0.015);
    nz2.connect(hp).connect(g2).connect(master);
    nz2.start(t, rand());
    nz2.stop(t + 0.03);
    // 쿵: 낮은 잡음 + 낮게 꺼지는 몸통 울림 (무거울수록 크고 길게)
    thud(s * 1.3 * Math.sqrt(m), 150, 0.28);
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(90 / Math.sqrt(m), t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.25);
    const gb = ac.createGain();
    gb.gain.setValueAtTime(0.0001, t);
    gb.gain.exponentialRampToValueAtTime(0.8 * (0.15 + s) + 1e-4, t + 0.005);
    gb.gain.exponentialRampToValueAtTime(1e-4, t + 0.32 * Math.sqrt(m));
    o.connect(gb).connect(master);
    o.start(t);
    o.stop(t + 0.35 * Math.sqrt(m) + 0.05);
  }
  // 물러지는 소리 (이체): 낮게 내려앉는 울림
  function sag() {
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.6);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.04);
    g.gain.exponentialRampToValueAtTime(1e-4, t + 0.7);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.75);
  }

  /* ---------- 크기 · 자리 ---------- */
  const sideEl = document.querySelector('.side-info[data-scene="metal"]');
  function layout() {
    let left = 0;
    if (sideEl && W > 700) {
      const r = sideEl.getBoundingClientRect();
      if (r.width) left = r.right + 24;
    }
    home = { x: (left + W) / 2, left };
  }

  /* ---------- 끝: 쇠 글자를 쌓아 탑 꼭대기가 화면 위 끝에 닿으면 ---------- */
  // 바닥에서 화면 위 끝까지 = 크기 1 인 ㅅ 약 3.6 개 높이 (보통 4 개 안팎을 쌓아야 닿음).
  // 탑이 높아질수록 화면 위 끝에 가는 선이 점점 진해짐 (얼마나 남았나)
  const GOAL_Y = () => 0.015 * H;  // 탑 윗끝이 여기까지 오면 닿은 것
  const goal = { done: false, doneT: -9, near: 0, dropT: Infinity }; // dropT: 이 뒤로 남은 글자가 없으면 새 ㅅ // near: 0~1 위 끝 선의 진하기 (부드럽게 따라감)
  const timers = [];         // 끝 장면 차례 { t, fn }
  const later = (d, fn) => timers.push({ t: now + d, fn });
  // 탑 윗끝 (손에 든 것 · 아직 움직이는 것은 빼고, 가만히 놓인 글자 중 가장 높은 끝)
  function towerTop() {
    let top = floorY;
    for (const b of bodies) {
      if (!b.bb || b.shape.members || (grab && grab.b === b) || (b.calmT || 0) < 0.2) continue; // 이미 굳은 탑은 빼고
      if (b.bb.y0 >= top || towerOf(b).onTower) continue; // 굳은 탑 위에 얹은 글자도 빼고 (완성으로 치지 않으니)
      top = b.bb.y0;
    }
    return top;
  }
  // 끝 울림: 낮은 바탕음 위에 어긋난 배음. 배음마다 두 줄을 살짝 어긋나게 겹쳐 맥놀이(우웅—우웅—). 길게
  function ringSound(s) {
    if (!ac) return;
    const t = ac.currentTime;
    const f0 = 131, L = 7;
    const parts = [[0.5, 0.55, 1], [1, 1, 0.85], [1.19, 0.45, 0.6], [1.5, 0.35, 0.5], [2, 0.5, 0.45], [2.51, 0.2, 0.3], [3.01, 0.15, 0.22]];
    for (const [r, amp, dec] of parts) {
      for (const det of [-0.6, 0.6]) {
        const o = ac.createOscillator();
        o.frequency.value = f0 * r + det;
        const g = ac.createGain();
        const A = amp * 0.05 * s, T = L * dec;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(A + 1e-4, t + 0.004);
        g.gain.exponentialRampToValueAtTime(1e-4, t + T);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + T + 0.05);
      }
    }
    thud(s * 0.8, 200, 0.12); // 치는 순간 둔탁하게
  }
  // 획 둘레 곳곳에서 불똥이 바깥으로 튐 (이체 · 끝 장면)
  function edgeSparks(b, n, spd = 1) {
    const e = b.shape && b.shape.edge;
    if (!e || !e.length) return;
    const s = sc(b), c = Math.cos(b.a), sn = Math.sin(b.a);
    for (let i = 0; i < n; i++) {
      const p = e[(rand() * e.length) | 0];
      const x = b.x + (c * p.x - sn * p.y) * s, y = b.y + (sn * p.x + c * p.y) * s;
      const nx = c * p.nx - sn * p.ny, ny = sn * p.nx + c * p.ny; // 획 바깥 방향
      const sp = (0.35 + rand() * 1.0) * H * spd;
      addSpark(x + nx * 2, y + ny * 2,
        nx * sp + (rand() - 0.5) * 0.35 * H * spd, ny * sp - (0.2 + rand() * 0.5) * H * spd,
        0.35 + rand() * 0.6, 0.9 + rand() * 0.1);
    }
  }
  // 끝: 탑 꼭대기가 화면 위 끝에 닿음 → 위 끝선이 번쩍 · 쿵 멈칫 →
  //     글자와 글자가 맞닿은 곳마다 아래부터 차례로 망치질: 쾅 — 위쪽이 눌렸다 튀어오르고 이음매가 번쩍, 불똥이 양옆으로 (틈은 메우지 않음) →
  //     탑 전체가 한 덩어리 쇠로 굳어 달아올랐다가 천천히 식음 · 길게 우웅. 이제 잡으면 탑이 통째로 움직임
  let lastPairs = [];
  // 볼록 껍질 (monotone chain)
  function convexHull(P) {
    P = P.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  // 탑: 꼭대기 글자에서부터 위아래로 얹힌 글자들을 따라감 (옆으로만 기댄 글자는 뺌)
  // 이미 굳은 탑은 넣지 않음. 굳은 탑 위에 얹혀 있으면 onTower (그 위에 쌓아 닿은 건 새 탑으로 치지 않음)
  function towerOf(top) {
    const set = new Set([top]), q = [top];
    let onTower = false;
    while (q.length) {
      const b = q.shift();
      for (const c of lastPairs) {
        if (Math.abs(c.ny) < 0.5) continue;
        const o = c.A === b ? c.B : c.B === b ? c.A : null;
        if (!o || set.has(o) || !bodies.includes(o) || (grab && grab.b === o)) continue;
        if (o.shape.members) { onTower = true; continue; }
        set.add(o); q.push(o);
      }
    }
    const list = [...set];
    list.onTower = onTower;
    return list;
  }
  // 여러 글자를 한 몸으로: 글자들의 모양 · 무게 · 돌림 무게를 하나로 합침 (모양 좌표는 크기 1 인 글자의 글꼴 px)
  function fuse(members) {
    const s1 = sc(null);
    let M = 0, cx = 0, cy = 0, vx = 0, vy = 0;
    for (const m of members) { const w = massOf(m); M += w; cx += m.x * w; cy += m.y * w; vx += m.vx * w; vy += m.vy * w; }
    cx /= M; cy /= M; vx /= M; vy /= M;
    const mem = members.map((m) => ({ ch: m.ch, k: m.k, shape: m.shape, lx: (m.x - cx) / s1, ly: (m.y - cy) / s1, la: m.a }));
    const xf = (m, p) => { const c = Math.cos(m.la), s = Math.sin(m.la); return { x: m.lx + (c * p.x - s * p.y) * m.k, y: m.ly + (s * p.x + c * p.y) * m.k }; };
    const all = [], parts = [], edge = [];
    let I = 0;
    mem.forEach((m, i) => {
      const src = members[i];
      for (const p of m.shape.hull) all.push(xf(m, p));
      for (const P of m.shape.parts) parts.push(P.map((p) => xf(m, p)));
      const c = Math.cos(m.la), s = Math.sin(m.la);
      for (const e of m.shape.edge) { const q = xf(m, e); edge.push({ x: q.x, y: q.y, nx: c * e.nx - s * e.ny, ny: s * e.nx + c * e.ny }); }
      I += inertiaOf(src) + massOf(src) * ((src.x - cx) ** 2 + (src.y - cy) ** 2);
    });
    const hull = convexHull(all);
    let top = Infinity, bottom = -Infinity;
    for (const p of hull) { top = Math.min(top, p.y); bottom = Math.max(bottom, p.y); }
    // 이음매: 위아래로 얹힌 글자 짝마다, 칸(세로줄)별로 위 글자의 아랫선 ~ 아래 글자의 윗선 사이 틈을 잼.
    // 끝 장면에서 좁은 틈부터 넓은 틈 쪽으로 쇳물이 차오름
    const unit = shapes['ㅅ'].inkH, byKey = {};
    WELD_GAP = unit * 0.05; // 넓으면 비스듬한 발 밑이 세로로 잘린 덩어리로 메워짐 → 맞닿은 곳 둘레만
    for (const c of lastPairs) if (members.includes(c.A) && members.includes(c.B) && Math.abs(c.ny) >= 0.5) (byKey[c.key] = byKey[c.key] || []).push(c);
    const welds = [];
    const bw = unit * 0.012;
    for (const k in byKey) {
      const c0 = byKey[k][0];
      const up = c0.ny < 0 ? c0.A : c0.B, lo = up === c0.A ? c0.B : c0.A;
      const mu = mem[members.indexOf(up)], ml = mem[members.indexOf(lo)];
      const pu = mu.shape.prof.map((e) => xf(mu, e)), pl = ml.shape.prof.map((e) => xf(ml, e));
      let x0 = -Infinity, x1 = Infinity;
      for (const P of [pu, pl]) { let a = Infinity, b = -Infinity; for (const p of P) { a = Math.min(a, p.x); b = Math.max(b, p.x); } x0 = Math.max(x0, a); x1 = Math.min(x1, b); }
      if (x1 - x0 < bw * 2) continue;
      const n = Math.ceil((x1 - x0) / bw);
      const yU = new Array(n).fill(-Infinity), yL = new Array(n).fill(Infinity);
      for (const p of pu) { const i = Math.floor((p.x - x0) / bw); if (i >= 0 && i < n) yU[i] = Math.max(yU[i], p.y); }
      for (const p of pl) { const i = Math.floor((p.x - x0) / bw); if (i >= 0 && i < n) yL[i] = Math.min(yL[i], p.y); }
      // 점이 안 떨어진 칸은 양옆으로 메움
      for (const A of [yU, yL]) for (let i = 1; i < n - 1; i++) if (!isFinite(A[i]) && isFinite(A[i - 1]) && isFinite(A[i + 1])) A[i] = (A[i - 1] + A[i + 1]) / 2;
      // 이음매 높이(탑 안 좌표): 위 글자 아랫선과 아래 글자 윗선의 가운데 — 망치로 두드릴 때 이 위가 눌렸다 튀어오름
      let ss = 0, sn = 0;
      for (let i = 0; i < n; i++) if (isFinite(yU[i]) && isFinite(yL[i])) { ss += (yU[i] + yL[i]) / 2; sn++; }
      const seam = sn ? ss / sn : (mu.ly + ml.ly) / 2;
      welds.push({ x0, bw, yU, yL, yb: lo.y, seam });
    }
    // 아래 이음매부터 차례로
    welds.sort((a, b) => b.yb - a.yb);
    const g = makeBody('TOWER', cx, cy, 1);
    g.shape = { hull, parts, edge, I: I / (s1 * s1 * M), inkH: bottom - top, top, bottom, members: mem, welds };
    g.mass = M; g.vx = vx; g.vy = vy; g.heat = 0; g.fuseT = now;
    g.wh = worldHull(g); g.bb = bbox(g.wh); g.calmT = 1;
    bodies = bodies.filter((b) => !members.includes(b)).concat(g);
    if (members.includes(focus)) focus = g;
    return g;
  }
  const WELD_T0 = 0.45, WELD_STEP = 0.38, WELD_GROW = 0.7; // 쿵 뒤 첫 망치질 · 망치질 사이 간격(쾅 — 쾅 — 쾅) · 마지막 뒤 여운
  let WELD_GAP = 0;          // 이 틈(글꼴 px)까지 메움 (fuse 에서 ㅅ 잉크 높이에 맞춰 정함)
  function finish(top) {
    if (!bodies.includes(top) || top.shape.members) return;
    goal.done = true; // 한 번이라도 굳혔음 (안내 예시는 더 안 보임)
    goal.doneT = now;
    if (ac) thud(0.8, 220, 0.12);
    if (!reduce) shake = { a: 5 * uu, t: now };
    freeze = reduce ? 0 : 0.1;
    const members = towerOf(top);
    // 탑을 다 쌓으면 다 굳은 뒤부터, 굳은 탑 말고 남은 글자가 0 개가 되는 순간 새 ㅅ 하나가 떨어짐 (frame 에서 살핌)
    const dropAfter = (d) => { goal.dropT = now + d; };
    if (members.length < 2) { ringSound(1); dropAfter(1.2); return; }
    const g = fuse(members);
    const s1 = sc(g);
    const world = (x, y) => { const c = Math.cos(g.a), s = Math.sin(g.a); return { x: g.x + (c * x - s * y) * s1, y: g.y + (s * x + c * y) * s1 }; };
    // 망치로 두드려 붙임: 아래 이음매부터 차례로 쾅 — 이음매 위쪽 글자들이 눌렸다 튀어오르고(drawTower),
    // 이음매가 번쩍하며 불똥이 양옆으로 튐
    g.hits = [];
    const nW = g.shape.welds.length;
    g.shape.welds.forEach((w, i) => later(WELD_T0 + i * WELD_STEP, () => {
      if (!bodies.includes(g)) return;
      g.hits.push({ t: now, seam: w.seam, x0: w.x0, x1: w.x0 + w.yU.length * w.bw });
      // 맞닿은 칸들(틈이 좁은 곳)에서 불똥이 양옆으로 납작하게 튐 (망치에 눌려 짜여 나오듯)
      const near = [];
      for (let j = 0; j < w.yU.length; j++) if (w.yL[j] - w.yU[j] < WELD_GAP * 0.6) near.push(j);
      if (!near.length) for (let j = 0; j < w.yU.length; j++) near.push(j);
      for (let j = 0; j < 26; j++) {
        const b = near[(rand() * near.length) | 0];
        const p = world(w.x0 + (b + 0.5) * w.bw, w.seam);
        const dir = rand() < 0.5 ? -1 : 1, sp = (0.3 + rand() * 0.6) * H;
        addSpark(p.x, p.y, dir * sp, -(0.04 + rand() * 0.3) * H, 0.25 + rand() * 0.4, 0.9 + rand() * 0.1);
      }
      if (ac) clang(0.5 + 0.3 * (i + 1) / nW, { ch: 'ㅅ', k: 1 }, 1.15 + 0.06 * i); // 쾅 (위로 갈수록 조금씩 높고 세게)
      if (!reduce) shake = { a: 4 * uu, t: now };
      g.heat = Math.max(g.heat, 0.55 + 0.45 * (i + 1) / nW);
    }));
    // 다 메워지면 한 덩어리로 울림
    const ringT = WELD_T0 + g.shape.welds.length * WELD_STEP + WELD_GROW * 0.6;
    later(ringT, () => {
      if (!bodies.includes(g)) return;
      g.heat = 1;
      ringSound(1);
      edgeSparks(g, 40, 0.6);
    });
    dropAfter(ringT + 1.2);
    if (live) live.textContent = tr(`탑 꼭대기의 ${top.ch} 이 화면 위 끝에 닿았습니다. 쌓은 ${members.length} 글자를 아래부터 망치로 두드려 한 덩어리 쇠로 붙입니다.`,
      `The ${top.ch} at the top of the tower reached the top of the screen. The ${members.length} stacked letters are hammered together from the bottom up into one block of metal.`);
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.body.clientWidth;
    H = document.body.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    uu = Math.min(W, H) / 1000;
    floorY = H * 0.94;
    G = 4.2 * H;
    SIZE = Math.min(H * 0.256, W * 0.228); // 크기 1 인 ㅅ 높이. 바닥~화면 위 끝 = 약 3.6 개 → 보통 4 개 안팎을 쌓아야 닿음
    readColors();
    layout();
  }

  /* ---------- 닿음 계산 ---------- */
  // 점 p 가 볼록 다각형 poly 안이면 가장 가까운 변의 바깥 방향과 파고든 깊이
  function polyPen(p, poly) {
    let best = -Infinity, bx = 0, by = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const ex = b.x - a.x, ey = b.y - a.y, L = Math.hypot(ex, ey) || 1;
      const nx = ey / L, ny = -ex / L;
      const d = (p.x - a.x) * nx + (p.y - a.y) * ny;
      if (d > 0) return null;
      if (d > best) { best = d; bx = nx; by = ny; }
    }
    return { pen: -best, nx: bx, ny: by };
  }
  // 겹치면 { nx, ny, depth } (n은 B → A), 떨어져 있으면 null
  function satAxis(PA, PB) {
    let best = -Infinity, bx = 0, by = 0;
    const test = (P, Q, flip) => {
      for (let i = 0; i < P.length; i++) {
        const a = P[i], b = P[(i + 1) % P.length];
        const ex = b.x - a.x, ey = b.y - a.y, L = Math.hypot(ex, ey);
        if (L < 1e-6) continue;
        const nx = ey / L, ny = -ex / L;
        let m = Infinity;
        for (const q of Q) m = Math.min(m, (q.x - a.x) * nx + (q.y - a.y) * ny);
        if (m > 0) return false;
        if (m > best) { best = m; bx = flip ? -nx : nx; by = flip ? -ny : ny; }
      }
      return true;
    };
    if (!test(PB, PA, false) || !test(PA, PB, true)) return null;
    return { nx: bx, ny: by, depth: -best };
  }
  function bbox(h) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of h) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    return { x0, y0, x1, y1 };
  }
  function contact(A, B, px, py, nx, ny, pen, extra) {
    const c = { A, B, nx, ny, pen, jn: 0, jt: 0, rxA: px - A.x, ryA: py - A.y, px, py, mA: massOf(A), IA: inertiaOf(A) };
    if (B) { c.rxB = px - B.x; c.ryB = py - B.y; c.mB = massOf(B); c.IB = inertiaOf(B); }
    return Object.assign(c, extra);
  }
  function relVel(c) {
    let vx = c.A.vx - c.A.w * c.ryA, vy = c.A.vy + c.A.w * c.rxA;
    if (c.B) { vx -= c.B.vx - c.B.w * c.ryB; vy -= c.B.vy + c.B.w * c.rxB; }
    return [vx, vy];
  }
  function kEff(c, nx, ny) {
    const r = c.rxA * ny - c.ryA * nx;
    let k = 1 / c.mA + (r * r) / c.IA;
    if (c.B) { const r2 = c.rxB * ny - c.ryB * nx; k += 1 / c.mB + (r2 * r2) / c.IB; }
    return k;
  }
  function applyJ(c, Jx, Jy) {
    const A = c.A;
    A.vx += Jx / c.mA; A.vy += Jy / c.mA; A.w += (c.rxA * Jy - c.ryA * Jx) / c.IA;
    if (c.B) {
      const B = c.B;
      B.vx -= Jx / c.mB; B.vy -= Jy / c.mB; B.w -= (c.rxB * Jy - c.ryB * Jx) / c.IB;
    }
  }

  /* ---------- 물리 한 걸음 ---------- */
  let scrapeLevel = 0;
  function step(dt) {
    // 1) 힘 → 움직임
    for (const b of bodies) {
      if ((grab && grab.b === b) || (b === focus && (keys.left || keys.right))) b.sleep = false;
      if (b.sleep) continue; // 잠든 글자: 중력도 안 받고 그대로 (떨림 없음)
      if (b.hold && now < b.hold) { b.vx = b.vy = b.w = 0; continue; } // 원판에서 넘겨받은 순간: 잠깐 그 자리에
      const s = sc(b), m = massOf(b), I = inertiaOf(b);
      const ca = Math.cos(b.a), sa = Math.sin(b.a);
      let fx = 0, fy = G * m, tq = 0;
      if (grab && grab.b === b) {
        const rx = (ca * grab.lx - sa * grab.ly) * s, ry = (sa * grab.lx + ca * grab.ly) * s;
        const px = b.x + rx, py = b.y + ry;
        const pvx = b.vx - b.w * ry, pvy = b.vy + b.w * rx;
        let Fx = K * (hand.x - px) - C * pvx;
        let Fy = K * (hand.y - py) - C * pvy;
        // 아주 무거운 글자도 들 수는 있게 (제 무게의 1.4배까지는 힘을 냄) — 대신 늦게 딸려 옴
        const F = Math.hypot(Fx, Fy), Fmax = Math.max(FMAX, 1.4 * m) * G;
        if (F > Fmax) { Fx *= Fmax / F; Fy *= Fmax / F; }
        fx += Fx; fy += Fy;
        tq += rx * Fy - ry * Fx;
      }
      if (b === focus) {
        if (keys.left) fx -= 0.75 * G;
        if (keys.right) fx += 0.75 * G;
      }
      b.vx += (fx / m) * dt;
      b.vy += (fy / m) * dt;
      b.w += (tq / I) * dt;
      b.vx *= Math.exp(-0.15 * dt);
      b.vy *= Math.exp(-0.15 * dt);
      b.w *= Math.exp(-(grab && grab.b === b ? 2.5 : 0.25) * dt); // 든 채로는 흔들림이 빨리 잦아듦 (탑 위에 얹기 쉽게)
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.w * dt;
    }

    // 2) 닿은 점 모으기: 바닥 · 양옆 벽 · 글자끼리
    for (const b of bodies) {
      b.wh = worldHull(b); b.bb = bbox(b.wh); b.wp = null;
      // 가획 높이 위로 들려 잠깐 머묾 (바닥에 닿을 때까지 기억). 손에 잡혔거나 Space 로 던진 글자만
      if ((grab && grab.b === b) || b.kbLift) {
        if (b.bb.y1 < floorY - LIFT * H) { b.liftT = (b.liftT || 0) + dt; if (b.liftT >= LIFT_HOLD || b.kbLift) b.high = true; } // Space 로 던진 건 곧게 오르내리니 머물 필요 없음
        else if (!b.high) b.liftT = 0;
      }
    }
    const cs = [];
    for (const b of bodies) {
      for (const p of b.wh) {
        if (p.y > floorY) cs.push(contact(b, null, p.x, p.y, 0, -1, p.y - floorY, { key: b.id + p.side, floor: true }));
        if (p.x < 0) cs.push(contact(b, null, p.x, p.y, 1, 0, -p.x, { key: 'W' }));
        if (p.x > W) cs.push(contact(b, null, p.x, p.y, -1, 0, p.x - W, { key: 'W' }));
      }
    }
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const A = bodies[i], B = bodies[j];
        if (A.bb.x1 < B.bb.x0 || B.bb.x1 < A.bb.x0 || A.bb.y1 < B.bb.y0 || B.bb.y1 < A.bb.y0) continue;
        const key = 'P' + Math.min(A.id, B.id) + '-' + Math.max(A.id, B.id);
        // 조각끼리: 분리축(SAT)으로 두 볼록 조각이 가장 얕게 겹친 방향 하나로 밀어낸다.
        // (꼭짓점마다 '가장 가까운 변'으로 밀면, 면끼리 맞닿을 때 옆으로 밀려 파고든다)
        if (!A.wp) A.wp = worldParts(A);
        if (!B.wp) B.wp = worldParts(B);
        for (const PA of A.wp) for (const PB of B.wp) {
          if (PA.bb.x1 < PB.bb.x0 || PB.bb.x1 < PA.bb.x0 || PA.bb.y1 < PB.bb.y0 || PB.bb.y1 < PA.bb.y0) continue;
          const sat = satAxis(PA, PB);
          if (!sat) continue;
          const { nx, ny, depth } = sat;      // n: B → A
          let maxB = -Infinity, minA = Infinity;
          for (const q of PB) maxB = Math.max(maxB, q.x * nx + q.y * ny);
          for (const p of PA) minA = Math.min(minA, p.x * nx + p.y * ny);
          const before = cs.length;
          for (const p of PA) if (polyPen(p, PB)) cs.push(contact(A, B, p.x, p.y, nx, ny, Math.min(depth, Math.max(0, maxB - (p.x * nx + p.y * ny))), { key, pair: true }));
          for (const q of PB) if (polyPen(q, PA)) cs.push(contact(A, B, q.x, q.y, nx, ny, Math.min(depth, Math.max(0, (q.x * nx + q.y * ny) - minA)), { key, pair: true }));
          if (cs.length === before) {
            let pa = PA[0], pb = PB[0];
            for (const p of PA) if (p.x * nx + p.y * ny < pa.x * nx + pa.y * ny) pa = p;
            for (const q of PB) if (q.x * nx + q.y * ny > pb.x * nx + pb.y * ny) pb = q;
            cs.push(contact(A, B, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2, nx, ny, depth, { key, pair: true }));
          }
        }
      }
    }
    if (!cs.length) { for (const b of bodies) { b.restT = 0; b.sleep = false; } return; }

    // 3) 부딪힌 세기 (풀기 전)
    const hits = {}, pairs = {};
    for (const c of cs) {
      const [vx, vy] = relVel(c);
      const vn = vx * c.nx + vy * c.ny;
      if (c.pair) {
        c.bias = vn < -0.2 * H ? -E_PAIR * vn : 0; // 살며시 얹을 땐 안 튐 (세게 부딪힐 때만 쨍 하고 튕김)
        if (!pairs[c.key] || -vn > pairs[c.key].v) pairs[c.key] = { v: -vn, c };
      } else {
        c.bias = vn < -0.06 * H ? -E * vn : 0;
        if (c.floor && -vn > 0.12 * H && (!hits[c.key] || -vn > hits[c.key].v)) hits[c.key] = { v: -vn, c };
      }
    }
    // 바닥에 쿵
    const floorHit = new Map(); // 글자 → 가장 센 속도
    for (const k in hits) {
      const { v, c } = hits[k];
      const b = c.A;
      floorHit.set(b, Math.max(floorHit.get(b) || 0, v));
      if (now - (lastHit[k] ?? -1) < 0.12) continue;
      lastHit[k] = now;
      const st = clamp((v - 0.12 * H) / (2.0 * H), 0, 1);
      burst(c.px, floorY, st, c.rxA < 0 ? -1 : 1, massOf(b), SOFT[b.ch]);
      clang(st, b);
      if (!reduce && st > 0.12) shake = { a: (1 + 7 * st) * uu * Math.sqrt(massOf(b)) * (SOFT[b.ch] ? 0.4 : 1), t: now };
    }
    // 가획: 높이 들었다가 손으로 내려찍어(잡은 채 · 내리꽂듯 던져 · Space) 세게 닿으면 획이 돋음 (다 돋으면 그만)
    for (const [b, v] of floorHit) {
      b.armed = false;
      const slammed = (grab && grab.b === b) || b.slam;
      const straight = Math.abs(b.vx) <= SLAM_SLANT * v;
      if (slammed && b.high && straight && v >= SLAM * vNeed() && NEXT[b.ch]) events.push({ type: 'grow', b });
    }
    // 바닥에 닿으면 들었던 높이 · 내려찍기는 잊음
    for (const c of cs) if (c.floor) { c.A.high = false; c.A.slam = false; c.A.liftT = 0; c.A.kbLift = false; }
    // 글자끼리 부딪힘: 같은 글자가 옆으로 세게 → 병서, 아니면 쨍 하고 튕김
    for (const k in pairs) {
      const { v, c } = pairs[k];
      if (v < 0.2 * H) continue;
      const A = c.A, B = c.B;
      // 손으로 부딪힌 것만 (잡고 있거나 방금 던진 글자) — 저절로 굴러 닿아서는 안 붙음
      const byHand = (grab && (grab.b === A || grab.b === B)) || A.armed || B.armed;
      if (byHand && A.ch === B.ch && DOUBLE[A.ch] && v > V_MERGE * H && Math.abs(c.nx) > 0.5) {
        events.push({ type: 'merge', A, B, x: c.px, y: c.py });
        continue;
      }
      if (now - (lastHit[k] ?? -1) < 0.15) continue;
      lastHit[k] = now;
      const st = clamp((v - 0.2 * H) / (1.8 * H), 0, 1);
      sideBurst(c.px, c.py, st, Math.max(massOf(A), massOf(B)));
      clang(st, massOf(A) > massOf(B) ? A : B, 1.25); // 글자끼리는 조금 높게, 쨍
    }

    // 4) 충격량 풀기 (마찰 포함, 여러 번 되풀어 맞춤)
    for (let it = 0; it < 10; it++) {
      for (const c of cs) {
        let [vx, vy] = relVel(c);
        const vn = vx * c.nx + vy * c.ny;
        let dj = (c.bias - vn) / kEff(c, c.nx, c.ny);
        const j0 = c.jn;
        c.jn = Math.max(0, j0 + dj);
        dj = c.jn - j0;
        applyJ(c, dj * c.nx, dj * c.ny);

        const tx = -c.ny, ty = c.nx;
        [vx, vy] = relVel(c);
        const vt = vx * tx + vy * ty;
        let djt = -vt / kEff(c, tx, ty);
        const t0 = c.jt;
        const mu = c.pair ? MU_PAIR : MU;
        c.jt = clamp(t0 + djt, -mu * c.jn, mu * c.jn);
        djt = c.jt - t0;
        applyJ(c, djt * tx, djt * ty);
      }
    }
    // 4-1) 잠든 글자: 크게 밀렸으면 깨우고, 아니면 그대로 (풀이에서 생긴 자잘한 속도는 버림).
    //      닿은 글자가 손에 들렸거나 움직이고 있으면 같이 깨움 (밑을 빼면 떨어지게). 아무 데도 안 닿으면 깨움
    const touching = new Set();
    for (const c of cs) {
      touching.add(c.A); if (c.B) touching.add(c.B);
      if (!c.B) continue;
      const moving = (o) => !o.sleep && ((grab && grab.b === o) || Math.hypot(o.vx, o.vy) > 0.02 * H || Math.abs(o.w) > 0.15);
      if (c.A.sleep && moving(c.B)) c.A.sleep = false;
      if (c.B.sleep && moving(c.A)) c.B.sleep = false;
    }
    for (const b of bodies) {
      if (!b.sleep) continue;
      if (!touching.has(b) || Math.hypot(b.vx, b.vy) > 0.05 * H || Math.abs(b.w) > 0.3) { b.sleep = false; b.restT = 0; }
      else { b.vx = 0; b.vy = 0; b.w = 0; }
    }
    // 5) 파고든 만큼 밀어 냄 — 아주 조금(SLOP)은 겹친 채로 둠: 매번 딱 맞춰 밀면 닿았다 떨어졌다 하며 떨림
    const SLOP = 0.0015 * H;
    for (const b of bodies) {
      if (b.sleep) continue;
      let pf = 0, pl = 0, pr = 0;
      for (const c of cs) {
        if (c.A !== b || c.pair) continue;
        if (c.floor) pf = Math.max(pf, c.pen);
        else if (c.nx > 0) pl = Math.max(pl, c.pen);
        else pr = Math.max(pr, c.pen);
      }
      b.y -= Math.max(0, pf - SLOP) * 0.85;
      b.x += (pl - pr) * 0.85;
    }
    const pairPen = {};
    for (const c of cs) if (c.pair && (!pairPen[c.key] || c.pen > pairPen[c.key].pen)) pairPen[c.key] = c;
    for (const k in pairPen) {
      const c = pairPen[k];
      const pen = c.pen - SLOP;
      if (pen <= 0) continue;
      // 잠든 쪽은 안 움직임 (깨어 있는 쪽만 비켜남)
      const ia = c.A.sleep ? 0 : 1 / c.mA, ib = c.B.sleep ? 0 : 1 / c.mB;
      if (!ia && !ib) continue;
      const d = pen * 0.5 / (ia + ib);
      c.A.x += c.nx * d * ia; c.A.y += c.ny * d * ia;
      c.B.x -= c.nx * d * ib; c.B.y -= c.ny * d * ib;
    }

    // 6) 긁힘: 바닥에 눌린 채 미끄러지는 다리 끝 → 불똥 꼬리 + 달아오른 자국 + 글자가 달아오름
    const slide = {};
    for (const c of cs) {
      if (!c.floor || c.jn <= 0) continue;
      const vt = c.A.vx - c.A.w * c.ryA;
      if (!slide[c.key] || Math.abs(vt) > Math.abs(slide[c.key].v)) slide[c.key] = { v: vt, x: c.px, b: c.A };
    }
    const hot = new Map();
    for (const k in slide) {
      const { v, x, b } = slide[k];
      const sp = Math.abs(v);
      if (sp < 0.04 * H) continue;
      hot.set(b, Math.max(hot.get(b) || 0, sp));
      const soft = SOFT[b.ch];
      emitAcc[k] = (emitAcc[k] || 0) + (240 * sp / H) * dt * (soft ? 0.25 : 1);
      const dir = -Math.sign(v);
      while (emitAcc[k] >= 1) {
        emitAcc[k] -= 1;
        const f = Math.min(1.4, sp / H);
        addSpark(x, floorY - 1,
          dir * (0.3 + rand() * 0.9) * sp * 1.05 + (rand() - 0.5) * 0.1 * H,
          -(0.06 + rand() * 0.45) * H * (0.5 + f),
          0.2 + rand() * 0.5, 0.75 + rand() * 0.25);
      }
      const ls = lastSlide[k];
      if (ls && now - ls.t < 0.08 && Math.abs(ls.x - x) > 0.5) trails.push({ x1: ls.x, x2: x, t: now });
      lastSlide[k] = { x, t: now };
      scrapeLevel = Math.max(scrapeLevel, clamp(sp / (1.3 * H), 0, 1));
    }
    for (const [b, sp] of hot) {
      b.heat = Math.min(1, b.heat + (sp / H) * HEAT_RATE * dt);
      if (b.heat >= 1 && b.ch === 'ㅅ' && !b.morphing) { b.morphing = true; events.push({ type: 'morph', b }); }
    }

    // 7) 무엇에 얹혀 있나: 바닥 / 다른 글자 위 (탑). 맞닿은 방향 n 은 늘 B → A 쪽
    for (const b of bodies) { b.onFloor = false; b.onBody = false; b.loaded = false; }
    lastPairs = cs.filter((c) => c.pair); // 끝 장면에서 탑을 이을 때 씀 (어느 글자가 어디서 맞닿았나)
    for (const c of cs) {
      if (c.floor) c.A.onFloor = true;
      else if (c.pair) {
        if (c.ny < -0.5) { c.A.onBody = true; c.B.loaded = true; }      // A 가 B 위에 얹힘
        else if (c.ny > 0.5) { c.B.onBody = true; c.A.loaded = true; }  // B 가 A 위에 얹힘
      }
    }
    // 가만히 놓여 있으면 멈춤 (떨림 방지). 탑 위에 얹힌 글자는 더 오래·더 가만히 있어야 멈춤 (아슬아슬하면 넘어가게)
    for (const b of bodies) {
      const held = (grab && grab.b === b) || (b === focus && (keys.left || keys.right));
      // 얹을 때 똑바로 세우기: 다른 글자 위에 얹힌 뒤 잠깐(UPRIGHT_T 초) 동안, 조금(UPRIGHT_MAX 안쪽) 기운 글자는 천천히 바로 섬.
      // 크게 기운 것 · 세게 떨어진 것 · 손에 든 것은 그대로 (넘어갈 건 넘어가게). 오래 하지 않음 (끼어서 못 서면 떨지 않게)
      if (b.onBody && !held && !b.sleep && !b.shape.members) {
        b.uprightT = (b.uprightT || 0) + dt;
        const err = Math.atan2(Math.sin(b.a), Math.cos(b.a));
        if (b.uprightT < UPRIGHT_T && Math.abs(err) < UPRIGHT_MAX && Math.hypot(b.vx, b.vy) < 0.25 * H)
          b.w += (-err * 5 - b.w) * (1 - Math.exp(-8 * dt));
      } else if (held || b.onFloor) b.uprightT = 0; // 새로 들거나 바닥에 내려오면 다시 (닿음이 잠깐 끊긴 건 이어서 셈)
      const v = Math.hypot(b.vx, b.vy), w = Math.abs(b.w);
      let wait = -1;
      if (b.onFloor && v < 0.012 * H && w < 0.04) wait = 0.25;
      else if (b.onBody && v < 0.012 * H && w < 0.04) wait = 0.3;
      if (b.sleep) b.restT = wait > 0 ? b.restT : 0;
      else if (!held && wait > 0) {
        b.restT += dt;
        if (b.restT > wait) { b.vx = 0; b.vy = 0; b.w = 0; b.sleep = true; }
      } else b.restT = 0;
      // 자리 잡음 (끝 판정용): 맞닿음이 잠깐 끊겨도 이어지게 빠르기만 봄
      b.calmT = !held && v < 0.03 * H && w < 0.1 ? (b.calmT || 0) + dt : 0;
    }

    // 8) 탑 꼭대기가 화면 위 끝에 닿으면 끝: 바닥에서 떠서(다른 글자 위에) 자리 잡은 글자(손에 든 것 아님)의 윗끝이 위 끝까지
    //    여러 번 굳힐 수 있음: 이미 굳은 탑 · 그 위에 얹은 것은 빼고, 따로 쌓은 탑이 닿을 때마다
    if (now - goal.doneT > 0.5) {
      for (const b of bodies) {
        if (b.shape.members || (grab && grab.b === b) || b.calmT < 0.35 || b.bb.y1 > floorY - 0.03 * H) continue;
        if (b.bb.y0 <= GOAL_Y()) {
          const t = towerOf(b);
          if (t.onTower || t.length < 2) continue;
          events.push({ type: 'done', b });
          break;
        }
      }
    }
  }

  /* ---------- 불똥 움직임 ---------- */
  function updateSparks(dt) {
    const g = 2.2 * H;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.age += dt;
      if (p.age >= p.life) { sparks.splice(i, 1); continue; }
      p.vy += g * p.g * dt;
      const k = Math.exp(-1.1 * dt);
      p.vx *= k; p.vy *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > floorY && p.vy > 0) {
        if (p.bounced) { sparks.splice(i, 1); continue; }
        p.bounced = true;
        p.y = floorY;
        p.vy *= -0.3;
        p.vx *= 0.55;
        p.life = Math.min(p.life, p.age + 0.25);
      }
    }
    for (let i = trails.length - 1; i >= 0; i--) if (now - trails[i].t > 6) trails.splice(i, 1);
    // 식음 + 달아오른 글자에서 열기가 피어오름
    for (const b of bodies) {
      // ㅿ 은 이미 물러진 뒤라 더 달굴 일이 없음 → 빨리 식음 (약 1초)
      b.heat = Math.max(0, b.heat - (b.ch === 'ㅿ' ? COOL_SOFT : b.ch === 'TOWER' ? 0.28 : COOL) * dt);
      if (b.heat > 0.25 && rand() < b.heat * 30 * dt && b.wh) {
        const lowPts = b.wh.filter((p) => p.y > b.y);
        const p = lowPts[(rand() * lowPts.length) | 0] || b.wh[0];
        addSpark(lerp(b.x, p.x, rand()), lerp(b.y, p.y, rand()), (rand() - 0.5) * 0.04 * H, -(0.05 + rand() * 0.1) * H, 0.5 + rand() * 0.6, 0.55 * b.heat, -0.12);
      }
    }
  }

  // 불똥 색 (무채색): h = 1(막 튐) → 0(식음). 막 튄 불똥은 글자색, 식을수록 바탕색 쪽 회색으로 바램
  function heatColor(h) {
    return mix(ink, paper, 0.62 * (1 - h));
  }

  /* ---------- 글자가 바뀜: 가획 · 병서 · 이체 ---------- */
  const cards = document.querySelectorAll('.side-info[data-scene="metal"] .rule');
  let cardNow = null;
  function showCard(name) {
    if (name === cardNow) return;
    cardNow = name;
    cards.forEach((c) => c.classList.toggle('is-active', c.dataset.rule === name));
  }
  function swap(b, next) {
    const before = lowestY(b);
    b.prev = b.ch;
    b.morphT = now;
    b.ch = next;
    b.shape = shapes[next];
    b.y += before - lowestY(b); // 바닥에 닿은 끝은 그대로
  }
  function grow(b) {
    const next = NEXT[b.ch];
    if (!next || !shapes[next]) return;
    swap(b, next);
    b.prev = null; // 가획은 바로 바뀜 (내려친 힘으로 돋음)
    burst(b.x - SIZE * b.k * 0.3, floorY, 1, -1, massOf(b));
    burst(b.x + SIZE * b.k * 0.3, floorY, 1, 1, massOf(b));
    clang(1, b);
    if (!reduce) shake = { a: 10 * uu * Math.sqrt(massOf(b)), t: now };
    freeze = reduce ? 0 : 0.07;
    spawnAt.push(now + SPAWN_DELAY);
    showCard('가획');
    if (live) live.textContent = tr(`내려친 힘으로 획이 돋아 ${b.ch} 이 되었습니다. 획이 늘어 더 무겁고 소리가 셉니다.`,
      `The force of the slam raised a stroke: it is now ${b.ch}. With more strokes it is heavier and its sound stronger.`);
  }
  function merge(A, B, x, y) {
    if (!bodies.includes(A) || !bodies.includes(B)) return;
    const nch = DOUBLE[A.ch];
    if (!shapes[nch]) return;
    const mA = massOf(A), mB = massOf(B), M = mA + mB;
    // 맞붙은 글자 크기: 두 크기의 넓이 평균 (ㅆ · ㅉ 은 이미 두 글자 폭) — 너무 커지지 않게
    const nk = Math.min(K_MERGE_MAX, Math.sqrt((A.k * A.k + B.k * B.k) / 2));
    const nb = makeBody(nch, (A.x * mA + B.x * mB) / M, (A.y * mA + B.y * mB) / M, nk);
    nb.vx = ((A.vx * mA + B.vx * mB) / M) * 0.3;
    nb.vy = ((A.vy * mA + B.vy * mB) / M) * 0.3;
    nb.a = ((A.a + B.a) / 2) * 0.5;
    nb.heat = Math.max(A.heat, B.heat) * 0.5;
    bodies = bodies.filter((b) => b !== A && b !== B);
    bodies.push(nb);
    const low = lowestY(nb);
    if (low > floorY) nb.y -= low - floorY;
    const bb = bbox(worldHull(nb));
    if (bb.x0 < 0) nb.x -= bb.x0;
    if (bb.x1 > W) nb.x -= bb.x1 - W;
    if (grab && (grab.b === A || grab.b === B)) grab = null;
    focus = nb;
    sideBurst(x, y, 1, massOf(nb));
    burst(x, Math.min(y, floorY), 0.8, 0, massOf(nb));
    clang(1, nb);
    if (!reduce) shake = { a: 12 * uu, t: now };
    freeze = reduce ? 0 : 0.09;
    spawnAt.push(now + SPAWN_DELAY);
    showCard('병서');
    if (live) live.textContent = tr(`같은 글자 둘이 맞붙어 ${nch} 이 되었습니다. 가장 무겁고 소리가 가장 셉니다.`,
      `Two of the same letter fused into ${nch}. It is the heaviest, with the strongest sound.`);
  }
  function morph(b) {
    if (!bodies.includes(b) || b.ch !== 'ㅅ' || !shapes['ㅿ']) return;
    // 바뀌는 순간 획 둘레 곳곳에서 불똥이 바깥으로 튐 (옛 모양 · 새 모양 둘 다에서)
    edgeSparks(b, 70);
    swap(b, 'ㅿ');
    edgeSparks(b, 50);
    b.heat = 0.45;
    clang(0.55, b, 1.15);
    sag();
    if (!reduce) shake = { a: 5 * uu, t: now };
    freeze = reduce ? 0 : 0.06;
    spawnAt.push(now + SPAWN_DELAY);
    showCard('이체');
    if (live) live.textContent = tr('달아오른 ㅅ 이 물러져 모양이 바뀌어 ㅿ 이 되었습니다. ㅅ 보다 여린 소리입니다.',
      'The red-hot ㅅ softened and changed shape into ㅿ, a softer sound than ㅅ.');
  }
  function spawn() {
    if (bodies.length >= MAX_BODIES) return; // 꽉 참: 더는 안 떨어짐 (있는 글자는 그대로)
    const stay = bodies;
    // 크기는 랜덤. 몇 개 뽑아 지금 있는 글자들과 크기가 가장 다른 것으로 (늘 크고 작은 게 섞이게)
    let k = 1, kBest = -1;
    for (let i = 0; i < 4; i++) {
      const c = lerp(K_MIN, K_MAX, rand());
      const d = stay.length ? Math.min(...stay.map((o) => Math.abs(o.k - c))) : 1;
      if (d > kBest) { kBest = d; k = c; }
    }
    const b = makeBody('ㅅ', 0, -SIZE * k, k);
    b.a = (rand() - 0.5) * 0.4;
    b.w = (rand() - 0.5) * 1.2;
    // 새 글자의 가로 반폭 (떨어지며 조금 돌아도 안 닿게 여유를 둠)
    const nb = bbox(worldHull(b));
    const hw = Math.max(-nb.x0, nb.x1) * 1.15 + SIZE * 0.08;
    // 있는 글자(탑 포함)의 가로 너비와 겹치지 않는, 가장 넓게 빈 바닥 자리에 떨어짐 → 탑을 건드려 무너뜨리지 않게
    const spans = stay.map((o) => o.bb || bbox(worldHull(o)));
    const lo = home.left + hw, hi = Math.max(lo, W - hw);
    let x = home.x, best = -Infinity;
    for (let i = 0; i <= 48; i++) {
      const cx = lerp(lo, hi, i / 48);
      // 가장 가까운 글자까지의 가로 틈 (겹치면 음수)
      let gap = Infinity;
      for (const s of spans) gap = Math.min(gap, Math.max(s.x0 - (cx + hw), (cx - hw) - s.x1));
      const score = gap + rand() * SIZE * 0.1; // 비슷하면 조금씩 다른 자리
      if (score > best) { best = score; x = cx; }
    }
    b.x = x;
    b.wh = worldHull(b); b.bb = bbox(b.wh);
    bodies.push(b);
  }

  /* ---------- 그리기 ---------- */
  // ㅆ · ㅉ: 글꼴 대신 휜 모양(mask)을 style 색으로 칠해 그림. c 는 글자 좌표(무게중심 원점, 글꼴 크기 FONT)로 맞춰져 있어야 함
  const tint = document.createElement('canvas');
  const tctx = tint.getContext('2d');
  function fillShape(c, chr, shp, style) {
    if (!shp.mask) { c.fillStyle = style; c.fillText(chr, shp.ox, shp.oy); return; }
    const m = shp.mask, f = m.width / Math.round(FONT * 1.5);
    if (tint.width !== m.width) { tint.width = m.width; tint.height = m.height; }
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.globalCompositeOperation = 'copy';
    tctx.drawImage(m, 0, 0);
    tctx.globalCompositeOperation = 'source-in';
    tctx.setTransform(f, 0, 0, f, -shp.mx * f, -shp.my * f); // 글자 좌표 → mask 픽셀
    tctx.fillStyle = style;
    tctx.fillRect(shp.mx, shp.my, m.width / f, m.height / f);
    c.drawImage(tint, shp.mx, shp.my, m.width / f, m.height / f);
  }
  function drawGlyph(b, chr, shp, alpha) {
    if (shp.members) { drawTower(b, alpha); return; }
    const s = sc(b);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.a);
    ctx.scale(s, s);
    ctx.font = `600 ${FONT}px ${fam}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.globalAlpha = alpha;
    if (b.heat > 0.02) {
      // 달아오름: 가장 낮은 끝(바닥에 긁히는 곳)에서부터 위로 부드럽게 바래 오름 (무채색).
      // 글자가 기울어도 띠는 늘 바닥과 나란함 → 화면의 세로 방향을 글자 안의 좌표로 옮겨서 그라데이션
      const h = b.heat;
      const low = b.low ?? lowestY(b);
      const reach = b.reach ?? SIZE * b.k * (0.25 + 0.95 * h); // 달아오른 높이 (화면 px)
      const c = Math.cos(b.a), sn = Math.sin(b.a), k = 1 / s;
      const toL = (wx, wy) => {
        const dx = wx - b.x, dy = wy - b.y;
        return [(c * dx + sn * dy) * k, (-sn * dx + c * dy) * k];
      };
      const [x0, y0] = toL(b.x, low), [x1, y1] = toL(b.x, low - reach);
      fillShape(ctx, chr, shp, heatGrad(shp.mask ? tctx : ctx, x0, y0, x1, y1, h));
    } else fillShape(ctx, chr, shp, rgba(ink, 1));
    ctx.restore();
  }
  // 달아오름 띠: (x0,y0) 가장 뜨거움 → (x1,y1) 식은 쇠 색
  function heatGrad(c2d, x0, y0, x1, y1, h) {
    const g = c2d.createLinearGradient(x0, y0, x1, y1);
    const hotC = (t) => rgba(mix(ink, paper, 0.5 * h * t), 1);
    g.addColorStop(0, hotC(1));
    g.addColorStop(0.35, hotC(0.72));
    g.addColorStop(0.7, hotC(0.3));
    g.addColorStop(1, hotC(0));
    return g;
  }
  // 굳은 탑: 글자들을 각자 자리에 그림 (달아오름은 탑 전체 높이에 걸쳐 하나로). 글자 사이 틈은 메우지 않음
  function drawTower(g, alpha) {
    const s1 = sc(g), c = Math.cos(g.a), sn = Math.sin(g.a);
    const wh = worldHull(g);
    let low = -Infinity, high = Infinity;
    for (const p of wh) { low = Math.max(low, p.y); high = Math.min(high, p.y); }
    const reach = (low - high) * (0.15 + 1.0 * g.heat); // 뜨거울수록 위까지 → 식으면서 위에서부터 어두워짐
    // 망치질: 맞은 이음매 위쪽 글자들이 순간 눌렸다가(아래로) 짧게 튀어오르며 가라앉음 (탑 안 좌표 px)
    const A = reduce ? 0 : shapes['ㅅ'].inkH * 0.045;
    const press = (u) => (u < 0 ? 0 : u < 0.05 ? u / 0.05 : Math.exp(-(u - 0.05) * 11) * Math.cos((u - 0.05) * 30));
    const hits = (g.hits || []).filter((h) => now - h.t < 0.6);
    for (const m of g.shape.members) {
      let off = 0;
      for (const h of hits) if (m.ly < h.seam) off += A * press(now - h.t);
      const ly = m.ly + off;
      drawGlyph({ x: g.x + (c * m.lx - sn * ly) * s1, y: g.y + (sn * m.lx + c * ly) * s1, a: g.a + m.la, k: m.k, heat: g.heat, shape: m.shape, low, reach },
        m.ch, m.shape, alpha);
    }
    // 맞은 이음매가 번쩍: 이음매를 따라 밝은 줄이 생겼다 곧 사라짐 (진하기만)
    for (const h of hits) {
      const u = (now - h.t) / 0.35;
      if (u >= 1) continue;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.a);
      ctx.scale(s1, s1);
      ctx.fillStyle = rgba(mix(ink, paper, 0.85), alpha * Math.pow(1 - u, 2));
      const th = shapes['ㅅ'].inkH * 0.035;
      ctx.fillRect(h.x0, h.seam - th / 2, h.x1 - h.x0, th);
      ctx.restore();
    }
  }
  // 화면 위 끝의 가는 선: 탑이 높아질수록 진해짐 (탑 윗끝이 화면 높이의 45% 를 넘으면 보이기 시작).
  // 닿은 순간: 굵게 번쩍하고 천천히 사라짐
  function drawGoal(lw, dt) {
    const p = clamp((floorY - towerTop()) / (floorY - GOAL_Y()), 0, 1);
    // 막 굳힌 뒤 잠깐은 선이 천천히 옅어지고, 그 뒤로는 다음 탑의 높이를 따라감
    const justDone = now - goal.doneT < 1.6;
    const want = justDone ? 0 : Math.pow(clamp((p - 0.45) / 0.55, 0, 1), 1.5);
    goal.near = lerp(goal.near, want, 1 - Math.exp(-(justDone ? 1.2 : 5) * dt));
    const flash = Math.pow(clamp(1 - (now - goal.doneT) / 1.6, 0, 1), 2);
    const a = Math.max(goal.near * 0.7, flash);
    if (a > 0.01) {
      ctx.fillStyle = rgba(ink, a);
      ctx.fillRect(0, 0, W, lw * (1.5 + 1.5 * goal.near + 4 * flash));
    }
  }
  /* ---------- 조작 안내: 가만히 있으면 옅은 글자가 해 볼 것을 보여 줌 (나무 · 연못과 같게) ---------- */
  // 처음 들어와서 잠깐, 또는 한 번 해 본 뒤 오래 멈추면, 바닥의 글자 위에 옅은 글자로 차례로:
  //   ① 가획: 들어 올렸다가 세게 내려찍기 → 획이 돋음
  //   ② 병서: 같은 글자끼리 옆으로 세게 부딪히기 → 맞붙음 (같은 글자 둘이 있을 때만)
  //   ③ 이체: 바닥에 대고 빠르게 긁기 → ㅿ (ㅅ 이 있을 때만)
  //   ④ 끝: 화면 위 끝까지 쌓기
  // 화면을 누르거나 키를 누르면 바로 사라짐. 왼쪽 설명 칸도 보여 주는 쪽으로 바뀜
  const G_FIRST = 0.8, G_IDLE = 5;  // 안내가 나오기까지 (초): 처음 / 한 번 해 본 뒤
  const G_PHASE = 3.0, G_GAP = 0.35; // 한 장면 길이 · 장면 사이 쉼 (초)
  const G_KINDS = ['grow', 'pair', 'scrape', 'stack'];
  const G_CARD = { grow: '가획', pair: '병서', scrape: '이체' };
  let lastInput = 0, touched = false;
  const guide = { a: 0, i: -1, t0: 0, sc: null, told: false };
  const ease = (t) => t * t * (3 - 2 * t);
  // 바닥에 가만히 놓인 글자의 그때 모습 (안내는 이것을 보고 그림 → 글자가 움직여도 장면이 흔들리지 않음)
  const gSnap = (b) => ({ x: b.x, y: b.y, bottom: b.bb.y1, top: b.bb.y0, half: (b.bb.x1 - b.bb.x0) / 2, ch: b.ch, k: b.k });
  function guideScene(kind) {
    const calm = bodies.filter((b) => b.bb && b.onFloor && !b.onBody && (b.calmT || 0) > 0.3 && !(grab && grab.b === b));
    const near = (arr) => arr.slice().sort((p, q) => Math.abs(p.x - home.x) - Math.abs(q.x - home.x))[0];
    if (kind === 'grow') { const b = near(calm.filter((o) => NEXT[o.ch])); return b && { kind, A: gSnap(b) }; }
    if (kind === 'scrape') { const b = near(calm.filter((o) => o.ch === 'ㅅ')); return b && { kind, A: gSnap(b) }; }
    if (kind === 'stack') { const b = near(calm); return b && { kind, A: gSnap(b) }; }
    let best = null, bd = Infinity; // pair: 같은 글자 둘 가운데 가장 가까운 짝
    for (const p of calm) for (const q of calm) {
      if (p === q || p.ch !== q.ch || !DOUBLE[p.ch]) continue;
      const d = Math.abs(p.x - q.x);
      if (d < bd) { bd = d; best = [p, q]; }
    }
    return best && { kind, A: gSnap(best[0]), B: gSnap(best[1]) };
  }
  // 옅은 글자: 따로 된 층에 진하게 그린 뒤(ghostFlush) 한 번에 옅게 얹음 → 옅은 글자끼리 겹쳐도 겹친 곳이 더 진해지지 않음
  const gLayer = document.createElement('canvas');
  const gctx = gLayer.getContext('2d');
  let gDirty = false;
  // 아래 끝이 bottom 에 닿게. a: 층 안에서의 진하기 (1 = 다른 옅은 글자와 같게)
  function ghost(ch, x, bottom, k, a = 1) {
    const shp = shapes[ch];
    if (!shp || a <= 0) return;
    if (gLayer.width !== canvas.width || gLayer.height !== canvas.height) { gLayer.width = canvas.width; gLayer.height = canvas.height; }
    if (!gDirty) { gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, 0, gLayer.width, gLayer.height); gDirty = true; }
    const s = (SIZE / shapes['ㅅ'].inkH) * k;
    const c = gctx;
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalAlpha = a;
    c.translate(x, bottom - shp.bottom * s);
    c.scale(s, s);
    c.font = `600 ${FONT}px ${fam}`;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    fillShape(c, ch, shp, rgba(ink, 1));
    c.restore();
  }
  // 층에 그린 옅은 글자들을 한 번에 alpha 로 얹음
  function ghostFlush(alpha) {
    if (!gDirty) return;
    gDirty = false;
    if (alpha <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(gLayer, 0, 0);
    ctx.restore();
  }
  const ghostH = (ch, k) => (shapes[ch].bottom - shapes[ch].top) * (SIZE / shapes['ㅅ'].inkH) * k;
  // 손끝: 누르면 작은 원이 퍼지고, 잡고 있는 동안 점
  function finger(x, y, t, alpha) {
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = rgba(ink, 1);
    if (t < 0.5) {
      ctx.globalAlpha = alpha * 0.8 * (1 - t / 0.5);
      ctx.lineWidth = Math.max(1.5, 2.5 * uu);
      ctx.beginPath();
      ctx.arc(x, y, SIZE * (0.05 + 0.25 * t / 0.5), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, 7 * uu), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 불똥 그림: 한 점에서 사방으로 짧은 줄 (age 초 동안 뻗었다가 옅어짐)
  function ghostBurst(x, y, age, alpha, up = false) {
    if (age < 0 || age > 0.5) return;
    const k = age / 0.5;
    ctx.save();
    ctx.globalAlpha = alpha * (1 - k);
    ctx.strokeStyle = rgba(ink, 1);
    ctx.lineWidth = Math.max(1.5, 2.2 * uu);
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = up ? -Math.PI * (0.08 + 0.84 * i / 8) : (i / 9) * Math.PI * 2;
      const r0 = SIZE * (0.05 + 0.3 * k), r1 = r0 + SIZE * 0.12 * (1 - k);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  // 작은 글씨 (화면 밖으로 나가면 반대쪽에)
  function gLabel(text, x, y, altX, alpha) {
    if (alpha <= 0) return;
    const px = Math.round(Math.max(15, 20 * Math.min(W / 600, H / 960)));
    ctx.save();
    ctx.font = `600 ${px}px ${fam}`;
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width;
    let tx = x;
    if (tx + w > W - 16) tx = altX - w;
    tx = Math.max(home.left + 8, tx);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rgba(ink, 1);
    ctx.fillText(text, tx, y);
    ctx.restore();
  }
  function drawGuide(dt) {
    const wait = touched ? G_IDLE : G_FIRST;
    let want = !goal.done && !grab && now - lastInput > wait && shapes['ㅅ'] && bodies.length > 0;
    // 장면 넘기기: 한 장면이 끝나면 다음 것 (해 볼 수 없는 장면은 건너뜀)
    if (want && (!guide.sc || now - guide.t0 > G_PHASE + G_GAP)) {
      let sc = null;
      for (let n = 0; n < G_KINDS.length && !sc; n++) {
        guide.i = (guide.i + 1) % G_KINDS.length;
        sc = guideScene(G_KINDS[guide.i]);
      }
      guide.sc = sc;
      guide.t0 = now;
      if (!sc) want = false;
    }
    guide.a += ((want ? 1 : 0) - guide.a) * (1 - Math.exp(-dt / (want ? 0.25 : 0.09)));
    if (!want && guide.a < 0.02) { guide.a = 0; guide.sc = null; return; }
    const S = guide.sc;
    if (!S) return;
    const tp = now - guide.t0;
    if (tp > G_PHASE) return;
    if (want && !guide.told) {
      guide.told = true;
      if (live) live.textContent = tr('글자를 들어 올렸다가 바닥에 세게 내려찍으면 획이 돋고, 같은 글자끼리 세게 부딪히면 맞붙고, ㅅ 을 바닥에 빠르게 긁으면 ㅿ 이 됩니다. 쌓아서 화면 위 끝에 닿게 해 보세요.',
        'Lift a letter and slam it on the floor to raise a stroke; smash two of the same letter to fuse them; scrape ㅅ fast along the floor to make ㅿ. Stack them up to reach the top of the screen.');
    }
    const fade = guide.a * ease(clamp(tp / 0.2, 0, 1)) * (1 - clamp((tp - (G_PHASE - 0.4)) / 0.4, 0, 1));
    // 왼쪽 설명: 지금 보여 주는 원리의 카드 (나무·연못처럼. 쌓기 장면은 카드를 바꾸지 않음)
    if (fade > 0.3 && G_CARD[S.kind]) showCard(G_CARD[S.kind]);
    const ga = 0.32 * fade, la = 0.7 * fade;     // 옅은 글자 · 글씨 진하기
    const A = S.A, gap = Math.max(12, SIZE * 0.12);
    const lx = (x, half) => [x + half + gap, x - half - gap];

    if (S.kind === 'grow') {
      // 잡아서 들어 올렸다가(가획 높이 위로) 세게 내려찍음 → 획이 돋은 글자
      const up = floorY - LIFT * H - 0.07 * H;           // 들어 올린 아래 끝
      let bottom = A.bottom;
      if (tp < 0.3) bottom = A.bottom;
      else if (tp < 1.3) bottom = lerp(A.bottom, up, ease((tp - 0.3) / 1.0));
      else if (tp < 1.5) bottom = up;
      else if (tp < 1.72) { const k = (tp - 1.5) / 0.22; bottom = lerp(up, A.bottom, k * k); }
      const dy = A.bottom - bottom;
      const hit = tp >= 1.72;
      if (tp > 0.3 && tp < 1.72) { // 가획 높이 점선 (넘으면 진해짐)
        ctx.save();
        ctx.setLineDash([6 * Math.max(1, uu), 8 * Math.max(1, uu)]);
        ctx.globalAlpha = fade * (bottom < floorY - LIFT * H ? 0.5 : 0.18);
        ctx.strokeStyle = rgba(ink, 1);
        ctx.lineWidth = Math.max(1, uu * 1.6);
        ctx.beginPath();
        ctx.moveTo(home.left, floorY - LIFT * H);
        ctx.lineTo(W, floorY - LIFT * H);
        ctx.stroke();
        ctx.restore();
      }
      ghost(hit ? NEXT[A.ch] : A.ch, A.x, bottom, A.k);
      ghostFlush(ga);
      if (!hit) finger(A.x, A.y - dy, tp, 0.55 * fade);
      ghostBurst(A.x - A.half * 0.6, floorY, tp - 1.72, 0.6 * fade, true);
      ghostBurst(A.x + A.half * 0.6, floorY, tp - 1.72, 0.6 * fade, true);
      const [x1, x0] = lx(A.x, A.half);
      if (!hit) gLabel(tp < 1.45 ? tr('들어 올렸다가', 'Lift it up') : tr('세게 내려찍기', 'Slam it down'), x1, A.y - dy, x0, la * clamp((tp - 0.3) / 0.3, 0, 1));
    } else if (S.kind === 'pair') {
      // 같은 글자를 잡아 살짝 물렸다가 옆으로 세게 → 맞붙은 글자
      const B = S.B, dir = Math.sign(B.x - A.x) || 1;
      const touchX = B.x - dir * (A.half + B.half) * 0.85;
      let x = A.x;
      if (tp >= 0.3 && tp < 0.9) x = A.x - dir * SIZE * 0.22 * ease((tp - 0.3) / 0.6);
      else if (tp >= 0.9 && tp < 1.2) { const k = (tp - 0.9) / 0.3; x = lerp(A.x - dir * SIZE * 0.22, touchX, k * k); }
      const hit = tp >= 1.2;
      if (!hit) {
        ghost(A.ch, x, A.bottom, A.k);
        ghostFlush(ga);
        finger(x, A.y, tp, 0.55 * fade);
      } else {
        ghost(DOUBLE[A.ch], (touchX + B.x) / 2, B.bottom, Math.min(K_MERGE_MAX, Math.sqrt((A.k * A.k + B.k * B.k) / 2)));
        ghostFlush(ga);
        ghostBurst((touchX + B.x) / 2, (A.y + B.y) / 2, tp - 1.2, 0.6 * fade);
      }
      const [x1, x0] = lx(x, A.half);
      if (!hit) gLabel(tr('같은 글자끼리 세게 부딪히기', 'Smash two of the same letter together'), x1, A.y, x0, la * clamp((tp - 0.3) / 0.3, 0, 1));
    } else if (S.kind === 'scrape') {
      // 바닥에 댄 채 좌우로 빠르게 긁음 (발끝에 불똥) → 달아올라 ㅿ
      const run = tp >= 0.3 && tp < 2.1;
      const swing = SIZE * 0.45;
      const x = run ? A.x + Math.sin((tp - 0.3) * Math.PI * 2 * 1.4) * swing : A.x;
      const hit = tp >= 2.1;
      if (run) { // 긁힌 자국 + 발끝 불똥
        ctx.save();
        ctx.globalAlpha = 0.35 * fade;
        ctx.fillStyle = rgba(ink, 1);
        ctx.fillRect(A.x - swing - A.half * 0.8, floorY - 1, swing * 2 + A.half * 1.6, Math.max(2, 2.5 * uu));
        ctx.restore();
        const ph = ((tp - 0.3) * 6) % 1;
        ghostBurst(x - A.half * 0.75, floorY, ph * 0.3, 0.5 * fade, true);
        ghostBurst(x + A.half * 0.75, floorY, ph * 0.3, 0.5 * fade, true);
      }
      ghost(hit ? 'ㅿ' : A.ch, x, A.bottom, A.k);
      ghostFlush(ga);
      if (!hit) finger(x, A.y, tp, 0.55 * fade);
      ghostBurst(x, A.y, tp - 2.1, 0.6 * fade);
      const [x1, x0] = lx(A.x + swing, A.half);
      if (!hit) gLabel(tr('바닥에 대고 빠르게 긁기', 'Scrape it fast along the floor'), x1, A.y, x0, la * clamp((tp - 0.3) / 0.3, 0, 1));
    } else {
      // 위에 하나씩 얹어 화면 위 끝까지 → 위 끝 선이 진해짐
      const k = 0.95, h = ghostH('ㅈ', k) * 0.97;
      const n = clamp(Math.ceil((A.top - GOAL_Y()) / h), 1, 5);
      const step = Math.min(0.45, 1.6 / n);
      let bottom = A.top + 2, topY = A.top;
      for (let i = 0; i < n; i++) {
        const t0 = 0.3 + i * step;
        if (tp < t0) break;
        const drop = 1 - ease(clamp((tp - t0) / (step * 0.8), 0, 1));
        ghost('ㅈ', A.x, bottom - drop * SIZE * 0.35, k, 1 - drop * 0.6);
        topY = bottom - h;
        bottom = topY + 2;
      }
      ghostFlush(ga); // 쌓인 ㅈ 들이 겹친 곳도 한 가지 옅기로
      const reached = tp > 0.3 + n * step;
      if (reached) {
        ctx.save();
        ctx.globalAlpha = 0.6 * fade * clamp((tp - 0.3 - n * step) / 0.3, 0, 1);
        ctx.fillStyle = rgba(ink, 1);
        ctx.fillRect(0, 0, W, Math.max(2, 3 * uu));
        ctx.restore();
      }
      const [x1, x0] = lx(A.x, ghostH('ㅈ', k) * 0.5);
      gLabel(tr('화면 위 끝까지 쌓기', 'Stack up to the top of the screen'), x1, (A.top + Math.max(topY, GOAL_Y())) / 2, x0, la * clamp((tp - 0.3) / 0.3, 0, 1));
    }
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = rgba(paper, 1);
    ctx.fillRect(0, 0, W, H);

    // 쿵: 화면이 살짝 눌렸다 돌아옴
    const st = now - shake.t;
    const oy = shake.a ? shake.a * Math.exp(-st * 18) * Math.cos(st * 48) : 0;
    ctx.translate(0, oy);

    // 바닥
    const lw = Math.max(1, uu * 1.6);
    ctx.fillStyle = rgba(ink, 0.22);
    ctx.fillRect(0, floorY, W, lw);

    // 긁힌 자국: 달아올랐다가 식어 가는 선 → 옅은 자국
    ctx.lineCap = 'round';
    for (const t of trails) {
      const age = now - t.t;
      const hot = clamp(1 - age / 0.9, 0, 1);
      ctx.beginPath();
      ctx.moveTo(t.x1, floorY + lw / 2);
      ctx.lineTo(t.x2, floorY + lw / 2);
      if (hot > 0) {
        ctx.strokeStyle = rgba(heatColor(hot * 0.8), 0.25 + hot * 0.75);
        ctx.lineWidth = lw * (1.2 + hot * 1.3);
      } else {
        ctx.strokeStyle = rgba(ink, 0.45 * (1 - (age - 0.9) / 5.1));
        ctx.lineWidth = lw * 1.2;
      }
      ctx.stroke();
    }

    // 들어 올린 동안: 가획 높이 점선 (가장 낮은 끝이 넘어 머무는 동안 차츰 진해짐 → 다 진해지면 내려찍기 준비됨).
    // 바닥에서 긁는 중이거나 더 돋을 획이 없으면 안 보임
    if (grab && bodies.includes(grab.b) && NEXT[grab.b.ch] && lowestY(grab.b) < floorY - 0.04 * H) {
      const y = floorY - LIFT * H;
      const ready = grab.b.high ? 1 : clamp((grab.b.liftT || 0) / LIFT_HOLD, 0, 1);
      ctx.save();
      ctx.setLineDash([6 * Math.max(1, uu), 8 * Math.max(1, uu)]);
      ctx.strokeStyle = rgba(ink, 0.16 + 0.39 * ready);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      ctx.restore();
    }

    drawGoal(lw, dt);

    // 쇠 글자들. 이체: 불똥이 튀는 사이 옛 모양이 빨리 옅어지고(0~0.12초) 새 모양이 바로 차오름(0.06~0.22초)
    for (const b of bodies) {
      if (!b.shape) continue;
      const t = now - b.morphT;
      if (b.prev && t < 0.22 && shapes[b.prev]) {
        const e1 = clamp(t / 0.12, 0, 1);
        if (e1 < 1) drawGlyph(b, b.prev, shapes[b.prev], 1 - e1);
        const e2 = clamp((t - 0.06) / 0.16, 0, 1);
        if (e2 > 0) drawGlyph(b, b.ch, b.shape, e2);
      } else drawGlyph(b, b.ch, b.shape, 1);
    }

    drawGuide(dt);

    // 불똥: 짧은 빛줄 (빠를수록 길게)
    if (isDark()) ctx.globalCompositeOperation = 'lighter';
    const base = Math.max(1, uu * 1.7);
    for (const p of sparks) {
      const h = clamp((1 - p.age / p.life) * p.heat, 0, 1);
      const sx = p.vx * 0.014, sy = p.vy * 0.014;
      const L = Math.hypot(sx, sy), maxL = 0.05 * H;
      const k = L > maxL ? maxL / L : 1;
      ctx.strokeStyle = rgba(heatColor(h), Math.min(1, 0.25 + h * 1.4));
      ctx.lineWidth = base * (0.6 + h * 1.1);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - sx * k, p.y - sy * k);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- 한 화면 ---------- */
  let last = 0;
  function frame(t) {
    // 원판(index.html)에서는 쇠 화면일 때만 움직이고 그림 (다른 화면에서는 쉬고, 돌아오면 이어서)
    if (!metalOn()) {
      last = 0;
      if (scrapeGain) scrapeGain.gain.setTargetAtTime(0, ac.currentTime, 0.03);
      requestAnimationFrame(frame);
      return;
    }
    let dt = last ? Math.min(0.033, (t - last) / 1000) : 1 / 60;
    last = t;
    scrapeLevel = 0;
    readColors(); // 밝게/어둡게 바뀔 때 바탕이 0.6초 동안 바뀌는 것을 그대로 따라감
    if (freeze > 0) { freeze -= dt; dt = 0; } // 글자가 바뀌는 순간 멈칫
    if (shapes['ㅅ'] && dt > 0) {
      const N = 4;
      for (let i = 0; i < N; i++) { now += dt / N; step(dt / N); }
      const evs = events.splice(0);
      if (evs.length) for (const b of bodies) b.sleep = false; // 모양 · 크기가 바뀌면 다시 자리 잡게
      for (const e of evs) {
        if (e.type === 'grow' && bodies.includes(e.b)) grow(e.b);
        else if (e.type === 'merge') merge(e.A, e.B, e.x, e.y);
        else if (e.type === 'morph') morph(e.b);
        else if (e.type === 'done') finish(e.b);
      }
      for (let i = timers.length - 1; i >= 0; i--) if (now >= timers[i].t) timers.splice(i, 1)[0].fn();
      while (spawnAt.length && now >= spawnAt[0]) { spawnAt.shift(); spawn(); }
      // 탑을 굳힌 뒤: 굳은 탑 말고 글자가 하나도 없으면 (다른 까닭으로 떨어질 ㅅ 도 없으면) 새 ㅅ 하나
      if (goal.done && now >= goal.dropT && !spawnAt.length && !bodies.some((b) => !b.shape.members)) spawn();
    } else now += dt;
    updateSparks(dt);
    if (scrapeGain) {
      scrapeGain.gain.setTargetAtTime(scrapeLevel * 0.32, ac.currentTime, 0.03);
      scrapeBP.frequency.setTargetAtTime(2200 + 2600 * scrapeLevel, ac.currentTime, 0.05);
    }
    draw(dt);
    requestAnimationFrame(frame);
  }

  /* ---------- 손 ---------- */
  function toLocal(b, px, py) {
    const s = sc(b), dx = px - b.x, dy = py - b.y;
    const c = Math.cos(b.a), sn = Math.sin(b.a);
    return { x: (c * dx + sn * dy) / s, y: (-sn * dx + c * dy) / s };
  }
  function inside(b, lx, ly) {
    const h = b.shape.hull;
    for (let i = 0; i < h.length; i++) {
      const a = h[i], q = h[(i + 1) % h.length];
      if ((q.x - a.x) * (ly - a.y) - (q.y - a.y) * (lx - a.x) < 0) return false;
    }
    return true;
  }
  function pick(px, py) {
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (!b.shape) continue;
      const l = toLocal(b, px, py);
      if (inside(b, l.x, l.y)) return { b, l };
    }
    return null;
  }
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: clamp(e.clientX - r.left, 0, W), y: clamp(e.clientY - r.top, 0, H) };
  };
  canvas.addEventListener('pointerdown', (e) => {
    audioOn();
    lastInput = now; touched = true; // 안내는 바로 사라짐
    if (!shapes['ㅅ']) return;
    const p = pos(e);
    const hit = pick(p.x, p.y);
    if (!hit) return;
    grab = { b: hit.b, lx: hit.l.x, ly: hit.l.y, id: e.pointerId };
    // 새로 잡으면 전에 들었던 높이 · 내려찍기는 잊음 (탑 위나 공중에서 다시 잡아도 처음부터)
    hit.b.high = false; hit.b.slam = false; hit.b.liftT = 0; hit.b.kbLift = false;
    focus = hit.b;
    // 잡은 글자를 맨 위에 (다른 글자 앞에 그려지고 먼저 잡힘)
    bodies = bodies.filter((b) => b !== hit.b).concat(hit.b);
    hand = p;
    hit.b.restT = 0; hit.b.sleep = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    canvas.style.cursor = 'grabbing';
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    if (grab && e.pointerId === grab.id) { hand = p; return; }
    if (!shapes['ㅅ']) return;
    canvas.style.cursor = pick(p.x, p.y) ? 'grab' : 'default';
  });
  const release = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    grab.b.armed = true; // 놓은 뒤 처음 바닥에 닿기 전까지는 손으로 부딪힌 것 (병서)
    // 아래로 휘두르며 놓으면 내리꽂은 것 (내려찍기). 가만히 놓아 떨어뜨린 것은 아님
    if (grab.b.vy > SLAM * vNeed()) grab.b.slam = true;
    // 살며시 놓으면(손이 거의 멈춤) 남은 흔들림을 거의 없앰 → 얹은 자리에서 덜 기울어짐
    if (Math.hypot(grab.b.vx, grab.b.vy) < 0.15 * H) grab.b.w *= 0.2;
    grab = null;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  window.addEventListener('keydown', (e) => {
    // 원판 · 다른 화면 · 버튼 위에서는 안 받음 (원판에서 Enter 로 들어오는 그 누름도 안 받음)
    if (!metalOn() || e.target.closest?.('dialog, button, a, [role="menu"], #penta')) return;
    if ([' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { lastInput = now; touched = true; }
    const stay = bodies;
    const b = stay.includes(focus) ? focus : stay[0];
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { // 글자가 여럿: 왼쪽부터 차례로 고르기
      e.preventDefault();
      if (!stay.length) return;
      const row = stay.slice().sort((p, q) => p.x - q.x);
      const i = row.indexOf(b);
      focus = row[(i + (e.key === 'ArrowDown' ? 1 : -1) + row.length) % row.length];
      if (live) live.textContent = tr(`${row.indexOf(focus) + 1}번째 글자 ${focus.ch} 을 골랐습니다.`, `Selected letter ${row.indexOf(focus) + 1}: ${focus.ch}.`);
      return;
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat || !b) return;
      audioOn();
      focus = b;
      if (b.y > floorY - SIZE * b.k * 1.2) { // 바닥 가까이 있을 때: 들어 던지기
        b.vy = -Math.sqrt(2 * G * H * 0.45);
        b.w += (rand() - 0.5) * 3;
        b.restT = 0; b.sleep = false;
        b.armed = true;
        b.kbLift = true; b.liftT = 0;
      } else if (!b.slam) { // 공중에 있을 때: 바닥으로 내려찍기
        b.vy = Math.max(b.vy, 0) + vNeed() * 0.8;
        b.w *= 0.5;
        b.slam = true;
        b.armed = true;
      }
    } else if (e.key === 'ArrowLeft') { keys.left = true; focus = b; audioOn(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { keys.right = true; focus = b; audioOn(); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  });

  /* ---------- 처음부터: 위에서 ㅅ 둘이 차례로 떨어짐 (원판에서 들어오면 원판의 ㅅ + 위에서 하나) ---------- */
  function reset(from) {
    sparks.length = 0;
    trails.length = 0;
    events.length = 0;
    grab = null;
    freeze = 0;
    spawnAt = [];
    bodies = [];
    timers.length = 0;
    Object.assign(goal, { done: false, doneT: -9, near: 0, dropT: Infinity });
    lastInput = now; touched = false; // 처음처럼: 글자가 떨어져 자리 잡으면 곧 안내
    Object.assign(guide, { a: 0, i: -1, t0: 0, sc: null, told: false, shown: null });
    if (CHARS.some((c) => !shapes[c])) buildShapes(true);
    if (!shapes['ㅅ']) return;
    // 원판(js/penta.js)에서 들어올 때: 원판의 ㅅ 이 그 자리 · 크기 · 기울기 그대로 쇠 글자가 되어 떨어지고, 이어서 위에서 ㅅ 하나 더
    if (from && from.h > 0) {
      const shp = shapes['ㅅ'];
      const b = makeBody('ㅅ', 0, 0, clamp(from.h / SIZE, 0.5, 1.6)); // 잉크 높이 = SIZE × k
      let x0 = Infinity, x1 = -Infinity;
      for (const p of shp.hull) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
      const ix = (x0 + x1) / 2, iy = (shp.top + shp.bottom) / 2; // 잉크 가운데 (무게중심 기준)
      const s = sc(b), a = from.a || 0, c = Math.cos(a), sn = Math.sin(a);
      b.a = a;
      b.x = from.x - (c * ix - sn * iy) * s;
      b.y = from.y - (sn * ix + c * iy) * s;
      b.hold = now + 0.12; // 원판 글자에서 넘겨받은 그 자리에 아주 잠깐 머물렀다가 떨어짐
      bodies.push(b);
      focus = b;
      spawnAt = [now + 1.15];
      showCard(''); // 처음엔 설명 없이 (안내 동작이나 손으로 한 일에 따라 원리 카드가 뜸)
      if (live) live.textContent = tr('원판의 ㅅ 이 쇠가 되어 떨어지고, 위에서 ㅅ 이 하나 더 떨어집니다. 쇠 글자를 쌓아 올려 탑 꼭대기가 화면 위 끝에 닿게 해 보세요.',
        'The ㅅ from the wheel turns to metal and falls, and another ㅅ drops from above. Stack the metal letters until the top of the tower reaches the top of the screen.');
      return;
    }
    const gap = SIZE * 1.1;
    const a = makeBody('ㅅ', home.x - gap, -SIZE);
    const b = makeBody('ㅅ', home.x + gap, -SIZE * 2.4);
    a.a = (rand() - 0.5) * 0.5; a.w = (rand() - 0.5) * 1.5;
    b.a = (rand() - 0.5) * 0.5; b.w = (rand() - 0.5) * 1.5;
    bodies.push(a, b);
    focus = a;
    showCard(''); // 처음엔 설명 없이 (안내 동작이나 손으로 한 일에 따라 원리 카드가 뜸)
    if (live) live.textContent = tr('쇠 ㅅ 둘이 떨어집니다. 쇠 글자를 쌓아 올려 탑 꼭대기가 화면 위 끝에 닿게 해 보세요. 글자를 바꿀 때마다 새 ㅅ 이 떨어집니다.',
      'Two metal ㅅ fall. Stack the metal letters until the top of the tower reaches the top of the screen. Each time a letter changes, a new ㅅ falls.');
  }

  window.addEventListener('resize', () => {
    resize();
    for (const b of bodies) {
      b.x = clamp(b.x, 0, W);
      if (b.y > floorY) b.y = floorY - SIZE / 2;
    }
  });

  resize();
  // 글자 모양(무거운 계산)은 처음 쇠 화면을 열 때 reset() 이 만듦 — 원판·소개 중에는 만들지 않음.
  // 이미 만든 뒤에 글꼴이 늦게 오면 그때만 다시 만듦
  const rebuild = () => { if (shapes['ㅅ']) buildShapes(); };
  if (document.fonts) {
    document.fonts.load(`600 ${FONT}px Pretendard`, 'ㅅㅈㅊㅆㅉ').then(rebuild, () => {});
    document.fonts.load(`600 ${FONT}px "Noto Sans KR"`, 'ㅿ').then(rebuild, () => {});
    document.fonts.ready.then(() => {
      rebuild(); layout();
      if (window.requestIdleCallback) setTimeout(() => requestIdleCallback(prebuild, { timeout: 60000 }), 1500);
    });
  }
  requestAnimationFrame(frame);

  /* ---------- 저장 (index.html 의 스크린샷 버튼): 지금 화면을 그림으로 담은 SVG (js/saved.js) ---------- */
  document.getElementById('save-svg')?.addEventListener('click', () => {
    if (!metalOn() || !window.saveImage) return;
    const png = canvas.toDataURL('image/png');
    const bg = `rgb(${paper.join(',')})`;
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}" width="${Math.round(W * 2)}" height="${Math.round(H * 2)}">`,
      `  <title>ㅅ 쇠</title>`,
      `  <rect width="${Math.round(W)}" height="${Math.round(H)}" fill="${bg}"/>`,
      `  <image width="${Math.round(W)}" height="${Math.round(H)}" href="${png}" xlink:href="${png}"/>`,
      `</svg>`,
    ].join('\n');
    window.saveImage(svg, 'ㅅ쇠', document.documentElement.lang === 'en' ? 'Metal of ㅅ' : 'ㅅ 쇠');
  });

  // bodies · floor · sparks · goal · put 은 시험(화면 찍기)용.
  // land: 원판(js/penta.js)에서 쇠 화면이 열린 뒤 부름 — 글자가 없으면(주소 #metal 로 바로 열림) 처음부터
  // 원판으로 돌아갈 때 날아갈 ㅅ (js/penta.js): 낱개 ㅅ 중 지금 고른 것(없으면 아무 ㅅ)의
  // 잉크 가운데 · 잉크 높이 · 기울기 (화면 px). 낱개 ㅅ 이 없으면 화면 가운데 아래에서 스르르 나타나 날아감
  let backBody = null;
  function backGlyph() {
    const shp = shapes['ㅅ'];
    const pick = shp && (focus && bodies.includes(focus) && focus.ch === 'ㅅ' ? focus : bodies.find((b) => b.ch === 'ㅅ' && !b.morphing));
    backBody = pick || null;
    if (!pick) return { x: W / 2, y: floorY - SIZE * 0.6, h: SIZE, a: 0, fade: true };
    let x0 = Infinity, x1 = -Infinity;
    for (const p of shp.hull) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); }
    const ix = (x0 + x1) / 2, iy = (shp.top + shp.bottom) / 2; // reset(from) 의 거꾸로
    const s = sc(pick), a = pick.a || 0, c = Math.cos(a), sn = Math.sin(a);
    return { x: pick.x + (c * ix - sn * iy) * s, y: pick.y + (sn * ix + c * iy) * s, h: (shp.bottom - shp.top) * s, a };
  }
  window.hangulMetal = {
    land() { resize(); if (!bodies.length) reset(); },
    back: backGlyph,
    // 날아가는 ㅅ 은 쇠 화면에서 뺌 (화면이 사라지는 동안 같은 ㅅ 이 둘로 보이지 않게)
    hold(on) {
      if (on && backBody) {
        bodies = bodies.filter((b) => b !== backBody);
        if (focus === backBody) focus = bodies[0] || null;
        draw(0); // 원판으로 넘어가면 쇠 화면은 더 그리지 않으므로, 뺀 모습을 한 번 그려 둠 (사라지는 동안 보이는 그림)
      }
      backBody = null;
    },
    reset, bodies: () => bodies, floor: () => floorY, sparks: () => sparks, goal: () => goal, size: () => SIZE,
    put(ch, x, y, k = 1) { const b = makeBody(ch, x, y, k); bodies.push(b); return b; },
  };
})();

/* ㄴ 불 지피기 (火 · 원시의 불 피우기) — 원판의 ㄴ 칸을 누르면 열림 (js/penta.js). 시험판 nieun-kindle.html 을 옮김
   ㄴ 은 세로 막대(ㅣ)를 가로 판(ㅡ)에 세운 모양: 나무를 비벼 불을 피우는 도구. 불은 ㄴ 의 꺾인 곳에서 난다.
   1. 비비기: 좌우로 빠르게 문지르면 막대가 비벼지며 꺾인 곳이 달아오름(열기). 멈추면 식음.
      충분히 뜨거우면 꺾인 곳에서 옅은 연기가 피어오름
   2. 불씨: 연기가 날 만큼 뜨거운 채로 3초쯤 버티면 꺾인 곳에 작은 불씨(ㄴ)가 맺힘
   3. 입김: 화면을 눌렀다 떼면 한 번 부는 것. 불씨는 숨 쉬듯 커졌다 작아지는데, 그 박자(1초 남짓)에 맞춰 불면 밝아짐.
      너무 빨리 연달아 불면 불씨가 흩어져 약해지고, 뜸하면 식음. 불씨가 꺼지면 다시 비비기부터 (판이 따뜻해 조금 빨리 달아오름)
   4. 불붙음: 불씨가 살아나면 불꽃이 피어나 스스로 커짐 (가획 = 불의 세기). 다 크면 불을 피운 것.
      그 뒤로는 계속 탐. 누르면 불길이 확 일고, R 을 누르면 처음부터
   다른 화면에 영향 없게: 손짓·키·소리·그리기는 모두 불 화면(data-view="fire")일 때만. 화면을 나가면 소리도 바로 줄여 끔. */
(() => {
  const canvas = document.getElementById('fire');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live');
  const rulesEl = document.getElementById('fire-rules');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fireOn = () => document.body.dataset.view === 'fire';
  const en = () => document.documentElement.lang === 'en';

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const rand = Math.random;

  const HOT = 0.7;            // 이만큼 뜨거우면 연기가 짙어지고 불씨가 맺혀 감
  const TO_EMBER = 3;         // 뜨거운 채로 버텨야 하는 시간(s)
  const BEAT = [0.55, 1.5];   // 알맞은 입김 간격(s)
  const TOO_FAST = 0.35;      // 이보다 빨리 연달아 불면 불씨가 흩어짐

  // 안내 글 [한국어, 영어] — 화면 읽기 프로그램에만 알림 (화면에서는 왼쪽 설명 카드가 대신함)
  const TXT = {
    start: ['막대를 좌우로 빠르게 문질러 ㄴ 의 꺾인 곳을 달구세요', 'Rub the stick quickly left and right to heat the corner of ㄴ'],
    ember: ['꺾인 곳에 불씨가 맺혔습니다. 불씨가 숨 쉬는 박자에 맞춰 눌렀다 떼며 입김을 부세요',
      'An ember has formed at the corner. Tap in time with its breathing to blow on it'],
    scatter: ['너무 세게 불어 불씨가 흩어집니다', 'You blew too hard and the ember scatters'],
    out: ['불씨가 꺼졌습니다. 다시 비비세요 (판이 아직 따뜻합니다)', 'The ember went out. Rub again (the board is still warm)'],
    caught: ['불씨가 살아나 불이 붙었습니다', 'The ember came alive and caught fire'],
    lit: ['불을 피웠습니다. 누르면 불길이 확 일고, R 을 누르면 처음부터', 'You made fire. Tap to make it flare; press R to start over'],
    again: ['처음부터 다시 비빕니다', 'Starting over'],
  };
  const say = (k) => { if (live && fireOn()) live.textContent = TXT[k][en() ? 1 : 0]; };

  // 왼쪽 설명 카드: 지금 단계에 맞는 하나만 보임
  let ruleNow = '';
  function showRule(name) {
    if (!rulesEl || name === ruleNow) return;
    ruleNow = name;
    rulesEl.querySelectorAll('.rule').forEach((el) => el.classList.toggle('is-active', el.dataset.rule === name));
  }

  /* ---------- 색 (밝은/어두운 화면, js/theme.js) ---------- */
  let ink = '#0e0e0e', paper = '#ffffff';
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    ink = cs.getPropertyValue('--fg').trim() || ink;
    paper = cs.getPropertyValue('--bg').trim() || paper;
  }
  new MutationObserver(() => { readColors(); makeSprites(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- 캔버스: 큰 ㄴ (세로 막대 + 가로 판). 왼쪽 설명 칸 오른쪽의 빈 곳 가운데에 놓음 ---------- */
  let W = 0, H = 0, dpr = 1, S = 200, T = 18, cornerX = 0, cornerY = 0;
  const sprites = [];
  let spriteSize = 0;
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    readColors();
    let left = 0, top = 0;
    const panel = document.querySelector('.side-info[data-scene="fire"]');
    if (panel) {
      const r = panel.getBoundingClientRect();
      if (W > 700) left = r.right + 24;
      else {
        const tr = panel.querySelector('.tree-element');
        top = Math.max(r.bottom, tr ? tr.getBoundingClientRect().bottom : 0) + 24;
      }
    }
    const fw = Math.max(200, W - left);
    const fh = Math.max(200, H - top);
    S = Math.max(120, Math.min(fw, fh) * 0.36); // 큰 ㄴ 크기
    T = S * 0.085;                               // 획 굵기
    cornerX = left + fw / 2 - S * 0.55;          // 꺾인 곳 (판이 길어서 조금 왼쪽)
    cornerY = top + fh * 0.74;
    makeSprites();
  }

  function letterPath(c, n) {
    c.beginPath();
    if (n === 0) { // ㄴ
      c.moveTo(-0.34, -0.42); c.lineTo(-0.34, 0.36); c.lineTo(0.4, 0.36);
    } else { // ㄷ, ㅌ
      c.moveTo(0.4, -0.38); c.lineTo(-0.34, -0.38); c.lineTo(-0.34, 0.36); c.lineTo(0.4, 0.36);
      if (n === 2) { c.moveTo(-0.34, -0.01); c.lineTo(0.32, -0.01); }
    }
  }
  const LETTER_D = ['M-0.34 -0.42L-0.34 0.36L0.4 0.36', 'M0.4 -0.38L-0.34 -0.38L-0.34 0.36L0.4 0.36',
    'M0.4 -0.38L-0.34 -0.38L-0.34 0.36L0.4 0.36M-0.34 -0.01L0.32 -0.01'];
  // 작은 글자 그림 (크게 그려 두고 줄여 씀): 0 ㄴ, 1 ㄷ, 2 ㅌ
  function makeSprites() {
    const L = 64;
    spriteSize = Math.ceil(L * 1.5);
    for (let n = 0; n < 3; n++) {
      const s = sprites[n] || document.createElement('canvas');
      s.width = Math.ceil(spriteSize * dpr);
      s.height = Math.ceil(spriteSize * dpr);
      const c = s.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, spriteSize, spriteSize);
      c.translate(spriteSize / 2, spriteSize / 2);
      c.scale(L, L);
      c.lineWidth = 0.13;
      c.lineCap = 'butt';
      c.lineJoin = 'miter';
      c.strokeStyle = ink;
      letterPath(c, n);
      c.stroke();
      sprites[n] = s;
    }
  }

  let shot = []; // 이번 프레임에 그린 작은 글자들 (저장할 때 SVG 로 씀)
  // 작은 글자는 기울이지 않음: 획이 늘 수직·수평 (불꽃·불티·연기 모두)
  function drawLetter(n, x, y, size, alpha) {
    const k = size / 64;
    const half = (spriteSize * k) / 2;
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprites[n], x - half, y - half, half * 2, half * 2);
    shot.push({ n, x, y, size, alpha });
  }

  /* ---------- 소리 (처음 손을 댄 뒤에 켜짐). 공용 소리 엔진(js/audio.js)의 불 출구로 나가서,
     불 화면을 나가면 바로 줄어듦 ---------- */
  let ac = null, master = null;
  function audio() {
    if (!ac) {
      const HA = window.hangulAudio;
      const c = HA ? HA.ctx() : null;
      if (!c) return null;
      ac = c;
      master = HA.out('fire');
    } else {
      window.hangulAudio.ctx(); // 멈춰 있으면 깨움
    }
    return ac;
  }
  const soundOn = () => ac && fireOn() && !document.hidden;

  function noise(t0, dur, freq, amp, type = 'bandpass', freqTo = 0) {
    const n = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (rand() * 2 - 1) * Math.pow(1 - i / n, 1.5);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.value = amp;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }
  let lastScratch = 0;
  function scratch(k) { // 나무가 비벼지는 소리
    if (!soundOn()) return;
    const now = performance.now();
    if (now - lastScratch < 45) return;
    lastScratch = now;
    noise(ac.currentTime, 0.05, 900 + 600 * k, 0.05 + 0.1 * k);
  }
  const crackle = () => soundOn() && noise(ac.currentTime, 0.012 + rand() * 0.02, 2000 + rand() * 3000, 0.04 + rand() * 0.07);
  const breath = (k) => soundOn() && noise(ac.currentTime, 0.35, 300, 0.12 + 0.08 * k, 'bandpass', 900);
  const hiss = () => soundOn() && noise(ac.currentTime, 0.6, 1200, 0.12, 'bandpass', 400);
  const roar = () => {
    if (!soundOn()) return;
    noise(ac.currentTime, 2.0, 220, 0.7, 'lowpass');
    noise(ac.currentTime + 0.05, 1.0, 500, 0.25, 'bandpass', 2200);
  };

  /* ---------- 상태 ---------- */
  let stage = 'rub';    // rub(비비기) | ember(불씨 살리기) | flame(불이 커짐) | lit(피움)
  let heat = 0;         // 꺾인 곳의 열기 0 ~ 1
  let smoulder = 0;     // 불씨가 맺혀 가는 정도 0 ~ 1 (뜨거운 채로 버틴 시간)
  let ember = 0;        // 불씨의 세기 0 ~ 1
  let fire = 0;         // 불길의 세기 0 ~ 1.3
  let lean = 0;         // 비비는 동안 막대가 기우는 정도
  let stageAt = 0;
  let lastBreath = -1e9;
  let emberFlash = -1e9;   // 입김에 밝아진 때
  let emberScatter = -1e9; // 너무 세게 불어 흩어진 때

  function toStage(s, now) {
    stage = s;
    stageAt = now;
    showRule(s === 'rub' ? '비비기' : s === 'ember' ? '입김' : '가획');
  }

  function reset() {
    toStage('rub', performance.now());
    heat = 0;
    smoulder = 0;
    ember = 0;
    fire = 0;
    lean = 0;
    lastBreath = -1e9;
    rub = null;
    smokes.length = 0;
    sparks.length = 0;
    flames.length = 0;
    licks.length = 0;
  }

  /* ---------- 1. 비비기 ---------- */
  function rubBy(px, reversed) {
    if (stage !== 'rub') return;
    heat = Math.min(1, heat + px * 0.00055 + (reversed ? 0.05 : 0));
    scratch(heat);
  }

  /* ---------- 3. 입김 ---------- */
  function blow(now) {
    if (stage === 'lit' || stage === 'flame') { // 불이 붙은 뒤엔 불길이 확 일어남
      fire = Math.min(1.3, fire + 0.15);
      breath(1);
      return;
    }
    if (stage !== 'ember') return;
    const gap = (now - lastBreath) / 1000;
    lastBreath = now;
    breath(ember);
    if (gap < TOO_FAST) {
      // 너무 빨리 연달아 불면 불씨가 흩어짐
      ember = Math.max(0, ember - 0.2);
      emberScatter = now;
      for (let k = 0; k < 10; k++) addSpark(cornerX, cornerY - T, true, true);
      crackle();
      say('scatter');
    } else if (gap <= BEAT[1] || gap > 100) {
      // 알맞은 박자 (처음 한 번은 언제 불어도 됨)
      ember = Math.min(1, ember + (gap >= BEAT[0] || gap > 100 ? 0.2 : 0.08));
      emberFlash = now;
      for (let k = 0; k < 4; k++) addSpark(cornerX + T, cornerY - T, false, false);
    } else {
      // 너무 뜸했음: 조금만 살아남
      ember = Math.min(1, ember + 0.05);
      emberFlash = now;
    }
  }

  /* ---------- 손짓 (불 화면에서만) ---------- */
  let rub = null; // { id, x, dir, seg }
  canvas.addEventListener('pointerdown', (e) => {
    if (!fireOn() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    audio();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 이미 사라진 포인터 */ }
    rub = { id: e.pointerId, x: e.clientX, dir: 0, seg: 0 };
    blow(performance.now()); // 불씨가 있으면 누를 때마다 한 번 부는 것
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!rub || e.pointerId !== rub.id || !fireOn()) return;
    const dx = e.clientX - rub.x;
    rub.x = e.clientX;
    if (!dx) return;
    const dir = Math.sign(dx);
    rub.seg += Math.abs(dx);
    const reversed = rub.dir && dir !== rub.dir && rub.seg > 15;
    if (reversed) rub.seg = 0;
    rub.dir = dir;
    lean = Math.max(-1, Math.min(1, lean + dx * 0.02));
    rubBy(Math.abs(dx), reversed);
  });
  const release = (e) => { if (rub && e.pointerId === rub.id) rub = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // 키보드: 왼쪽·오른쪽 번갈아 = 비비기, Space·Enter = 입김, R = 처음부터 (Esc 는 원판으로, js/penta.js)
  let lastArrow = '';
  window.addEventListener('keydown', (e) => {
    if (!fireOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, dialog')) return; // 버튼 누르기는 그대로 둠
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      audio();
      lean = e.key === 'ArrowLeft' ? -1 : 1;
      rubBy(60, lastArrow && lastArrow !== e.key);
      lastArrow = e.key;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      audio();
      if (!e.repeat) blow(performance.now());
    } else if (e.key === 'r' || e.key === 'R') {
      reset();
      say('again');
    }
  });

  /* ---------- 연기·불티·불꽃 ---------- */
  const smokes = [];
  const sparks = [];
  const flames = [];
  function addSmoke(now, k) {
    smokes.push({
      x: cornerX + (rand() - 0.3) * T * 2, y: cornerY - T * 0.5, at: now,
      life: 1800 + rand() * 1200, vy: 28 + rand() * 30, sway: rand() * 6.28,
      size: S * (0.07 + rand() * 0.05), a: 0.12 + 0.2 * k,
    });
  }
  function addSpark(x, y, big, scatter) {
    const a = scatter ? rand() * 6.28 : -Math.PI / 2 + (rand() - 0.5) * 1.2;
    const sp = (scatter ? 120 : 60) + rand() * 120;
    sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, at: performance.now(), life: 400 + rand() * 400, len: big ? 1.6 : 1 });
  }
  /* 불꽃: 아래는 둥글고 위로 갈수록 혀처럼 갈라지며 뾰족해지는 모양.
     그 모양 안에서 ㄴ 들이 촘촘히 겹쳐 가며 솟구침: 아래에서 생겨나 위로 오르며 윤곽을 따라 좁아지고 끝에서 모임.
     절반쯤은 윤곽 가장자리를 따라 올라 불꽃의 외곽이 또렷하게 그려짐.
     진하기는 지금 있는 자리의 겹을 따름: 겉불(옅게) · 속불 · 불심(가장 진하게). 지금은 글자를 모두 ㄴ 으로 씀.
     불꽃은 막대 옆, 판 위에 섬: 작을 땐 꺾인 곳(불씨) 바로 옆에서 시작해 커질수록 막대에서 비켜남 */
  const licks = []; // 불꽃 안의 글자 { u: 가로 자리(-1~1), v0: 생겨난 높이, at, life, k: 크기 }
  function addLick(now) {
    const edge = rand() < 0.5;
    const u = edge ? (rand() < 0.5 ? -1 : 1) * (0.82 + rand() * 0.18) : (rand() * 2 - 1) * 0.85;
    const v0 = rand() * 0.6;
    licks.push({
      u, v0, at: now, life: (650 + rand() * 600) * (1 - 0.5 * v0),
      k: edge ? 0.8 + rand() * 0.3 : 0.75 + rand() * 0.6,
    });
  }
  function flameLayers(f) {
    const h = S * (0.3 + 1.05 * f); // 겉불 높이
    const r = S * (0.1 + 0.3 * f);  // 겉불 아래 둥근 반지름
    return [
      { h, r, a: 0.42, ph: 0 },                       // 겉불
      { h: h * 0.68, r: r * 0.68, a: 0.72, ph: 1.9 }, // 속불
      { h: h * 0.4, r: r * 0.4, a: 1, ph: 3.4 },      // 불심
    ];
  }
  // 불꽃 바닥 가운데: 판 위, 막대 옆 — 불꽃이 커질수록 막대에서 비켜나 겹치지 않음
  const flameBase = (f) => ({ x: cornerX + T * 0.9 + flameLayers(f)[0].r * 1.25, y: cornerY - T * 0.5 });
  // 바닥에서 위로 v(0~1) 올라간 곳의 [가운데가 흔들린 정도, 반폭]
  function flameWidth(L, v, t) {
    const k = 0.4; // 아래 둥근 부분이 차지하는 높이
    let w;
    if (v < k) {
      const u = (k - v) / k;
      w = L.r * Math.sqrt(Math.max(0, 1 - u * u));
    } else {
      w = L.r * Math.pow(1 - (v - k) / (1 - k), 1.2);
    }
    const sway = Math.sin(t * 2.3 + L.ph + v * 2.6) * L.r * 0.4 * v * v; // 위일수록 크게 흔들림
    const tongue = 1 + 0.32 * v * Math.sin(v * 11 - t * 7 + L.ph);     // 혀 모양 볼록이 위로 흘러감
    return [sway, Math.max(0, w * tongue)];
  }
  function drawFlame(now, f) {
    if (f < 0.02) return;
    const t = now / 1000;
    const b = flameBase(f);
    const layers = flameLayers(f);
    const outer = layers[0];
    const big = Math.min(Math.max(9, S * 0.055) * 1.8, Math.max(6, outer.r * 0.42)); // 불꽃이 작으면 글자도 작게
    for (let i = licks.length - 1; i >= 0; i--) {
      const p = licks[i];
      const tt = (now - p.at) / p.life;
      if (tt >= 1) { licks.splice(i, 1); continue; }
      const v = Math.min(1, p.v0 + (1.02 - p.v0) * Math.pow(tt, 1.3)); // 오를수록 빨라짐
      const [sw, w] = flameWidth(outer, v, t);
      const x = b.x + sw + p.u * w;
      const y = b.y - v * outer.h;
      // 지금 자리를 품은 가장 안쪽 겹의 진하기
      let L = outer;
      for (let j = 2; j >= 1; j--) {
        const vj = (b.y - y) / layers[j].h;
        if (vj < 0 || vj > 1) continue;
        const [swj, wj] = flameWidth(layers[j], vj, t);
        if (Math.abs(x - b.x - swj) < wj) { L = layers[j]; break; }
      }
      const fade = tt > 0.75 ? (1 - tt) / 0.25 : Math.min(1, tt * 8);
      drawLetter(0, x, y, big * p.k * (1 - 0.45 * v), L.a * fade); // 모두 ㄴ
    }
  }
  // 불꽃 끝에서 떨어져 나가 솟는 작은 글자 (불티처럼)
  function emitFlame(now, f) {
    const outer = flameLayers(f)[0];
    const b = flameBase(f);
    const [sw] = flameWidth(outer, 0.85, now / 1000);
    const speed = 60 + 120 * f;
    flames.push({
      n: 0, x: b.x + sw + (rand() - 0.5) * outer.r * 0.4, y: b.y - outer.h * 0.85,
      at: now, life: 500 + rand() * 500, speed,
      size: Math.max(9, S * 0.055) * (0.8 + rand() * 0.4), sway: rand() * 6.28,
    });
  }

  /* ---------- 매 프레임 (불 화면이 아니면 쉼: 사라지는 동안만 조금 더 그림) ---------- */
  let lastNow = performance.now();
  let onAt = -1e9;
  let smokeAcc = 0, flameAcc = 0, lickAcc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    if (fireOn()) onAt = now;
    else if (now - onAt > 1200) return;
    lean *= Math.exp(-dt * 6); // 손을 멈추면 막대가 바로 섬

    if (stage === 'rub') {
      heat = Math.max(0, heat - (0.22 + 0.3 * heat) * dt); // 멈추면 식음
      if (heat >= HOT) smoulder = Math.min(1, smoulder + dt / TO_EMBER);
      else smoulder = Math.max(0, smoulder - dt / (TO_EMBER * 1.5));
      if (smoulder >= 1) {
        toStage('ember', now);
        ember = 0.3;
        lastBreath = -1e9;
        for (let k = 0; k < 12; k++) addSpark(cornerX, cornerY - T, false, false);
        crackle();
        say('ember');
      }
    } else if (stage === 'ember') {
      heat = Math.max(0.3, heat - 0.1 * dt);
      // 입김으로 꽉 찼는지 먼저 봄 (식는 것을 먼저 빼면 0.999 에서 영영 안 붙음)
      if (ember >= 1) {
        toStage('flame', now);
        fire = 0.3;
        roar();
        say('caught');
      } else {
        ember = Math.max(0, ember - 0.07 * dt); // 가만두면 식음
        if (ember <= 0) {
          toStage('rub', now);
          heat = 0.45;   // 판이 아직 따뜻함
          smoulder = 0.2;
          hiss();
          say('out');
        }
      }
    } else if (stage === 'flame') {
      fire = Math.min(1.3, fire + 0.24 * dt); // 스스로 커짐
      if (fire >= 1.1) {
        toStage('lit', now);
        roar();
        say('lit');
      }
    } else if (stage === 'lit') {
      fire = Math.max(1.05, fire - 0.3 * dt); // 확 일었던 불길이 다시 가라앉음
    }

    // 연기: 뜨거울수록 많이 (불씨 단계에서는 가늘게)
    const smokeRate = stage === 'rub' ? Math.max(0, (heat - 0.35) * 14) + smoulder * 8
      : stage === 'ember' ? 3 + ember * 4 : 0;
    smokeAcc += smokeRate * dt;
    while (smokeAcc >= 1) { smokeAcc -= 1; addSmoke(now, stage === 'rub' ? heat : 0.6); }
    // 불꽃의 세기: 불씨가 거의 살아났을 때 작게 날름, 불이 붙으면 불길
    const f = stage === 'ember' ? clamp01((ember - 0.45) / 0.55) * 0.18
      : stage === 'flame' || stage === 'lit' ? fire : 0;
    const flameRate = f > 0.25 ? 1.5 + 6 * f : 0; // 끝에서 떨어져 나가는 글자
    flameAcc += flameRate * dt;
    while (flameAcc >= 1) { flameAcc -= 1; emitFlame(now, f); }
    lickAcc += (f > 0.02 ? 30 + 460 * f : 0) * dt;   // 불꽃 안에서 겹쳐 솟는 글자
    while (lickAcc >= 1) { lickAcc -= 1; addLick(now); }
    if (f <= 0.02) licks.length = 0;
    if ((stage === 'flame' || stage === 'lit') && rand() < fire * 0.3) crackle();

    shot = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = ink;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';

    // 연기: 옅은 작은 ㄴ 이 천천히 피어오르며 커지고 흐려짐
    for (let i = smokes.length - 1; i >= 0; i--) {
      const s = smokes[i];
      const t = (now - s.at) / s.life;
      if (t >= 1) { smokes.splice(i, 1); continue; }
      const age = (now - s.at) / 1000;
      const x = s.x + Math.sin(s.sway + age * 1.6) * S * 0.08 * t;
      const y = s.y - s.vy * age;
      drawLetter(0, x, y, s.size * (1 + 1.4 * t), s.a * (1 - t));
    }

    // 큰 ㄴ: 가로 판(ㅡ)은 그대로, 세로 막대(ㅣ)는 비비는 쪽으로 살짝 기울고 뜨거우면 잘게 떨림
    const jitter = !reduce && stage === 'rub' ? (rand() - 0.5) * T * 0.4 * heat : 0;
    ctx.globalAlpha = 1;
    ctx.lineWidth = T;
    ctx.beginPath();
    ctx.moveTo(cornerX - T / 2, cornerY);
    ctx.lineTo(cornerX + S * 1.15, cornerY); // 판은 길게: 불꽃이 막대 옆 판 위에 섬
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cornerX + lean * S * 0.08 + jitter, cornerY - S);
    ctx.lineTo(cornerX, cornerY + T / 2);
    ctx.stroke();

    // 꺾인 곳의 열기: 달아오를수록 둘레에 짧은 열 자국이 떨림
    if (stage === 'rub' && heat > 0.15) {
      const k = clamp01((heat - 0.15) / 0.85);
      ctx.lineWidth = Math.max(1, T * 0.18);
      ctx.globalAlpha = 0.15 + 0.5 * k;
      for (let j = 0; j < 5; j++) {
        const a = -Math.PI * (0.15 + 0.7 * (j / 4)) + (rand() - 0.5) * 0.2;
        const r0 = T * (1.1 + 0.3 * rand());
        const r1 = r0 + T * (0.4 + 1.2 * k);
        ctx.beginPath();
        ctx.moveTo(cornerX + Math.cos(a) * r0, cornerY + Math.sin(a) * r0);
        ctx.lineTo(cornerX + Math.cos(a) * r1, cornerY + Math.sin(a) * r1);
        ctx.stroke();
      }
    }

    // 불씨: 꺾인 곳의 작은 ㄴ. 숨 쉬듯 커졌다 작아짐 — 이 박자에 맞춰 불면 됨
    if (stage === 'ember' || (stage === 'rub' && now - stageAt < 600 && ember > 0)) {
      const pulse = 0.5 + 0.5 * Math.sin(((now - stageAt) / 1000) * Math.PI * 2 * 0.9);
      const ft = now - emberFlash;
      const flash = ft < 400 ? 1 - ft / 400 : 0;
      const st = now - emberScatter;
      const shake = st < 400 && !reduce ? (rand() - 0.5) * T * (1 - st / 400) : 0;
      const size = S * (0.16 + 0.12 * ember) * (1 + 0.12 * pulse + 0.3 * flash);
      drawLetter(0, cornerX + T * 0.9 + shake, cornerY - size * 0.45, size, Math.min(1, 0.35 + 0.6 * ember * (0.75 + 0.25 * pulse) + 0.2 * flash));
    }

    // 불꽃과 끝에서 떨어져 솟는 글자
    drawFlame(now, f);
    for (let i = flames.length - 1; i >= 0; i--) {
      const q = flames[i];
      const t = (now - q.at) / q.life;
      if (t >= 1) { flames.splice(i, 1); continue; }
      const age = (now - q.at) / 1000;
      const x = q.x + Math.sin(q.sway + age * 7) * S * 0.05 * t;
      const y = q.y - q.speed * age;
      drawLetter(q.n, x, y, q.size * (1 - 0.6 * t), (1 - t) * 0.95);
    }

    // 불티
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, T * 0.15);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const q = sparks[i];
      const t = (now - q.at) / q.life;
      if (t >= 1) { sparks.splice(i, 1); continue; }
      const age = (now - q.at) / 1000;
      const x = q.x + q.vx * age;
      const y = q.y + q.vy * age + 60 * age * age;
      ctx.globalAlpha = 0.9 * (1 - t);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - q.vx * 0.03 * q.len, y - q.vy * 0.03 * q.len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 저장: 지금 화면의 ㄴ · 불꽃 · 연기 글자들을 SVG 로 ---------- */
  function fireSVG() {
    const f = (x) => +x.toFixed(2);
    const out = shot.map((q) =>
      `  <path transform="translate(${f(q.x)} ${f(q.y)}) scale(${f(q.size)})" d="${LETTER_D[q.n]}" stroke-width="0.13" stroke-opacity="${f(q.alpha)}"/>`);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}" width="${Math.round(W * 2)}" height="${Math.round(H * 2)}">`,
      `  <title>ㄴ 불 지피기</title>`,
      `  <rect width="${Math.round(W)}" height="${Math.round(H)}" fill="${paper}"/>`,
      `  <g fill="none" stroke="${ink}" stroke-linecap="butt" stroke-linejoin="miter">`,
      `  <path d="M${f(cornerX - T / 2)} ${f(cornerY)}H${f(cornerX + S * 1.15)}M${f(cornerX + lean * S * 0.08)} ${f(cornerY - S)}L${f(cornerX)} ${f(cornerY + T / 2)}" stroke-width="${f(T)}"/>`,
      ...out,
      `  </g>`,
      `</svg>`,
    ].join('\n');
  }
  document.getElementById('save-svg')?.addEventListener('click', () => {
    if (!fireOn() || !window.saveImage) return;
    window.saveImage(fireSVG(), 'ㄴ불', en() ? 'Fire of ㄴ' : 'ㄴ 불 지피기');
  });

  /* ---------- 원판(js/penta.js)과 주고받는 것 ---------- */
  window.hangulFire = {
    // 들어갈 때 · 나온 뒤 화면이 다 사라지고 나서: 처음 상태로
    reset() { reset(); },
    // 불 화면이 열림 → 자리를 다시 맞추고 첫 안내
    land() {
      layout();
      setTimeout(() => say('start'), 600);
    },
  };

  /* ---------- 시작 ---------- */
  layout();
  reset();
  requestAnimationFrame(frame);
  if (document.fonts) document.fonts.ready.then(layout);
  document.addEventListener('langchange', layout);
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150); });
})();

/* ㅁ 흙더미 (土 · 쌓임 · 무너짐 · 나눔) — 원판의 ㅁ 칸을 누르면 열림 (js/penta.js)
   흙이나 모래는 쌓이다가 한계를 넘으면 무너지고, 그 무너짐이 옆으로 번져 산사태가 된다 (모래더미 모형).
   · 왼쪽 설명 칸과 오른쪽 위 음양 버튼 자리를 뺀 나머지를 ㅁ 이 흙처럼 가득 채움.
     획 수가 곧 무게: ㅁ(0) → ㅂ(1) → ㅍ(2) → ㅃ(3), 무거울수록 진함
   · 쌓기: 칸을 누르면 획 하나, 문지르면 지나간 칸마다 획 하나, 꾹 누르고 있으면 계속 부어짐
   · 무너짐: ㅃ 가 한 번 더 받으면 무너짐 — 그 칸은 ㅁ 으로, 획 넷은 위·아래·왼·오른 칸에 하나씩.
     받은 칸도 넘치면 또 무너져 사태가 번짐. 땅 밖으로 넘어간 획은 사라짐
   · (지금 꺼 둠, QUAKE_ON) 한 번의 사태가 네 가장자리에 모두 닿으면 땅 전체가 흔들리고(끝),
     흙이 반쯤 가라앉아 새 판
   · 키보드: 방향키로 칸 옮기기, Space·Enter 로 얹기(누르고 있으면 부어짐), R 새 땅. Esc 는 원판으로 (js/penta.js) */
(() => {
  const canvas = document.getElementById('earth');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live');
  const rulesEl = document.getElementById('earth-rules');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const earthOn = () => document.body.dataset.view === 'earth';
  const en = () => document.documentElement.lang === 'en';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = Math.random;

  // ㅁ ㅂ ㅍ ㅃ 의 진하기 — 무거울수록 진함
  const TONE = [0.26, 0.44, 0.62, 0.82];
  const POP = 420;    // 획을 받은 칸이 진하게 톡 튀었다 돌아오는 시간(ms)
  const FLASH = 1100; // 무너진 칸이 진하게 남는 시간(ms)
  const POUR = 240;   // 꾹 누르고 있을 때 획이 하나씩 부어지는 간격(ms)
  // 끝장면(네 가장자리에 닿으면 땅 전체가 흔들림)은 지금 꺼 둠. 코드는 그대로 — true 로 바꾸면 다시 켜짐
  // (다시 켤 때는 index.html 의 '흙 쌓기' 설명·캔버스 aria-label, js/lang.js 의 영어 설명에 목표 문장도 되살릴 것)
  const QUAKE_ON = false;

  // 안내 글 [한국어, 영어]
  const T = {
    start: ['칸을 누르거나 문질러 흙에 획을 얹어 보세요 · 꾹 누르고 있으면 계속 부어집니다',
      'Tap or rub the cells to add strokes to the soil · hold to keep pouring'],
    first: ['무너진 흙은 이웃에게 획을 나눠 줍니다 · 한 번의 무너짐을 네 가장자리까지 번지게 해 보세요',
      'Collapsing soil shares its strokes with its neighbours · make one collapse reach all four edges'],
    firstFree: ['무너진 흙은 이웃에게 획을 나눠 줍니다 · 받은 칸도 넘치면 사태가 번집니다',
      'Collapsing soil shares its strokes with its neighbours · if they overflow, the slide spreads'],
    three: ['가장자리 셋에 닿았습니다 · 하나만 더', 'Three edges reached · one more'],
    quake: [(n) => `${n}칸이 한꺼번에 무너져 땅 전체가 흔들립니다`, (n) => `${n} cells collapsed at once — the whole ground shakes`],
    settled: ['흙이 가라앉았습니다 · 다시 쌓아 보세요', 'The soil has settled · pile it up again'],
    fresh: ['새 땅입니다', 'Fresh ground'],
    fell: [(n) => `${n}칸이 무너졌습니다`, (n) => `${n} cells collapsed`],
    all: ['. 네 가장자리에 모두 닿아 땅 전체가 흔들립니다', '. It reached all four edges and the whole ground shakes'],
  };
  const t = (k) => T[k][en() ? 1 : 0];

  /* ---------- 색 (밝은/어두운 화면, js/theme.js) ---------- */
  let FG = '#0e0e0e', BG = '#ffffff';
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    FG = cs.getPropertyValue('--fg').trim() || FG;
    BG = cs.getPropertyValue('--bg').trim() || BG;
  }
  new MutationObserver(() => { readColors(); makeSprites(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---------- 화면과 땅 ---------- */
  let W = 0, H = 0, dpr = 1, cell = 26, cols = 0, rows = 0, ox = 0, oy = 0;
  let v = new Int8Array(0);        // 칸마다 획 수 0~3 (4 이상이면 무너짐)
  let flash = new Float64Array(0); // 무너진 때
  let pop = new Float64Array(0);   // 획을 받은 때
  let touched = new Uint8Array(0); // 손(마우스·손가락·키보드)이 지나간 칸 → 굵은 획 (새 땅(R·다시 들어옴)이나 끝장면에서 가라앉을 때까지 남음)
  const sprites = [[], []];        // [가는 획, 굵은 획][ㅁ ㅂ ㅍ ㅃ]
  let spriteSize = 0;
  let kc = 0;                      // 키보드 칸
  let kbdAt = -1e9;                // 키보드를 마지막으로 쓴 때 (칸 테두리 보임)

  // 처음 땅: 옅은 ㅁ·ㅂ 에 무거운 칸이 드문드문 (평균 획 1.75 정도) — 쌓아 갈수록 진해짐
  function randomSoil() {
    const r = rand();
    return r < 0.15 ? 0 : r < 0.5 ? 1 : r < 0.85 ? 2 : 3;
  }
  function newSoil() {
    v = new Int8Array(cols * rows).map(randomSoil);
    flash = new Float64Array(cols * rows).fill(-1e9);
    pop = new Float64Array(cols * rows).fill(-1e9);
    touched = new Uint8Array(cols * rows);
  }

  // 땅의 자리: 왼쪽 설명 칸(돌아가기·저장 버튼 포함)을 뺀 오른쪽 전부를 위에서 아래까지 칸으로 채움.
  // 오른쪽 위 음양 버튼 자리는 칸을 비워 둠 (홈). 좁은 화면은 설명 아래부터.
  let notchC = 1e9, notchR = 0; // 홈: 이 열부터 오른쪽, 이 줄보다 위는 칸이 없음
  const isHole = (c, r) => c >= notchC && r < notchR;
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    const edge = Math.max(20, Math.min(W * 0.01042, H * 0.01852));
    let left = 0, top = 0;
    const panel = document.querySelector('.side-info[data-scene="earth"]');
    if (panel) {
      const r = panel.getBoundingClientRect();
      // 설명 칸 폭(= 왼쪽 위 버튼 줄 ← 저장 ‹ › 의 오른쪽 끝)은 그대로 두고, 그 바로 오른쪽부터 채움
      if (W > 700) left = r.right + edge;
      else {
        const tr = panel.querySelector('.tree-element');
        top = Math.max(r.bottom, tr ? tr.getBoundingClientRect().bottom : 0) + edge;
      }
    }
    const fw = Math.max(120, W - left);
    const fh = Math.max(120, H - top);
    cell = clamp(Math.min(fw, fh) / 40, 14, 24);
    const c = Math.max(6, Math.floor(fw / cell));
    const r = Math.max(6, Math.floor(fh / cell));
    if (c !== cols || r !== rows) {
      cols = c;
      rows = r;
      newSoil();
      avals.length = 0;
      kc = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    }
    ox = Math.round(left + (fw - cols * cell) / 2);
    oy = Math.round(top + (fh - rows * cell) / 2);

    // 홈: 음양 버튼에서 실제로 보이는 부분(해·달 + 양/음 글자 + 모음 획) 둘레만 칸 단위로.
    // 버튼 틀 전체는 안쪽 여백이 커서 쓰지 않음
    notchC = 1e9; notchR = 0;
    let L = Infinity, B = -Infinity;
    for (const sel of ['.theme-toggle .pol-badge', '.theme-toggle .yy-bar']) {
      const el = document.querySelector(sel);
      const b = el && el.getBoundingClientRect();
      if (b && (b.width || b.height)) { L = Math.min(L, b.left); B = Math.max(B, b.bottom); }
    }
    if (L < Infinity && B > oy) {
      const pad = cell * 0.2;
      notchC = clamp(Math.floor((L - pad - ox) / cell), 1, cols);
      notchR = clamp(Math.ceil((B + pad - oy) / cell), 0, rows - 1);
    }
    makeSprites();
  }

  // 글자 모양 (가운데 (0,0), 크기 1) — 가는 선, 각진 끝. [x0,y0,x1,y1,...] 꺾은선들
  const bieup = (x0, x1) => [[x0, -0.44, x0, 0.38, x1, 0.38, x1, -0.44], [x0, -0.02, x1, -0.02]];
  const SHAPES = [
    [[-0.36, -0.36, 0.36, -0.36, 0.36, 0.36, -0.36, 0.36, -0.36, -0.36]], // ㅁ (닫힌 네모)
    bieup(-0.34, 0.34), // ㅂ
    [[-0.44, -0.36, 0.44, -0.36], [-0.44, 0.36, 0.44, 0.36], [-0.17, -0.36, -0.17, 0.36], [0.17, -0.36, 0.17, 0.36]], // ㅍ
    [...bieup(-0.46, -0.07), ...bieup(0.07, 0.46)], // ㅃ
  ];
  function letterPath(c, n) {
    c.beginPath();
    for (const p of SHAPES[n]) {
      c.moveTo(p[0], p[1]);
      for (let k = 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]);
    }
    if (n === 0) c.closePath();
  }
  const GLYPH = 0.58; // 칸 대비 글자 크기 (칸이 작아진 만큼 조금 크게 써서 빼곡하게)
  // 획 굵기: 손이 닿지 않은 칸은 가늘게, 손이 지나간 칸은 굵게 → 문지른 자리가 또렷이 드러남
  const strokeW = (bold) => bold ? Math.max(2.6, cell * GLYPH * 0.2) : Math.max(1, cell * GLYPH * 0.075);
  function makeSprites() {
    const L = cell * GLYPH;
    spriteSize = Math.ceil(L * 1.5);
    for (let w = 0; w < 2; w++) {
      for (let n = 0; n < 4; n++) {
        const s = sprites[w][n] || document.createElement('canvas');
        s.width = Math.ceil(spriteSize * dpr);
        s.height = Math.ceil(spriteSize * dpr);
        const c = s.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, spriteSize, spriteSize);
        c.translate(spriteSize / 2, spriteSize / 2);
        c.scale(L, L);
        c.lineWidth = strokeW(w) / L;
        c.lineCap = 'butt';
        c.lineJoin = 'miter';
        c.strokeStyle = FG;
        letterPath(c, n);
        c.stroke();
        sprites[w][n] = s;
      }
    }
  }

  const cellAt = (x, y) => {
    const c = Math.floor((x - ox) / cell);
    const r = Math.floor((y - oy) / cell);
    return c >= 0 && c < cols && r >= 0 && r < rows && !isHole(c, r) ? r * cols + c : -1;
  };

  /* ---------- 설명 · 안내 ---------- */
  let ruleNow = '', ruleAt = 0;
  function showRule(name, force) {
    if (!rulesEl || name === ruleNow) return;
    const now = performance.now();
    if (!force && now - ruleAt < 2600) return; // 너무 자주 바뀌지 않게
    ruleNow = name;
    ruleAt = now;
    rulesEl.querySelectorAll('.rule').forEach((el) => el.classList.toggle('is-active', el.dataset.rule === name));
  }
  // 안내는 화면에 띄우지 않고 화면 읽기 프로그램에만 알림 (화면에서는 왼쪽 설명 카드가 대신함)
  function hint(text) {
    if (live && earthOn()) live.textContent = text;
  }
  let seenAval = false;
  let hinted3 = false;

  /* ---------- 소리 (처음 손을 댄 뒤에 켜짐) ---------- */
  // 공용 소리 엔진(js/audio.js)의 흙 출구로 나감 → 흙 화면을 나가면 땅 울림도 바로 줄어듦. 없으면 소리만 안 남
  let ac = null, dest = null;
  function audio() {
    const HA = window.hangulAudio;
    const c = HA ? HA.ctx() : null; // 멈춰 있으면 깨움
    if (c && !ac) { ac = c; dest = HA.out('earth'); }
    return ac;
  }
  /* 흙 소리: 악기음·일정한 높이의 소리 없이, 파형을 한 샘플씩 직접 그려 만듦.
     - 흙알: 1~4ms 짜리 아주 작은 부딪힘 수백 개. 크기가 제멋대로(작은 것이 대부분, 가끔 큰 것)이고
             불규칙하게 몰렸다 흩어져서 사그락·사르륵 하는 자연스러운 결이 됨 (모래·흙을 붓는 소리의 원리)
     - 흙더미: 흰 잡음을 누적한 브라운 잡음 — 높은 음이 거의 없는 묵직한 '푹'. 무게가 땅에 먹히듯 금방 죽음 */
  // 버퍼 하나를 그려서 걸러 내보냄
  function play(t, dur, draw, { lp = 4000, hp = 80, amp = 1 } = {}) {
    const sr = ac.sampleRate;
    const n = Math.max(1, Math.floor(sr * dur));
    const buf = ac.createBuffer(1, n, sr);
    draw(buf.getChannelData(0), sr);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const lo = ac.createBiquadFilter();
    lo.type = 'lowpass'; lo.frequency.value = lp; lo.Q.value = 0.5;
    const hi = ac.createBiquadFilter();
    hi.type = 'highpass'; hi.frequency.value = hp; hi.Q.value = 0.5;
    const g = ac.createGain();
    g.gain.value = amp;
    src.connect(hi); hi.connect(lo); lo.connect(g); g.connect(dest);
    src.start(t);
  }
  // 흙알 부스러기 그리기: span 초 동안 count 개, 앞쪽에 몰리고 뒤로 갈수록 드문드문
  function drawGrains(d, sr, count, span, at = 0) {
    for (let k = 0; k < count; k++) {
      const u = Math.pow(rand(), 1.6);
      const i0 = Math.floor((at + u * span) * sr);
      const a = Math.pow(rand(), 3) * (1 - 0.7 * u);        // 대부분 작고 가끔 큼
      const L = Math.floor(sr * (0.0008 + rand() * 0.0035)); // 1~4ms
      const tau = L / 4;
      let b = 0;
      const sm = 0.3 + rand() * 0.6; // 알갱이마다 결(밝기)이 다름
      for (let i = 0; i < L && i0 + i < d.length; i++) {
        b += sm * ((rand() * 2 - 1) - b);
        d[i0 + i] += b * a * Math.exp(-i / tau);
      }
    }
  }
  // 흙더미 그리기: 브라운 잡음이 짧게 부풀었다 무게에 눌려 꺼짐
  function drawLump(d, sr, dur, at = 0, amp = 1) {
    const i0 = Math.floor(at * sr);
    const n = Math.floor(dur * sr);
    const atk = sr * 0.008;
    let b = 0;
    for (let i = 0; i < n && i0 + i < d.length; i++) {
      b = (b + 0.04 * (rand() * 2 - 1)) / 1.04;
      const env = Math.min(1, i / atk) * Math.exp(-i / (n / 4));
      d[i0 + i] += b * 6 * amp * env;
    }
  }
  function tap() { // 획 하나를 얹음: 흙 한 줌을 살며시 놓음 — 작은 '푹' + 흙알 몇 개 사그락
    if (!ac) return;
    play(ac.currentTime, 0.15, (d, sr) => {
      drawLump(d, sr, 0.1, 0, 0.5);
      drawGrains(d, sr, 25, 0.08, 0.004);
    }, { lp: 3200, hp: 90, amp: 0.35 });
  }
  let lastThud = 0;
  function thud(n) { // 무너짐: 많이 무너질수록 크고 길게 — 흙더미가 '푹' 내려앉고 부스러기가 '사르륵' 흘러내림
    if (!ac) return;
    const now = performance.now();
    if (now - lastThud < 55) return;
    lastThud = now;
    const k = Math.min(1, Math.sqrt(n) / 6);
    const span = 0.15 + 0.35 * k;
    play(ac.currentTime, span + 0.1, (d, sr) => {
      drawLump(d, sr, 0.15 + 0.12 * k, 0, 0.7 + 0.5 * k);
      drawGrains(d, sr, Math.round(60 + 240 * k), span, 0.005);
    }, { lp: 2600 - 600 * k, hp: 60, amp: 0.4 + 0.25 * k });
  }
  function rumble() { // 땅 전체가 흔들림: 깊은 땅울림 + 곳곳에서 흙더미가 차례로 무너져 흘러내림
    if (!ac) return;
    const dur = 2.6;
    play(ac.currentTime, dur, (d, sr) => {
      // 깊은 땅울림: 아주 낮은 브라운 잡음이 천천히 커졌다가 잦아듦
      let b = 0;
      const n = Math.floor(dur * sr);
      for (let i = 0; i < n; i++) {
        b = (b + 0.02 * (rand() * 2 - 1)) / 1.02;
        const x = i / n;
        d[i] += b * 9 * Math.min(1, x / 0.08) * Math.pow(1 - x, 1.5);
      }
      for (let j = 0; j < 7; j++) { // 여기저기서 흙더미가 내려앉음
        const at = 0.1 + rand() * 1.6;
        drawLump(d, sr, 0.22, at, 0.6 + rand() * 0.5);
        drawGrains(d, sr, 120, 0.45, at + 0.01);
      }
    }, { lp: 2200, hp: 30, amp: 0.5 });
  }

  /* ---------- 쌓기와 무너짐 ----------
     사태는 여러 개가 동시에 번질 수 있음. 새로 넘친 칸마다 따로 사태가 시작되고,
     가장자리는 사태마다 따로 셈 — 목표는 "한 사태"가 네 가장자리에 닿기 */
  const avals = [];     // { frontier, pending, cells, edges, gen, nextAt }
  let quakeAt = -1e9;
  let quaking = false;
  let quakeTimer = 0;
  const edgeCount = (e) => (e.t ? 1 : 0) + (e.b ? 1 : 0) + (e.l ? 1 : 0) + (e.r ? 1 : 0);

  function addGrain(i) {
    if (i < 0 || quaking) return;
    const now = performance.now();
    v[i]++;
    pop[i] = now;
    touched[i] = 1;
    tap();
    if (v[i] === 3) showRule('병서');
    else if (v[i] < 3) showRule('가획');
    if (v[i] >= 4 && !avals.some((a) => a.pending.has(i))) {
      avals.push({
        frontier: [i], pending: new Set([i]), cells: new Set(),
        edges: { t: 0, b: 0, l: 0, r: 0 }, gen: 0, nextAt: now + 60,
      });
    }
  }

  // 한 걸음: 그 사태에서 지금 넘친 칸들이 한꺼번에 무너지고, 받은 칸 가운데 넘친 칸이 다음 걸음에 무너짐
  function step(a, now) {
    const next = [];
    const seen = new Set();
    let count = 0;
    for (const i of a.frontier) {
      if (v[i] < 4) continue; // 다른 사태가 먼저 무너뜨림
      v[i] -= 4;
      flash[i] = now;
      a.cells.add(i);
      count++;
      const c = i % cols;
      const r = (i - c) / cols;
      const give = (cc, rr, edge) => {
        // 땅 밖(음양 버튼 자리의 홈 포함)으로 넘어간 획은 사라짐 — 홈 위로 넘으면 위쪽, 홈 오른쪽으로 넘으면 오른쪽 가장자리
        if (cc < 0 || cc >= cols || rr < 0 || rr >= rows || isHole(cc, rr)) { if (!a.edges[edge]) a.edges[edge] = now; return; }
        const j = rr * cols + cc;
        v[j]++;
        if (v[j] >= 4 && !seen.has(j)) { seen.add(j); next.push(j); }
      };
      give(c, r - 1, 't');
      give(c, r + 1, 'b');
      give(c - 1, r, 'l');
      give(c + 1, r, 'r');
      if (v[i] >= 4 && !seen.has(i)) { seen.add(i); next.push(i); }
    }
    if (count) thud(count);
    a.frontier = next;
    a.pending = seen;
    a.gen++;
    a.nextAt = now + (reduce ? 8 : Math.max(18, 46 - a.gen * 0.25)); // 큰 사태일수록 조금씩 빨라짐
  }

  function endAvalanche(a, now) {
    avals.splice(avals.indexOf(a), 1);
    const n = a.cells.size;
    const ec = edgeCount(a.edges);
    const all = QUAKE_ON && ec === 4;
    if (n >= 3) showRule('무너짐', !seenAval);
    if (!seenAval && n >= 1) {
      seenAval = true;
      hint(QUAKE_ON ? t('first') : t('firstFree'), 6000);
    } else if (QUAKE_ON && ec === 3 && !hinted3) {
      hinted3 = true;
      hint(t('three'), 3200);
    }
    if (live && (n >= 5 || all)) live.textContent = t('fell')(n) + (all ? t('all') : '');
    if (all && !quaking) quake(now, n);
  }

  // 끝: 땅 전체가 흔들리고, 가운데부터 바깥으로 진하게 물결친 뒤 흙이 반쯤 가라앉아 새 판
  function quake(now, n) {
    quaking = true;
    quakeAt = now + 300;
    rumble();
    showRule('모임', true);
    hint(t('quake')(n), 3600);
    const cx = cols / 2, cy = rows / 2;
    for (let i = 0; i < v.length; i++) {
      const c = i % cols;
      const r = (i - c) / cols;
      flash[i] = quakeAt + Math.hypot(c - cx, r - cy) * 22;
    }
    quakeTimer = setTimeout(() => {
      const tt = performance.now();
      for (let i = 0; i < v.length; i++) {
        v[i] = Math.floor(v[i] / 2);
        pop[i] = tt + rand() * 400;
        touched[i] = 0; // 가라앉은 새 판: 손 자국도 지워짐
      }
      settle();
      hinted3 = false;
      if (earthOn()) hint(t('settled'), 3600);
    }, 2600);
  }
  function settle() {
    avals.length = 0;
    quaking = false;
  }

  /* ---------- 손짓: 누르기 · 문지르기 · 꾹 누르기 ---------- */
  let press = null; // { id, cell, x, y, lastAt }
  canvas.addEventListener('pointerdown', (e) => {
    if (!earthOn() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    audio();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 이미 사라진 포인터 */ }
    const i = cellAt(e.clientX, e.clientY);
    press = { id: e.pointerId, cell: i, x: e.clientX, y: e.clientY, lastAt: performance.now() };
    kbdAt = -1e9;
    addGrain(i);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    // 빠르게 문질러도 지나간 칸을 빠뜨리지 않도록 촘촘히 따라감
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (cell / 3)));
    for (let k = 1; k <= steps; k++) {
      const i = cellAt(press.x + (dx * k) / steps, press.y + (dy * k) / steps);
      if (i !== press.cell) {
        press.cell = i;
        press.lastAt = performance.now();
        addGrain(i);
      }
    }
    press.x = e.clientX;
    press.y = e.clientY;
  });
  const release = (e) => { if (press && e.pointerId === press.id) press = null; };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // 키보드: 방향키로 칸을 옮기고 Space·Enter 로 얹음 (누르고 있으면 부어짐)
  window.addEventListener('keydown', (e) => {
    if (!earthOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, dialog')) return;
    const k = e.key;
    if (k === 'r' || k === 'R') { reset(); hint(t('fresh')); return; }
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (mv) {
      e.preventDefault();
      const c = clamp((kc % cols) + mv[0], 0, cols - 1);
      const r = clamp(Math.floor(kc / cols) + mv[1], 0, rows - 1);
      if (!isHole(c, r)) kc = r * cols + c; // 음양 버튼 자리의 홈으로는 못 들어감
      kbdAt = performance.now();
      if (press && press.id === 'key') { press.cell = kc; press.lastAt = kbdAt; addGrain(kc); }
      return;
    }
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      audio();
      kbdAt = performance.now();
      press = { id: 'key', key: k, cell: kc, x: 0, y: 0, lastAt: kbdAt };
      addGrain(kc);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (press && press.id === 'key' && e.key === press.key) press = null;
  });

  /* ---------- 그리기 ---------- */
  let onAt = -1e9;
  function frame(now) {
    requestAnimationFrame(frame);
    if (earthOn()) onAt = now;
    else if (now - onAt > 1200) return; // 원판에 있을 땐 쉼 (땅이 스르르 사라지는 동안은 계속 그림)
    if (press && !quaking && press.cell >= 0 && now - press.lastAt >= POUR) {
      press.lastAt = now;
      addGrain(press.cell);
    }
    for (const a of avals.slice()) {
      if (now >= a.nextAt) step(a, now);
      if (!a.frontier.length) endAvalanche(a, now);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const qt = now - quakeAt;
    const shaking = qt > 0 && qt < 2200;
    const qk = shaking ? Math.pow(1 - qt / 2200, 1.5) : 0;
    const half = spriteSize / 2;
    for (let i = 0; i < v.length; i++) {
      const c = i % cols;
      const r = (i - c) / cols;
      if (isHole(c, r)) continue;
      let x = ox + (c + 0.5) * cell;
      let y = oy + (r + 0.5) * cell;
      let a = TONE[Math.min(3, v[i])];
      let s = 1;
      // 무너진 칸: 진하게 부풀었다가 제 진하기로 + 부서지듯 떨림
      const ft = now - flash[i];
      if (ft >= 0 && ft < FLASH) {
        const k = 1 - ft / FLASH;
        a = lerp(a, 1, Math.min(1, k * 1.6));
        s = 1 + 0.28 * k * k;
        if (!reduce) {
          x += (rand() - 0.5) * cell * 0.1 * k;
          y += (rand() - 0.5) * cell * 0.1 * k;
        }
      }
      // 획을 받은 칸: 진하게 톡 튀어 올랐다가 제 진하기로
      const pt = now - pop[i];
      if (pt >= 0 && pt < POP) {
        const k = 1 - pt / POP;
        a = lerp(a, 1, k);
        s *= 1 + 0.55 * k * k;
      }
      if (shaking && !reduce) {
        x += (rand() - 0.5) * cell * 0.25 * qk;
        y += (rand() - 0.5) * cell * 0.25 * qk;
      }
      ctx.globalAlpha = a;
      const sz = spriteSize * s;
      ctx.drawImage(sprites[touched[i]][Math.min(3, v[i])],x - half * s, y - half * s, sz, sz);
    }

    // 키보드 칸
    if (now - kbdAt < 4000 && kc >= 0 && kc < v.length) {
      const c = kc % cols, r = (kc - c) / cols;
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = FG;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 저장: 지금 땅의 글자들을 SVG 로 ---------- */
  function soilSVG() {
    const f = (x) => +x.toFixed(2);
    const L = cell * GLYPH;
    const d = SHAPES.map((sh) => sh.map((p) => 'M' + p.map((q, k) => (k === 2 ? 'L' : '') + f(q * L)).join(' ')).join(''));
    const out = [];
    for (let i = 0; i < v.length; i++) {
      const c = i % cols, r = (i - c) / cols;
      if (isHole(c, r)) continue;
      const n = Math.min(3, v[i]);
      out.push(`  <path transform="translate(${f(ox + (c + 0.5) * cell)} ${f(oy + (r + 0.5) * cell)})" d="${d[n]}${n === 0 ? 'Z' : ''}" stroke-opacity="${TONE[n]}"${touched[i] ? ` stroke-width="${f(strokeW(1))}"` : ''}/>`);
    }
    // 땅 부분만 (왼쪽 설명 칸은 빼고), 둘레에 반 칸 여백
    const m = Math.round(cell / 2);
    const vx = Math.round(ox - m), vy = Math.round(oy - m);
    const vw = Math.round(cols * cell + m * 2), vh = Math.round(rows * cell + m * 2);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw * 2}" height="${vh * 2}">`,
      `  <title>ㅁ 흙더미</title>`,
      `  <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${BG}"/>`,
      `  <g fill="none" stroke="${FG}" stroke-width="${f(strokeW(0))}" stroke-linecap="butt" stroke-linejoin="miter">`,
      ...out,
      `  </g>`,
      `</svg>`,
    ].join('\n');
  }
  document.getElementById('save-svg')?.addEventListener('click', () => {
    if (!earthOn() || !window.saveImage) return;
    window.saveImage(soilSVG(), 'ㅁ흙더미', en() ? 'Soil of ㅁ' : 'ㅁ 흙더미');
  });

  /* ---------- 원판(js/penta.js)과 주고받는 것 ---------- */
  function reset() {
    clearTimeout(quakeTimer);
    quakeAt = -1e9;
    press = null;
    newSoil();
    settle();
    seenAval = false;
    hinted3 = false;
    showRule('쌓기', true);
  }
  window.hangulEarth = {
    // 들어갈 때: 새 땅 (나온 뒤 땅이 다 사라지고 나서도 부름)
    reset() { reset(); },
    // 땅이 열림 → 자리를 다시 맞추고 첫 안내
    land() {
      layout();
      setTimeout(() => { if (earthOn()) hint(t('start')); }, 600);
    },
  };

  /* ---------- 시작 ---------- */
  readColors();
  layout();
  reset();
  requestAnimationFrame(frame);
  // 글꼴을 받은 뒤 왼쪽 설명 폭이 바뀌면 땅 자리를 다시 맞춤 (칸 수가 같으면 흙은 그대로)
  if (document.fonts) document.fonts.ready.then(layout);
  document.addEventListener('langchange', layout);
  let resizeTimer = 0;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 150); });
})();

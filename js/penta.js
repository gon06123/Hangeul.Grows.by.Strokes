/* 01 자음 첫 화면 — 화면 아래로 잘린 커다란 오각형 원판. 다섯 칸에 ㄱ ㄴ ㅁ ㅅ ㅇ.
   시계 방향으로 ㄱ(木) ㄴ(火) ㅁ(土) ㅅ(金) ㅇ(水) — 상생 순서.
   원판을 돌려 맨 위로 온 칸이 고른 칸: 끌어서 돌리기, 마우스 휠, 좌우 방향키, 옆 칸을 누르면 그 칸이 위로.
   ㄱ 이 맨 위에 있을 때 누르면(또는 Enter) 그 ㄱ 이 화면 아래로 날아가 나무의 뿌리가 되고 ㄱ 나무가 시작된다.
   ㅇ 이 맨 위에 있을 때 누르면 원판이 스르르 사라지고 ㅇ 연못이 나타나 수면에 첫 파문이 퍼진다 (js/pond.js).
   ㅅ 이 맨 위에 있을 때 누르면 원판이 사라지고, 원판의 ㅅ 이 그 자리에서 쇠 글자가 되어 떨어진 뒤 위에서 ㅅ 하나가 더 떨어진다 (js/metal-1.js).
   ㅁ 이 맨 위에 있을 때 누르면 원판이 스르르 사라지고 ㅁ 흙더미가 나타난다 (js/soil.js).
   ㄴ 이 맨 위에 있을 때 누르면 원판이 스르르 사라지고 ㄴ 불 지피기가 나타난다 (js/fire.js. 그 파일이 없거나 깨지면 ㄴ 칸만 닫히고 나머지는 그대로).
   ㅇ · ㅁ · ㄴ 은 원판의 글자가 그대로 날아가 장면 속 글자가 된다 (glide): ㅇ 은 연못 한가운데에 잠겨 첫 파문,
   ㅁ 은 땅 한가운데 흙알, ㄴ 은 불 지피는 큰 ㄴ. 돌아올 때는 그 글자가 원판의 제 칸으로 날아 돌아간다.
   (움직임 줄이기 설정이면 날지 않고 바로 바뀜)
   왼쪽 위 돌아가기(←) 버튼이나 Esc 로 돌아온다. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tree = window.hangulTree;
  const pond = window.hangulPond;
  const metal = window.hangulMetal;
  const earth = window.hangulEarth;
  const fire = window.hangulFire; // 없으면 ㄴ 칸은 닫힌 채로 (다른 화면에는 영향 없음)

  const body = document.body;
  const penta = document.getElementById('penta');
  const svg = penta.querySelector('svg');
  const back = document.getElementById('to-penta');
  const live = document.getElementById('live');
  const tr = (ko, en) => (document.documentElement.lang === 'en' ? en : ko); // 말에 맞춰 (js/lang.js)

  // 나무의 ㄱ 과 같은 모양 (js/consonant.js 가 글꼴 ㄱ 을 재서 정함): 글자 크기 1, 원점 = 세로획 아래 가운데
  const gPath = ({ T, TH, ARM }) => `M${-ARM} -1 H${T / 2} V0 H${-T / 2} V${-1 + TH} H${-ARM} Z`;
  const gCenter = ({ T, ARM }) => [-(ARM - T / 2) / 2, -0.5]; // 원점에서 본 잉크 가운데

  const R = 90;         // 원 반지름 (viewBox 단위, viewBox 는 -100~100)
  const DOT_R = 1;   // 글자 뒤 동그란 바탕 반지름 (글자 높이 1 기준): 원 선이 글자에서 이만큼 떨어져 끊김
  const STEP = 72;      // 한 칸 = 72°
  const CELLS = [
    { ch: 'ㄱ', open: true, scene: 'tree', name: 'ㄱ 나무', nameEn: 'the ㄱ tree' },
    fire ? { ch: 'ㄴ', open: true, scene: 'fire', name: 'ㄴ 불', nameEn: 'the ㄴ fire' } : { ch: 'ㄴ' },
    { ch: 'ㅁ', open: true, scene: 'earth', name: 'ㅁ 흙더미', nameEn: 'the ㅁ mound of earth' },
    { ch: 'ㅅ', open: true, scene: 'metal', name: 'ㅅ 쇠', nameEn: 'the ㅅ metal' },
    { ch: 'ㅇ', open: true, scene: 'pond', name: 'ㅇ 연못', nameEn: 'the ㅇ pond' },
  ];
  const FIRE = 1; // ㄴ 칸
  const EARTH = 2; // ㅁ 칸
  const METAL = 3; // ㅅ 칸
  const POND = 4; // ㅇ 칸

  const el = (tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const at = (deg, r) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];

  // 원이 커서 실제 72° 옆 칸은 화면 밖에 있음 → 원 크기는 그대로 두고, 글자 자리만 맨 위 쪽으로 당김.
  // 실제 각 a(맨 위 = 0°) → 보이는 각 warp(a): 0→0, ±72→±SIDE, ±180→±180 을 매끄럽게 잇는 곡선
  let SIDE = STEP; // 바로 옆 칸 글자가 보이는 각 (layout() 이 화면에 맞춰 정함)
  function warpCore(x) { // 0 ≤ x ≤ 180, 단조 증가하는 3차 Hermite (Fritsch–Carlson 으로 넘침 방지)
    const s1 = SIDE / STEP;
    const s2 = (180 - SIDE) / (180 - STEP);
    const m1 = Math.min((s1 + s2) / 2, 3 * s1, 3 * s2);
    const [x0, x1, y0, y1, ma, mb] = x <= STEP ? [0, STEP, 0, SIDE, s1, m1] : [STEP, 180, SIDE, 180, m1, s2];
    const h = x1 - x0;
    const t = (x - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * ma + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * mb;
  }
  const warp = (a) => { // 아무 각이나 (360° 마다 반복)
    const base = 360 * Math.round(a / 360);
    const x = a - base; // -180 ~ 180
    return base + Math.sign(x) * warpCore(Math.abs(x));
  };
  // 칸 k 의 부채꼴: 실제 각 a 를 가운데로 ±36° → 보이는 각으로
  const wedge = (a) => {
    const p0 = warp(a - STEP / 2);
    const p1 = warp(a + STEP / 2);
    const [x0, y0] = at(-90 + p0, R);
    const [x1, y1] = at(-90 + p1, R);
    return `M0 0 L${x0} ${y0} A${R} ${R} 0 ${p1 - p0 > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
  };

  // 글자는 페이지 글꼴(Pretendard) SemiBold 로 씀. 잉크(실제 그려지는 부분) 가운데가 (0,0),
  // 다섯 글자 가운데 가장 큰 것의 높이가 1 이 되게 fitLetters() 가 크기·자리를 맞춤
  const FONT_PX = 100;
  const glyphs = []; // { node: <text>, ch }

  function glyph(ch) {
    const t = el('text', { class: 'glyph', 'font-size': FONT_PX, 'font-weight': 600 });
    t.textContent = ch;
    glyphs.push({ node: t, ch });
    return t;
  }

  function letter(ch) {
    const g = el('g', { class: 'letter' });
    g.append(glyph(ch));
    if (ch === 'ㄱ') {
      // 날아갈 자리를 재는 보이지 않는 ㄱ (나무의 ㄱ 과 같은 모양, 세로획 아래 가운데가 원점).
      // 자리·크기는 fitLetters() 가 글꼴 ㄱ 에 겹치게 맞춤
      const inner = el('g', { class: 'glyph-ref-frame' });
      inner.append(el('path', { class: 'glyph-ref' }));
      g.append(inner);
    }
    return g;
  }

  // 캔버스로 글꼴의 실제 잉크 범위를 재서 글자마다 가운데·크기를 맞춤 (글꼴을 다 받은 뒤 다시)
  let fitK = 0.01;
  let inkBox = {}; // 글자마다 잉크 범위 (글꼴 px): 쇠 화면으로 넘어갈 때 ㅅ 크기를 잴 때 씀
  function fitLetters() {
    const c = document.createElement('canvas').getContext('2d');
    c.font = `600 ${FONT_PX}px ${getComputedStyle(body).fontFamily}`;
    const box = {};
    let hMax = 0;
    for (const { ch } of glyphs) {
      if (box[ch]) continue;
      const m = c.measureText(ch);
      box[ch] = {
        cx: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
        cy: (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2,
        h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
      };
      hMax = Math.max(hMax, box[ch].h);
    }
    if (!hMax) return;
    inkBox = box;
    fitK = 1 / hMax;
    for (const { node, ch } of glyphs) {
      node.setAttribute('transform', `scale(${fitK}) translate(${-box[ch].cx} ${-box[ch].cy})`);
    }

    // 나무 ㄱ 모양을 글꼴 ㄱ 에 겹치게: ㄱ 잉크 높이(gh) 가 나무 ㄱ 의 크기 1
    const shape = tree.measure();
    const gh = box['ㄱ'].h * fitK;
    const [mx, my] = gCenter(shape);
    const d = gPath(shape);
    // 칸 안: 글자 가운데에서 나무 ㄱ 원점으로
    document.querySelectorAll('.glyph-ref-frame').forEach((f) => f.setAttribute('transform', `scale(${gh}) translate(${-mx} ${-my})`));
    document.querySelectorAll('.glyph-ref').forEach((p) => p.setAttribute('d', d));
    // 나는 ㄱ: 나무 ㄱ 원점에서 글자 가운데로 (크기 1 = ㄱ 잉크 높이)
    flyerText.setAttribute('transform', `translate(${mx} ${my}) scale(${1 / gh})`);
    flyerPath.setAttribute('d', d);
  }

  /* ---------- 원판 그리기 ---------- */
  const art = el('g', { class: 'penta-art' });   // 나무로 넘어갈 때 사라지는 층
  const cells = [];
  const marks = []; // 칸마다 글자 + 글자 뒤 바탕

  // 테두리 원 색: 가운데(맨 위 칸 근처)는 회색, 화면 양옆으로 갈수록 옅게 → 가운데에 눈이 감.
  // 가로 범위(x1·x2)는 layout() 이 화면 폭에 맞춤
  const defs = el('defs');
  const edgeFade = el('linearGradient', { id: 'edge-fade', class: 'edge-fade', gradientUnits: 'userSpaceOnUse', x1: -R, y1: 0, x2: R, y2: 0 });
  [[0, 'side'], [0.28, 'side'], [0.42, 'mid'], [0.58, 'mid'], [0.72, 'side'], [1, 'side']]
    .forEach(([o, c]) => edgeFade.append(el('stop', { offset: o, class: c })));
  defs.append(edgeFade);
  // 테두리 원은 글자 자리마다 구멍이 뚫려 끊김 (마스크). 글자 뒤 바탕(.cell-dot)을 숨겨도(ㅅ 쇠로 넘어갈 때) 선이 드러나지 않음.
  // 구멍 자리·크기는 draw() 가 글자를 따라 맞춤
  const edgeMask = el('mask', { id: 'edge-gaps', maskUnits: 'userSpaceOnUse', x: -100, y: -100, width: 200, height: 200 });
  edgeMask.append(el('rect', { x: -100, y: -100, width: 200, height: 200, fill: '#fff' }));
  const gaps = Array.from({ length: 5 }, () => edgeMask.appendChild(el('circle', { fill: '#000' })));
  defs.append(edgeMask);
  svg.append(defs);
  // 테두리 원을 먼저 그려서, 선 위에 얹힌 글자가 선을 가리게 함
  art.append(el('circle', { class: 'edge', cx: 0, cy: 0, r: R, mask: 'url(#edge-gaps)' }));

  CELLS.forEach((c, k) => {
    const cell = el('g', {
      class: `cell ${c.open ? 'is-open' : 'is-locked'}`,
      'data-k': k,
      'aria-hidden': 'true',
    });
    cell.append(el('path', { class: 'cell-bg' })); // 모양은 draw() 가 돌 때마다 정함

    // 글자는 원 둘레 선 위에, 바깥을 향해 세움 → 맨 위로 왔을 때 똑바로 섬
    const mark = el('g', { class: 'mark' }); // 자리·크기는 layout() 이 화면에 맞춰 정함
    marks.push(mark);
    mark.append(el('circle', { class: 'cell-dot', cx: 0, cy: 0, r: DOT_R })); // 글자 뒤 바탕: 선을 끊고 누르는 자리
    mark.append(letter(c.ch));
    cell.append(mark);
    cells.push(cell);
    art.append(cell);
  });
  svg.append(art);

  svg.setAttribute('tabindex', '0');
  svg.setAttribute('role', 'group');
  function labelWheel() {
    svg.setAttribute('aria-roledescription', tr('원판', 'wheel'));
    svg.setAttribute('aria-label', tr(
      '자음 원판. 좌우 방향키로 돌리고, ㄱ 이 맨 위에 오면 Enter 로 ㄱ 나무를, ' + (fire ? 'ㄴ 이 맨 위에 오면 ㄴ 불을, ' : '') + 'ㅁ 이 맨 위에 오면 ㅁ 흙더미를, ㅅ 이 맨 위에 오면 ㅅ 쇠를, ㅇ 이 맨 위에 오면 ㅇ 연못을 엽니다.',
      'Consonant wheel. Turn it with the left and right arrow keys; press Enter when a letter is at the top to open its scene: ㄱ the tree, ' + (fire ? 'ㄴ the fire, ' : '') + 'ㅁ the mound of earth, ㅅ the metal, ㅇ the pond.'));
  }
  labelWheel();
  document.addEventListener('langchange', labelWheel);

  const openCell = cells[0];
  const openGlyph = openCell.querySelector('.glyph-ref'); // 날아갈 ㄱ 의 자리 (세로획 아래 가운데가 원점)

  /* ---------- 크기·자리: 화면 양옆으로 넘칠 만큼 크게, 원 꼭대기는 화면 40% 높이 ---------- */
  function layout() {
    const W = document.body.clientWidth;
    const H = document.body.clientHeight;
    const rPx = Math.max(W * 0.6, H * 0.7);    // 원 반지름(px). 지름이 화면 폭보다 큼
    const size = (rPx * 200) / R;              // viewBox 200 단위 전체
    const cy = H * 0.4 + rPx;                  // 원 중심 (꼭대기 글자가 H*0.4 에 옴)
    svg.style.width = `${size}px`;
    svg.style.height = `${size}px`;
    svg.style.left = `${W / 2 - size / 2}px`;
    svg.style.top = `${cy - size / 2}px`;
    // 테두리 색 그라디언트를 보이는 화면 폭(왼쪽 끝 ~ 오른쪽 끝)에 맞춤
    const halfW = ((W / 2) * 200) / size;
    edgeFade.setAttribute('x1', -halfW);
    edgeFade.setAttribute('x2', halfW);

    // 글자 크기(px)는 원 크기와 따로, 화면 높이 기준 (울트라와이드에서도 너무 커지지 않게)
    const letterPx = Math.min(H * 0.2, W * 0.3);
    letterUnits = (letterPx * R) / rPx; // px → viewBox 단위

    // 옆 칸 글자: 가운데가 화면 옆(또는 아래) 가장자리에서 안쪽으로 SIDE_IN 만큼 → 글자가 70~80% 쯤 보임
    // (0 이면 반쯤, 음수면 더 바깥으로 숨음)
    const SIDE_IN = 0.3;
    const peek = -letterPx * SIDE_IN;
    const clamp1 = (v) => Math.max(-1, Math.min(1, v));
    const byX = Math.asin(clamp1((W / 2 + peek) / rPx));
    const byY = Math.acos(clamp1(1 - (H * 0.6 + peek) / rPx));
    SIDE = Math.max(5, Math.min(STEP, (Math.min(byX, byY) * 180) / Math.PI));
    draw();

    // 오행 설명은 맨 위 글자(뒤 바탕 원 포함) 바로 아래에서 시작
    penta.style.setProperty('--info-top', `${H * 0.4 + letterPx * 0.75 + Math.max(12, H * 0.02)}px`);

    // 원 선 두께도 화면이 클수록 굵게 (1.5px ~ 4px)
    svg.style.setProperty('--edge-w', `${Math.min(4, Math.max(1.5, H / 600))}px`);
  }
  /* ---------- 돌리기 ---------- */
  let rot = 0;   // 원판 각도(연속값, 목표). 칸 k 가 맨 위 ⇔ rot ≡ -72k
  let shown = 0; // 지금 그려진 각도 (rot 를 부드럽게 따라감)
  let letterUnits = 1;
  let shownTop = 0;
  const norm = (a) => ((a % 360) + 360) % 360;
  const shortest = (d) => { d = norm(d); return d > 180 ? d - 360 : d; };
  const topIndex = () => norm(Math.round(-rot / STEP) * STEP) / STEP;

  // 칸마다 실제 각(k·72° + shown)을 보이는 각으로 바꿔 글자·부채꼴을 놓음
  function draw() {
    marks.forEach((m, k) => {
      const a = shortest(k * STEP + shown);
      const p = warp(a);
      const [x, y] = at(-90 + p, R);
      m.setAttribute('transform', `translate(${x} ${y}) rotate(${p}) scale(${letterUnits})`);
      gaps[k].setAttribute('cx', x);
      gaps[k].setAttribute('cy', y);
      gaps[k].setAttribute('r', DOT_R * letterUnits);
      cells[k].firstChild.setAttribute('d', wedge(a));
    });
  }

  // 놓으면 가장 가까운 칸으로 용수철처럼 돌아감: 던진 기세를 이어 미끄러지다가, 제자리를 살짝 지나쳤다 돌아와 멈춤 (텐션).
  // 보이는 각 shown 이 목표 rot 에 용수철로 끌려감. 빠르기 spinV(°/초)는 이어지므로 연달아 돌려도 매끄러움
  const SPRING_K = 55;       // 당기는 세기 (클수록 빨리 감)
  const SPRING_C = 12.5;     // 버팀 (작을수록 더 지나쳤다 돌아옴. 지금은 한 칸에 1° 안팎으로 살짝만)
  // 키보드 · 휠로 한 칸씩: 손으로 끌 때보다 탁 튕기듯 — 더 세게 당기고 덜 버텨서 한 칸에 약 3° 지나쳤다 돌아옴
  const KEY_K = 90, KEY_C = 13.5;
  let springK = SPRING_K, springC = SPRING_C;
  let spinV = 0, spinRaf = 0, spinT = 0;
  function spin(now) {
    const dt = Math.min(0.034, (now - spinT) / 1000);
    spinT = now;
    for (let i = 0; i < 4; i++) { // 잘게 나눠 풀어 안정되게
      const h = dt / 4;
      spinV += (springK * (rot - shown) - springC * spinV) * h;
      shown += spinV * h;
    }
    if (Math.abs(rot - shown) < 0.02 && Math.abs(spinV) < 0.5) { shown = rot; spinV = 0; spinRaf = 0; draw(); return; }
    draw();
    spinRaf = requestAnimationFrame(spin);
  }
  function moveTo(instant, v0, snappy) {
    springK = snappy ? KEY_K : SPRING_K;
    springC = snappy ? KEY_C : SPRING_C;
    if (instant || reduce) {
      cancelAnimationFrame(spinRaf); spinRaf = 0;
      shown = rot; spinV = 0; draw();
      return;
    }
    if (v0 !== undefined) spinV = v0;
    if (!spinRaf) { spinT = performance.now(); spinRaf = requestAnimationFrame(spin); }
  }

  layout();
  window.addEventListener('resize', layout);

  // 맨 위 칸 글자의 오행 설명 (index.html 의 .element)
  const elementEls = [...document.querySelectorAll('.element')];

  function render(instant, v0, snappy) {
    moveTo(instant, v0, snappy);
    const k = topIndex();
    cells.forEach((c, i) => c.classList.toggle('is-top', i === k));
    elementEls.forEach((e) => {
      const on = Number(e.dataset.k) === k;
      // 방금까지 보이던 칸 글은 오른쪽으로 빠져나가며 사라짐 (css/consonant.css 의 .is-leaving)
      if (!on && e.classList.contains('is-active')) e.classList.add('is-leaving');
      if (on) e.classList.remove('is-leaving');
      e.classList.toggle('is-active', on);
      e.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    if (k !== shownTop) {
      shownTop = k;
      const c = CELLS[k];
      // 한자와 이름 사이를 띄워 읽힘 (木나무 → 木 나무)
      const name = elementEls[k] ? elementEls[k].querySelector('.el-name').textContent.trim().replace(/^([一-鿿])\s*/, '$1 ') : '';
      live.textContent = c.open
        ? tr(`${c.ch}, ${name}. Enter 로 ${c.name} 열기`, `${c.ch}, ${name}. Press Enter to open ${c.nameEn}`)
        : tr(`${c.ch}, ${name} (비어 있음)`, `${c.ch}, ${name} (empty)`);
    }
  }
  // 놓을 때: 던진 빠르기 v(°/초)만큼 조금 더 미끄러질 자리를 내다보고 가장 가까운 칸에 멈춤.
  // 내다보는 거리는 반 칸까지만 → 던져도 많아야 한 칸 더 (두 칸씩 넘어가지 않게)
  const GLIDE = 0.05; // 내다보는 시간 (초)
  const settle = (v = 0) => {
    const ahead = Math.max(-STEP * 0.5, Math.min(STEP * 0.5, v * GLIDE));
    rot = Math.round((rot + ahead) / STEP) * STEP;
    render(false, v);
  };
  const turnTo = (k, instant) => { rot += shortest(-k * STEP - rot); render(instant); };
  const stepBy = (dir) => { rot = Math.round(rot / STEP) * STEP - dir * STEP; render(false, undefined, true); }; // +1: 오른쪽 칸이 위로 (탁 튕기듯)
  render(true);

  const center = () => {
    const r = svg.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  // 끌어서 돌리기 (원판 중심을 축으로 손가락을 따라감). 거의 안 움직이고 떼면 '누름'
  let drag = null;
  svg.addEventListener('pointerdown', (e) => {
    if (busy || view !== 'penta') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { svg.setPointerCapture(e.pointerId); } catch { /* 포인터가 이미 사라진 경우 */ }
    const c = center();
    drag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, target: e.target,
      last: Math.atan2(e.clientY - c.y, e.clientX - c.x),
      v: 0, t: performance.now(), // 돌리는 빠르기(°/초) · 마지막으로 움직인 때
    };
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.moved = true;
      penta.classList.add('is-dragging');
    }
    const c = center();
    const a = Math.atan2(e.clientY - c.y, e.clientX - c.x);
    const d = shortest(((a - drag.last) * 180) / Math.PI);
    rot += d;
    drag.last = a;
    // 빠르기: 최근 움직임에 무게를 두고 고르게 (놓는 순간의 기세)
    const now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
    drag.v += (d / dt - drag.v) * 0.45;
    drag.t = now;
    render(true);
  });
  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, target } = drag;
    // 멈췄다가 놓으면(0.08초 넘게 안 움직임) 기세 없음
    const v = performance.now() - drag.t > 80 ? 0 : Math.max(-1500, Math.min(1500, drag.v));
    drag = null;
    penta.classList.remove('is-dragging');
    if (moved || cancelled) { settle(cancelled ? 0 : v); return; }
    // 누름: 맨 위 칸이면 열고, 옆 칸이면 그 칸을 위로 돌려 옴.
    // 글자(와 글자 뒤 동그란 바탕)를 눌렀을 때만 — 부채꼴의 빈 곳이나 그 위의 설명 글을 누르면 아무 일 없음
    const cell = target.closest && target.closest('.mark') && target.closest('.cell');
    if (!cell) return;
    const k = Number(cell.dataset.k);
    if (k === topIndex()) { if (CELLS[k].open) enter(CELLS[k].scene, true); }
    else turnTo(k);
  }
  svg.addEventListener('pointerup', (e) => endDrag(e, false));
  svg.addEventListener('pointercancel', (e) => endDrag(e, true));

  // 마우스 휠: 한 번 굴리면 한 칸
  let wheelAt = 0;
  penta.addEventListener('wheel', (e) => {
    if (busy || view !== 'penta') return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now();
    if (Math.abs(d) < 4 || now - wheelAt < 320) return;
    wheelAt = now;
    stepBy(d > 0 ? 1 : -1);
  }, { passive: false });

  svg.addEventListener('keydown', (e) => {
    if (busy || view !== 'penta') return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); stepBy(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); stepBy(-1); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      const c = CELLS[topIndex()];
      if (c.open) enter(c.scene, true);
    }
  });

  /* ---------- 위 칸의 ㄱ ↔ 나무 뿌리 ㄱ 사이를 나는 글자 ---------- */
  const flight = el('svg', { class: 'flight', 'aria-hidden': 'true' });
  const flyer = el('g');
  const flyerPath = el('path', { fill: 'currentColor' }); // 나무 ㄱ (모양은 fitLetters 가 채움)
  // 칸의 글꼴 ㄱ: 칸 안에서와 같은 자리·크기 (fitLetters 가 맞춤). 나는 동안 나무 ㄱ 과 서로 스르르 바뀜
  const flyerText = el('g', { class: 'flyer-text' });
  flyerText.append(glyph('ㄱ'));
  flyer.append(flyerText, flyerPath);
  flight.append(flyer);
  flight.style.display = 'none';
  body.append(flight);

  // 글꼴을 받기 전에도 대강 맞춰 두고, 받은 뒤 다시 맞춤
  fitLetters();
  if (document.fonts) {
    document.fonts.load(`600 ${FONT_PX}px Pretendard`, 'ㄱㄴㅁㅅㅇ').then(fitLetters, () => {});
    document.fonts.ready.then(fitLetters);
  }

  // 칸 안 ㄱ 의 화면 위치: 세로획 아래 가운데 (x, y), 글자 크기 s(px)
  // 칸 k 의 글자가 지금 화면에 놓인 자리: 잉크 가운데 (x, y), 잉크 높이 h (px), 기울기 a (라디안)
  function cellInk(k) {
    const L = cells[k].querySelector('.letter');
    const g = L.getScreenCTM();
    const gl = cells[k].querySelector('.glyph');
    const t = gl.getScreenCTM();
    const b = inkBox[CELLS[k].ch];
    let x = g.e, y = g.f, h = b ? b.h * Math.hypot(t.a, t.b) : 0;
    // 마우스를 올리면 글자가 css 로 커져 있음(.letter scale) — getScreenCTM 에는 안 들어가므로 실제 보이는 크기로 맞춤
    const r = gl.getBoundingClientRect(), bb = gl.getBBox();
    const sy = Math.hypot(t.c, t.d), sx = Math.hypot(t.a, t.b);
    const want = Math.max(bb.width * sx, bb.height * sy); // css 확대 없을 때의 글자 칸 크기 (px)
    const f = want > 0 ? Math.max(r.width, r.height) / want : 1;
    if (f > 1.001 || f < 0.999) {
      const p = new DOMPoint(bb.x + bb.width / 2, bb.y + bb.height / 2).matrixTransform(t); // 확대 중심 (글자 칸 가운데)
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      x = cx + (x - p.x) * f; y = cy + (y - p.y) * f; h *= f;
    }
    return { x, y, h, a: Math.atan2(g.b, g.a) };
  }

  function cellGlyph() {
    const m = openGlyph.getScreenCTM();
    return { x: m.e, y: m.f, s: Math.hypot(m.a, m.b), shade: 0 };
  }

  /* ---------- 날아가는 글자 층: 원판 글자와 똑같이 겹친 글자를 화면 위에 띄워 장면 속 글자 자리로 옮김 (glide) ---------- */
  const dive = el('svg', { class: 'dive', 'aria-hidden': 'true' });
  const divePlace = el('g');
  // Pretendard SemiBold 의 글자 윤곽을 그대로 옮긴 path (글꼴 글자 text 와 달리 어떤 크기·기울기에서도 똑같이 그려짐).
  // 글꼴 크기 100(FONT_PX), 원점 = 글자 쓰기 시작점(바탕선 왼쪽) — 원판의 text 와 같은 좌표
  const OUTLINE = {
    'ㄱ': 'M71.19 -59.08L15.23 -59.08L15.23 -50.29L60.45 -50.29L60.45 -12.21L71.19 -12.21Z',
    'ㄴ': 'M72.36 -22.07L26.37 -22.07L26.37 -59.08L15.53 -59.08L15.53 -13.28L72.36 -13.28Z',
    'ㅁ': 'M71.58 -59.18L15.43 -59.18L15.43 -12.7L71.58 -12.7ZM26.37 -50.39L60.74 -50.39L60.74 -21.39L26.37 -21.39Z',
    'ㅅ': 'M48.83 -47.36L48.83 -60.74L38.18 -60.74L38.18 -47.36C38.09 -33.79 28.71 -23.14 11.43 -19.53L16.7 -10.84C29.39 -13.92 38.67 -20.65 43.55 -30.27C48.39 -20.65 57.71 -13.92 70.41 -10.84L75.59 -19.53C58.3 -23.14 48.83 -33.79 48.83 -47.36Z',
    'ㅇ': 'M43.26 -60.74C27.73 -60.74 15.14 -50.39 15.23 -36.04C15.14 -21.78 27.73 -11.33 43.26 -11.33C58.89 -11.33 71.39 -21.78 71.48 -36.04C71.39 -50.39 58.89 -60.74 43.26 -60.74ZM43.26 -51.37C53.22 -51.37 60.84 -45.21 60.94 -36.04C60.84 -26.86 53.22 -20.41 43.26 -20.41C33.4 -20.41 25.49 -26.86 25.59 -36.04C25.49 -45.21 33.4 -51.37 43.26 -51.37Z',
  };
  const diveText = el('path', { 'fill-rule': 'evenodd', fill: 'currentColor' });
  divePlace.append(diveText);
  dive.append(divePlace);
  dive.style.display = 'none';
  body.append(dive);

  function diveEnd() {
    dive.style.display = 'none';
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ---------- 원판 글자 ↔ 장면 속 글자: 글자가 그대로 날아가 장면의 글자가 됨 ----------
     원판 글자와 똑같이 겹친 글자(dive 층의 윤곽 path)를 from 자리에서 to 자리로 옮김.
     자리는 { x, y: 잉크 가운데(화면 px), h: 잉크 높이(px), a: 기울기(라디안) }.
     살짝 떠올랐다 내려앉는 호를 그리고, 크기는 비율로 바뀜. fade(t) 를 주면 투명도도 바꿈. 못 하면 false */
  const GLIDE_MS = 900;
  function glide(k, from, to, dur, done, fade) {
    const ch = CELLS[k].ch, b = inkBox[ch];
    if (!OUTLINE[ch] || !b || !b.h || !from || !to || !(from.h > 0) || !(to.h > 0)) return false;
    diveText.setAttribute('d', OUTLINE[ch]);
    dive.style.display = '';
    const dx = to.x - from.x, dy = to.y - from.y;
    const lift = Math.min(Math.hypot(dx, dy) * 0.18, window.innerHeight * 0.1);
    const a0 = from.a || 0, a1 = to.a || 0;
    const place = (t) => {
      const e = easeInOut(t);
      const x = from.x + dx * e;
      const y = from.y + dy * e - lift * Math.sin(Math.PI * e);
      const h = from.h * Math.pow(to.h / from.h, e);
      const a = ((a0 + (a1 - a0) * e) * 180) / Math.PI;
      divePlace.setAttribute('transform', `translate(${x} ${y}) rotate(${a}) scale(${h / b.h}) translate(${-b.cx} ${-b.cy})`);
      diveText.style.opacity = fade ? fade(t) : 1;
    };
    place(0);
    const t0 = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      place(t);
      if (t < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
    return true;
  }

  // 칸의 ㄱ ↔ 나무 뿌리 ㄱ 사이를 낢. toScene: 칸 → 나무면 글꼴 ㄱ 이 나무 ㄱ 으로, 돌아올 때는 그 반대로 바뀌며 남
  function fly(from, to, done, toScene) {
    const DUR = reduce ? 1 : 850;
    const t0 = performance.now();
    flight.style.display = '';
    const frame = (now) => {
      const k = easeInOut(Math.min(1, (now - t0) / DUR));
      flyer.setAttribute('transform',
        `translate(${lerp(from.x, to.x, k)} ${lerp(from.y, to.y, k)}) scale(${lerp(from.s, to.s, k)})`);
      const c = tree.color(lerp(from.shade || 0, to.shade || 0, k)); // 옅어진 뿌리 ㄱ 도 자연스럽게
      flyerPath.style.fill = c;
      flyerText.style.fill = c;
      const shape = toScene ? k : 1 - k; // 나무 ㄱ 이 보이는 정도
      flyerPath.style.opacity = shape;
      flyerText.style.opacity = 1 - shape;
      if (k < 1) requestAnimationFrame(frame);
      else { flight.style.display = 'none'; done(); }
    };
    frame(t0);
    requestAnimationFrame(frame);
  }

  /* ---------- 화면 바꾸기 ---------- */
  const SCENES = ['tree', 'pond', 'metal', 'earth'].concat(fire ? ['fire'] : []);
  let view = SCENES.includes(body.dataset.view) ? body.dataset.view : 'penta';
  let busy = false;
  let pushed = false;

  // 화면마다: 칸 번호, 되돌리기. 나무만 ㄱ 이 칸 ↔ 뿌리 사이를 날고(cellAt·at), 연못 · 쇠는 화면이 바로 바뀜
  const SCENE = {
    tree: { k: 0, cellAt: cellGlyph, at: () => tree.rootGlyph(), reset: () => tree.reset() },
    // 연못 · 흙 · 불: 원판의 글자가 날아가 장면 속 글자가 됨 (glyph: 그 글자의 자리)
    pond: { k: POND, reset: () => pond.reset(), landed: () => pond.land(), glyph: () => pond.glyph && pond.glyph(), hold: (on) => pond.hold && pond.hold(on) },
    // 쇠: 원판의 ㅅ 이 그 자리·크기 그대로 쇠 화면의 글자가 되어 떨어짐 (from), 이어서 위에서 ㅅ 하나 더
    // 돌아갈 때(back)는 다른 장면처럼 쇠 화면의 ㅅ 하나가 원판의 제 칸으로 날아 돌아감
    metal: { k: METAL, from: () => cellInk(METAL), reset: (f) => metal.reset(f), landed: () => metal.land(),
      back: () => metal.back && metal.back(), hold: (on) => metal.hold && metal.hold(on) },
    // 흙: 원판의 ㅁ 이 땅 한가운데 흙알이 됨 (js/soil.js)
    earth: { k: EARTH, reset: () => earth.reset(), landed: () => earth.land(), glyph: () => earth.glyph && earth.glyph() },
  };
  // 불: 원판의 ㄴ 이 불 지피는 큰 ㄴ 이 됨 (js/fire.js 가 있을 때만)
  if (fire) SCENE.fire = { k: FIRE, reset: () => fire.reset(), landed: () => fire.land(), glyph: () => fire.glyph && fire.glyph(), hold: (on) => fire.hold && fire.hold(on) };

  function enter(scene, push) {
    if (busy || view !== 'penta' || !SCENE[scene]) return;
    const S = SCENE[scene];
    busy = true;
    if (push) { history.pushState({ view: scene }, '', `#${scene}`); pushed = true; }
    turnTo(S.k, true); // 바로 그 칸을 위로 (앞으로 가기로 들어올 때 다른 칸이 위여도 그 칸에서 시작하게)
    // 연못 · 흙 · 불: 원판의 글자가 날아가 장면 속 글자가 됨. 원판은 흐려지고 장면은 그 밑에서 스르르 나타남
    // (움직임 줄이기 설정이면 바로)
    if (!reduce && S.glyph) {
      const cell = cells[S.k];
      const from = cellInk(S.k);
      S.reset();
      const to = S.glyph(); // 장면 속 그 글자의 자리 (처음 상태 기준)
      if (to && from.h > 0) {
        if (S.hold) S.hold(true); // 날아오는 동안 장면은 그 글자를 안 그림
        cell.classList.add('is-flying');
        body.classList.add('is-hand');
        penta.classList.add('is-dim');
        view = scene;
        body.dataset.view = scene;
        const ok = glide(S.k, from, to, GLIDE_MS, () => {
          cell.classList.remove('is-flying');
          if (S.hold) S.hold(false); // 내려앉음: 이제 장면이 그 글자를 그림
          if (S.landed) S.landed();
          // 날아온 글자는 장면이 그 글자를 한 번 그린 뒤에 치움 (같은 프레임에 치우면 한 프레임 비어 깜빡임)
          const end = () => requestAnimationFrame(() => requestAnimationFrame(() => {
            diveEnd(); body.classList.remove('is-hand'); busy = false;
          }));
          // 연못: 물에 잠기듯 작아지며 사라지고 파문 / 흙: 흙알로 스며듦
          if (to.sink) glide(S.k, to, { ...to, h: to.h * 0.5 }, 450, end, (t) => 1 - t);
          else if (to.fade) glide(S.k, to, to, 380, end, (t) => 1 - t);
          else end();
        });
        if (ok) return;
        // 못 날리면 그냥 바로
        cell.classList.remove('is-flying');
        body.classList.remove('is-hand');
        if (S.hold) S.hold(false);
        busy = false;
        if (S.landed) S.landed();
        return;
      }
    }
    S.reset(S.from ? S.from() : undefined);
    if (S.from) cells[S.k].classList.add('is-flying'); // 원판의 글자는 숨김 (같은 자리에서 쇠 화면 글자가 이어받음)
    penta.classList.add('is-dim'); // 원판은 사라짐 (나무: 바탕만 남은 채 ㄱ 이 날아감)
    // 연못 · 쇠: 날아가는 글자 없이 바로 그 화면으로 (연못: 스르르 나타나며 첫 파문 / 쇠: 원판의 ㅅ 이 그 자리에서 떨어짐)
    if (!S.cellAt) {
      view = scene;
      body.dataset.view = scene;
      busy = false;
      S.landed();
      return;
    }
    const cell = cells[S.k];
    cell.classList.add('is-flying');
    // 원판 바탕을 비워 둠: 내려앉는 순간 나무가 원판 바탕에 0.8초 가려져 ㄱ 이 사라졌다 나타나며 깜빡였음
    body.classList.add('is-hand');
    fly(S.cellAt(), S.at(), () => {
      view = scene;
      body.dataset.view = scene;
      cell.classList.remove('is-flying');
      busy = false;
      // 원판이 다 숨은 뒤(css 0.8초)에 되돌림
      setTimeout(() => { if (view === scene) body.classList.remove('is-hand'); }, 900);
    }, true);
  }

  function leave() {
    if (busy || view === 'penta') return;
    const scene = view;
    const S = SCENE[scene];
    busy = true;
    // 들어올 때의 거꾸로: 장면 속 글자가 원판의 제 칸으로 날아 돌아감. 장면은 스르르 사라지고 원판이 떠오름
    const backAt = S.back || S.glyph; // 쇠: 들어올 때와 달리 돌아갈 때만 날아감
    if (!reduce && backAt) {
      const cell = cells[S.k];
      const from = backAt(); // 지금 장면 속 그 글자의 자리
      const to = cellInk(S.k);
      if (from && to.h > 0) {
        if (S.hold) S.hold(true);
        cell.classList.add('is-flying');
        body.classList.add('is-hand');
        view = 'penta';
        body.dataset.view = 'penta';
        penta.classList.remove('is-dim');
        // 연못: 물속에서 떠오르듯 작게 시작 / 흙 · 불꽃: 흙알 · 불 속에서 스르르 나타남
        const start = from.sink ? { ...from, h: from.h * 0.5 } : from;
        const ok = glide(S.k, start, to, GLIDE_MS, () => {
          cell.classList.remove('is-flying');
          diveEnd();
          body.classList.remove('is-hand');
          busy = false;
          svg.focus({ preventScroll: true });
        }, from.sink || from.fade ? (t) => Math.min(1, t * 4) : null);
        // 나간 장면은 다 사라진 뒤에 비움
        setTimeout(() => { if (view === 'penta') S.reset(); }, 1000);
        if (ok) return;
        cell.classList.remove('is-flying');
        body.classList.remove('is-hand');
        busy = false;
        return;
      }
    }
    const from = S.cellAt ? tree.rootGlyph() : null; // 나무: 지금 그려진 뿌리 ㄱ 에서 출발
    view = 'penta';
    body.dataset.view = 'penta';
    penta.classList.remove('is-dim'); // 원판이 다시 나타남
    // 연못 · 쇠: 바로 원판으로. 화면은 그대로 남은 채 스르르 사라진 뒤에 비움 (css 의 #pond · #metal 사라지는 시간 0.9초)
    if (!S.cellAt) {
      cells[S.k].classList.remove('is-flying');
      setTimeout(() => { if (view === 'penta') S.reset(); }, 1000);
      busy = false;
      svg.focus({ preventScroll: true });
      return;
    }
    // 나무: 다른 획들은 그대로 둔 채 스르르 사라지게(css) — 원판 바탕이 바로 가리지 않도록 날아가는 동안 비워 둠.
    // 나무는 다 사라진 뒤에 비움
    const cell = cells[S.k];
    cell.classList.add('is-flying');
    body.classList.add('is-hand');
    setTimeout(() => { if (view === 'penta') S.reset(); }, 1000);
    fly(from, S.cellAt(), () => {
      cell.classList.remove('is-flying');
      body.classList.remove('is-hand');
      busy = false;
      svg.focus({ preventScroll: true });
    }, false);
  }

  function goBack() {
    if (pushed && history.state && history.state.view === view) {
      history.back(); // popstate 에서 돌아감
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      leave();
    }
  }

  // 장면에서 옆 장면으로 바로 (왼쪽 설명 위의 ← · → 버튼). 원판을 거치지 않음:
  // 지금 장면은 스르르 사라지고(css) 새 장면이 처음 상태로 나타남. 원판은 보이지 않는 채 그 칸을 위로 돌려 둠
  // (뒤로 가면 그 칸에서 원판으로). 주소는 덮어씀 → 뒤로가기 한 번이면 원판으로
  function switchTo(scene) {
    if (busy || view === 'penta' || view === scene || !SCENE[scene]) return;
    const old = view, O = SCENE[old], S = SCENE[scene];
    history.replaceState({ view: scene }, '', `#${scene}`);
    cells[O.k].classList.remove('is-flying');
    turnTo(S.k, true);
    S.reset(); // 원판에서 날아오는 글자 없이 처음부터 (쇠: 위에서 ㅅ 둘이 떨어짐)
    view = scene;
    body.dataset.view = scene;
    if (S.landed) S.landed();
    // 나간 장면은 다 사라진 뒤에 비움 (css 의 사라지는 시간 0.9초)
    setTimeout(() => { if (view !== old) O.reset(); }, 1000);
  }
  // 왼쪽 위 ‹ › : 원판 차례(木 火 土 金 水)에서 열린 장면만 앞뒤로 돎. 어디로 가는지는 이름표(title · 읽어 주는 말)로
  const ORDER = CELLS.filter((c) => c.open && SCENE[c.scene]).map((c) => c.scene);
  const NAME = { tree: ['木 나무', '木 Wood'], fire: ['火 불', '火 Fire'], pond: ['水 물', '水 Water'], metal: ['金 쇠', '金 Metal'], earth: ['土 흙', '土 Earth'] };
  const goBtns = [...document.querySelectorAll('.scene-go')];
  const sideOf = (dir) => {
    const i = ORDER.indexOf(view);
    return i < 0 ? null : ORDER[(i + Number(dir) + ORDER.length) % ORDER.length];
  };
  function labelGo() {
    const en = document.documentElement.lang === 'en';
    goBtns.forEach((b) => {
      const s = sideOf(b.dataset.dir);
      if (!s) return;
      const head = b.dataset.dir === '-1' ? (en ? 'Previous' : '이전') : (en ? 'Next' : '다음');
      const label = `${head}: ${NAME[s] ? NAME[s][en ? 1 : 0] : s}`;
      b.setAttribute('aria-label', label);
      b.title = label;
    });
  }
  goBtns.forEach((b) => {
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); // 나무·연못·쇠가 이 누름에 반응하지 않게
    b.addEventListener('click', (e) => { e.stopPropagation(); const s = sideOf(b.dataset.dir); if (s) switchTo(s); });
  });
  new MutationObserver(labelGo).observe(body, { attributes: true, attributeFilter: ['data-view'] });
  document.addEventListener('langchange', labelGo);

  back.addEventListener('click', (e) => {
    e.stopPropagation(); // 나무·연못이 이 클릭에 반응하지 않게
    goBack();
  });
  window.addEventListener('keydown', (e) => {
    // 스크린샷 · 소개 창이 열려 있으면 Esc 는 그 창만 닫음 (장면에서 같이 나가지 않게)
    if (e.key === 'Escape' && view !== 'penta' && !document.querySelector('dialog[open]')) goBack();
  });
  const hashScene = () => SCENES.find((s) => location.hash === `#${s}`);
  // 주소(뒤로·앞으로 가기)와 지금 화면을 맞춤. 화면이 바뀌는 중(busy)에 눌렸으면 다 바뀐 뒤에 맞춤
  // (전엔 바뀌는 중의 뒤로가기를 버려서, 주소는 원판인데 화면은 장면에 남는 일이 있었음)
  function syncHash() {
    if (busy) { setTimeout(syncHash, 120); return; }
    const s = hashScene();
    if (s && s === view) return;
    if (view !== 'penta') { leave(); if (s) setTimeout(syncHash, 120); } // 앞으로 가기로 다른 장면이면 원판을 거쳐 그리로
    else if (s) enter(s, false);
  }
  window.addEventListener('popstate', syncHash);

  // 주소가 #tree·#pond·#metal·#earth 로 열리면 바로 그 화면
  if (hashScene()) {
    view = hashScene();
    body.dataset.view = view;
    turnTo(SCENE[view].k, true); // 원판도 그 칸이 위로 오게 돌려 둠 (안 하면 뒤로 갈 때 ㄱ 칸에서 빠져나옴)
    penta.classList.add('is-dim');
    if (SCENE[view].landed) requestAnimationFrame(() => SCENE[view].landed());
  }

  /* ---------- 처음 들어오면: 한 획에서 열일곱 자로 (캔버스) ----------
     바탕: 훈민정음 해례의 모음 바탕 · ㅡ ㅣ (하늘·땅·사람), 초성 열일곱 자, 오행, 오음(아 角 · 설 徵 · 순 宮 · 치 商 · 후 羽).
     처음 화면: 문구 (.intro-title 의 글: 언어를 바꾸면 따라 바뀜)와 '한 획을 그어 보세요'.
       가운데에는 · ㅡ ㅣ 가 옅게 번갈아 그어졌다 사라짐 (어떤 획이든 된다는 귀띔)
     사용자가 한 획을 그음 (누르는 동안 먹선이 따라 그어지고, 문구는 스르르 사라짐):
       짧게 찍으면 ·(하늘), 가로로 길면 ㅡ(땅), 세로로 길면 ㅣ(사람)
     흐름 (손을 뗀 뒤 시각):
       0.0s  그은 획이 반듯하게 펴지며 · ㅡ ㅣ 중 제자리로 가 앉음
       0.45s 천지인: 나머지 둘이 차례로 그어져 가운데에 · ㅡ ㅣ 가 나란히 섬
       1.15s 오행: 둘레에서 획이 다섯 방향으로 뻗어 원 위에 닿고, 원이 그어지며 기본자 ㄱ ㄴ ㅁ ㅅ ㅇ 가 써짐 (각자 제 음)
       2.55s 가획: 기본자에서 글자가 바깥으로 빠져나오며 획이 돋음 ㄱ→ㅋ, ㄴ→ㄷ→ㅌ, ㅁ→ㅂ→ㅍ, ㅅ→ㅈ→ㅊ, ㅇ→ㆆ→ㅎ
       3.7s  이체: ㆁ ㄹ ㅿ 이 기본자 옆으로 미끄러져 나오며 모양이 바뀜 (가획자와 같은 움직임 · 진하기) → 모두 열일곱 자
       5.0s  상생: 누른 쪽 글자부터 시계 방향으로 한 바퀴 차례로 울리며 뻗어 나간 글자들을 기본자로 거둬들임 (원 위에 굵은 획은 없음)
       6.7s  원판: 원이 커지며 진짜 원판 자리로 천천히(2.4s) 내려앉고, 다섯 자음은 원에 붙은 채 시계 방향으로 한 바퀴 돌아 원판 글자 자리에 꼭 맞게 섬.
             글자는 처음부터 원판과 같은 글꼴(Pretendard SemiBold)이라 바꿔치기해도 이음매가 없음.
             가운데의 · ㅡ ㅣ 는 셋 다 오른쪽 위 음양 버튼으로 날아감: ㅣ 는 기둥, ㅡ 는 일어서서 기둥에 겹침,
             · 는 짧은 획이 되어 ㅏ(어두운 화면이면 ㅓ).
             다 내려앉으면 원판 글자·테두리·버튼이 그 자리에 나타나고 캔버스는 스르르 걷힘
     기본자는 늘 ㄱ 부터 시계 방향(ㄴ ㅁ ㅅ ㅇ)으로 생기고, 상생도 ㄱ 에서 시작함.
     Enter·Space 는 가운데에 점(·)을 찍은 것으로 침.
     흐르는 중에 또 누르면(Enter·Space·Esc) 곧바로 원판으로 내려앉음 */
  const intro = document.getElementById('intro');
  if (intro && view === 'penta') startIntro();
  else if (intro) intro.remove();

  function startIntro() {
    busy = true;
    penta.classList.add('is-intro', 'is-intro-frame');
    const canvas = intro.querySelector('.intro-canvas');
    const ctx = canvas.getContext('2d');
    const titleEl = intro.querySelector('.intro-title');

    const TAU = Math.PI * 2;
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const ease = easeInOut;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
    const span = (t, a, d) => clamp01((t - a) / d); // a 부터 d 동안 0 → 1
    const say = (s) => { if (live) live.textContent = s; };

    const SW = 0.13; // 둘레로 뻗는 획의 굵기 (칸 크기 배수)

    // 상생 차례 = 원 위 시계 방향 (ㄱ 이 맨 위) = 원판의 칸 차례(CELLS). 소리는 해례의 오음
    const ELEM = [
      { base: 'ㄱ', han: '木', hz: 329.63, add: ['ㅋ'], odd: 'ㆁ' },
      { base: 'ㄴ', han: '火', hz: 392.0, add: ['ㄷ', 'ㅌ'], odd: 'ㄹ' },
      { base: 'ㅁ', han: '土', hz: 261.63, add: ['ㅂ', 'ㅍ'] },
      { base: 'ㅅ', han: '金', hz: 293.66, add: ['ㅈ', 'ㅊ'], odd: 'ㅿ' },
      { base: 'ㅇ', han: '水', hz: 440.0, add: ['ㆆ', 'ㅎ'] },
    ];

    // 가운데 · ㅡ ㅣ 의 크기 (가운데 원 R1 배수)
    const TSW = 0.062; // ㅡ ㅣ 굵기 (사용자가 긋는 먹선도 이 굵기)
    const GAP = 0.37;  // 가운데에서 · 와 ㅣ 까지
    const HALF = 0.17; // ㅡ ㅣ 반 길이
    const DOT = 0.07;  // · 반지름
    const TRIO = ['·', 'ㅡ', 'ㅣ'];

    // 때 (ms, 획을 긋고 손을 뗀 뒤)
    const T = {
      poke: 450, trioDur: 300, trioStep: 150, // poke: 그은 획이 제자리에 앉는 시간. 그 뒤 나머지 둘이 trioStep 간격으로
      fadeDur: 250, // 긋기 시작하면 문구가 짧게 옅어지며 사라지는 시간
      born: 1150, bornStep: 190, flyDur: 200, writeDur: 420,
      add1: 2550, addStep: 140, addDur: 520, add2Gap: 400, // 파생자: 기본자처럼 빠르게, 대신 튀지 않고 한 곡선으로 매끄럽게
      odd: 3700, oddStep: 140, oddDur: 520, // 이체자도 가획자와 같은 빠르기 · 간격
      lap: 5000, lapDur: 1500, backDur: 460,
      wheel: 6700, wheelDur: 1700, // 원판으로 한 바퀴 돌며 내려앉는 시간
    };
    T.lapStep = T.lapDur / 5;
    T.end = T.wheel + T.wheelDur;

    /* 캔버스 */
    let W = 0, H = 0, dpr = 1, ink = '#0e0e0e', bg = '#ffffff';
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = document.body.clientWidth;
      H = document.body.clientHeight;
      const cw = Math.round(W * dpr), chh = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }
      const cs = getComputedStyle(document.documentElement);
      ink = cs.getPropertyValue('--fg').trim() || ink;
      bg = cs.getPropertyValue('--bg').trim() || bg;
    }
    resize();
    window.addEventListener('resize', resize);
    // 음양 버튼으로 밝은/어두운 화면이 바뀌면 색도 따라감
    const themeObs = new MutationObserver(resize);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // 소개의 원: 가운데 원(오행) R1, 그 바깥으로 파생자 R2 · R3, 이체는 R2~R3 사이 살짝 옆
    function geo() {
      const m = Math.min(W, H);
      const R1 = m * 0.19;
      const s1 = R1 * 0.5;
      return {
        cx: W / 2, cy: H / 2, m, R1, R2: R1 * 1.62, R3: R1 * 2.18, Rv: R1 * 1.9, dv: 0.36,
        s1, s2: s1 * 0.8, s3: s1 * 0.64, sv: s1 * 0.7, lw: Math.max(1.2, m * 0.0024),
      };
    }
    const ang = (k) => -Math.PI / 2 + (k * TAU) / 5; // ㄱ 이 맨 위, 시계 방향
    const pt = (g, a, r) => [g.cx + r * Math.cos(a), g.cy + r * Math.sin(a)];

    /* 내려앉을 곳: 진짜 원판(테두리 원)과 다섯 글자·음양 버튼의 화면 자리를 그때그때 잼 (화면 크기가 바뀌어도 맞음) */
    const rgbOf = (s) => (String(s).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
    // '#rrggbb' 또는 'rgb(…)' → [r, g, b] (모르면 null)
    const toRGB = (s) => {
      const m = /^#([0-9a-f]{6})$/i.exec(String(s).trim());
      if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
      const v = rgbOf(s);
      return v.length === 3 ? v : null;
    };
    function landing() {
      const sr = svg.getBoundingClientRect();
      const disc = { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2, r: (sr.width / 200) * R };
      const edgeW = parseFloat(getComputedStyle(svg).getPropertyValue('--edge-w')) || 2;
      const spots = marks.map((mk, k) => {
        const m = mk.getScreenCTM();
        const s = Math.hypot(m.a, m.b); // 칸 한 단위의 화면 px
        const ch = CELLS[k].ch;
        const box = inkBox[ch];
        const fill = rgbOf(getComputedStyle(mk.querySelector('.letter')).fill);
        return {
          x: m.e, y: m.f, unit: s,
          h: box ? box.h * fitK * s : s, // 원판 글자의 잉크 높이(px)
          rot: (Math.atan2(m.b, m.a) * 180) / Math.PI,
          o: CELLS[k].open ? 1 : 0.25,
          c: fill.length === 3 ? fill : null,
        };
      });
      const yy = document.querySelector('.yy-glyph svg');
      const yr = yy ? yy.getBoundingClientRect() : { left: W - 56, top: 32, width: 24, height: 24 };
      const u = yr.width / 24;
      const edgeC = toRGB(getComputedStyle(document.documentElement).getPropertyValue('--muted')); // 원판 테두리 가운데 색 (회색)
      return { disc, edgeW, edgeC, spots, yy: { x: yr.left + yr.width / 2, y: yr.top + yr.height / 2, u } };
    }

    /* 그리기 도구 */
    // 소개의 글자는 모두 원판과 같은 글꼴(Pretendard SemiBold)로 씀 → 내려앉아 원판 글자와 바꿔치기해도 이음매가 없음.
    // 잉크 가운데가 (x, y). 크기 F 는 글꼴 px (모든 글자가 같은 F 면 원판처럼 글꼴의 제 비율 그대로)
    const fontInk = {};
    function inkOf(ch) {
      ctx.font = `600 100px ${fam()}`;
      ctx.textAlign = 'left';          // 재기 전에 맞춤 (문구가 쓴 가운데 맞춤으로 재면 자리가 어긋났음)
      ctx.textBaseline = 'alphabetic';
      let b = fontInk[ch];
      if (!b) {
        const m = ctx.measureText(ch);
        b = { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent };
        if (b.a + b.d > 0) fontInk[ch] = b;
      }
      return b;
    }
    // 기본자 다섯 가운데 가장 큰 잉크 높이 (100px 에서) — 원판의 fitLetters 와 같은 기준
    let hMaxBase = 0;
    const baseH = () => hMaxBase || (hMaxBase = Math.max(1, ...'ㄱㄴㅁㅅㅇ'.split('').map((c) => { const b = inkOf(c); return b.a + b.d; })));
    const fpx = (s) => (s * 80) / baseH(); // 칸 크기 s(예전 획 글자 단위) → 글꼴 px (가장 큰 기본자의 잉크 높이 = 0.8s)
    function fontAt(ch, x, y, F, rot, alpha, color = ink) {
      if (alpha <= 0.003 || F <= 0) return;
      const b = inkOf(ch);
      const k = F / 100;
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.scale(k, k);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillText(ch, (b.l - b.r) / 2, (b.a - b.d) / 2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    function pad(x, y, r) { // 글자 뒤 바탕: 원 선을 끊음 (원판의 .cell-dot 과 같은 것)
      if (r <= 0) return;
      ctx.globalAlpha = 1;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    function dot(x, y, r, alpha) {
      if (r <= 0 || alpha <= 0.003) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    function line(x0, y0, x1, y1, lw, alpha, cap = 'butt') {
      if (alpha <= 0.003 || lw <= 0) return;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.lineCap = cap;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // 여러 점을 잇는 먹선 (끝은 각지게 — 둥근 끝이 필요하면 dot 으로 덧씀)
    function polyline(q, lw, alpha) {
      if (q.length < 2 || alpha <= 0.003 || lw <= 0) return;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.lineCap = 'butt';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
      ctx.stroke();
      ctx.lineJoin = 'miter';
      ctx.globalAlpha = 1;
    }
    // 처음 화면의 문구: 가운데 아래.
    // wipe(0 → 1): 나타날 때 제자리에서 왼쪽부터 조용히 드러남. fade(1 → 0): 긋기 시작하면 짧게 옅어지며 사라짐 (wipeText)
    const fam = () => getComputedStyle(body).fontFamily;
    function drawPhrase(g, fade = 1, wipe = 1) {
      const phrase = (titleEl && titleEl.textContent.trim()) || '';
      if (!phrase || fade <= 0.003) return;
      // 아주 크게: 1920×1080 에서 86px 쯤. 좁은 화면에서는 화면 폭의 90% 안에 들어오게 줄임
      let fs = Math.max(28, Math.min(96, g.m * 0.08));
      ctx.font = `600 ${fs}px ${fam()}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let total = ctx.measureText(phrase).width;
      if (total > W * 0.9) {
        fs *= (W * 0.9) / total;
        ctx.font = `600 ${fs}px ${fam()}`;
        total = ctx.measureText(phrase).width;
      }
      ctx.fillStyle = ink;
      const y0 = g.cy + Math.max(70, g.R1 * 0.62) + fs * 0.5;
      wipeText(phrase, g.cx, y0, total, fs, 0.8, wipe, 1 - fade);
      // (긋기 안내는 문구 아래가 아니라 가운데 안내 동작 위에 씀 — drawGuide)
    }
    // 가운데 맞춘 글 한 줄, 담백하게 (원판 아래 오행 설명 · About project 본문과 같은 결):
    // wipe(0 → 1) 제자리에서 왼쪽부터 조용히 드러나고, out(0 → 1) 짧게 옅어지며 사라짐 (움직이지 않음).
    // 폰트·정렬·색은 부르는 쪽이 정해 둠. w = 글 폭, fs = 글자 크기, alpha = 다 나왔을 때 진하기
    const ioEase = (v) => (v >= 1 ? 1 : v <= 0 ? 0 : v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2); // 천천히-빠르게-천천히
    function wipeText(text, x, y, w, fs, alpha, wipe, out) {
      const e = ioEase(wipe), o = clamp01(out);
      if (e <= 0 || o >= 1) return;
      ctx.globalAlpha = alpha * (0.35 + 0.65 * e) * (1 - o);
      if (e < 1) {
        ctx.save();
        ctx.beginPath();
        const left = x - w / 2 - fs * 0.2;
        ctx.rect(left, y - fs * 2, (w + fs * 0.4) * e, fs * 4);
        ctx.clip();
        ctx.fillText(text, x, y);
        ctx.restore();
      } else ctx.fillText(text, x, y);
      ctx.globalAlpha = 1;
    }
    const hintEl = intro.querySelector('.intro-hint');
    function han(ch, x, y, size, alpha) {
      if (alpha <= 0.003) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ink;
      ctx.font = `500 ${size}px ${fam()}`; // 원판 설명의 한자(.el-hanja)와 같은 글꼴·굵기
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, x, y);
      ctx.globalAlpha = 1;
    }

    /* 소리 (누를 때 켜짐): 공용 소리 엔진(js/audio.js)의 원판 출구로. 사이트가 잔잔하게 작게 */
    let ac = null, master = null;
    function audio() {
      const HA = window.hangulAudio;
      const c = HA ? HA.ctx() : null;
      if (!c) return null;
      if (!ac) {
        ac = c;
        const dest = HA.out('penta');
        const comp = ac.createDynamicsCompressor();
        master = ac.createGain();
        master.gain.value = 0.5;
        master.connect(comp);
        comp.connect(dest);
      }
      return ac;
    }
    function whoosh() { // 그은 획이 제자리로 가 앉는 바람 소리
      if (!ac) return;
      const t0 = ac.currentTime, dur = 0.5;
      const n = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.2;
      f.frequency.setValueAtTime(300, t0);
      f.frequency.exponentialRampToValueAtTime(2400, t0 + dur);
      const g = ac.createGain();
      g.gain.value = 0.05;
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t0);
    }

    /* 상태 */
    let state = 'idle'; // idle(빈 화면) | draw(긋는 중) | play
    let t0 = 0;
    let k0 = 0;         // 맨 먼저 생기는 기운 (늘 ㄱ)
    let pick = '·';     // 사용자가 그은 획이 된 것: · ㅡ ㅣ
    let stroke = null;  // 긋는 획: { id, pts: [[x, y]…], res: 고르게 다시 뽑은 점들 }
    let downAt = 0;     // 긋기 시작한 때
    const idleAt = performance.now();
    const events = [];

    function schedule() {
      events.length = 0;
      const add = (at, fn) => events.push({ at, fn });
      // 소리는 그은 획이 제자리로 가 앉는 바람 소리 하나뿐
      add(0, whoosh);
      events.sort((a, b) => a.at - b.at);
    }

    // 획 길이를 따라 고르게 n 개의 점으로 다시 뽑음 (펴지며 제자리로 갈 때 점마다 짝을 맞추려고)
    function resample(pts, n) {
      const d = [0];
      for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const L = d[d.length - 1];
      if (pts.length < 2 || L === 0) return [pts[0].slice()];
      const out = [];
      let j = 0;
      for (let i = 0; i < n; i++) {
        const s = (L * i) / (n - 1);
        while (j < pts.length - 2 && d[j + 1] < s) j++;
        const u = clamp01((s - d[j]) / (d[j + 1] - d[j] || 1));
        out.push([lerp(pts[j][0], pts[j + 1][0], u), lerp(pts[j][1], pts[j + 1][1], u)]);
      }
      return out;
    }
    // 그은 획이 무엇이 되나: 짧으면 ·(하늘), 길면 가로 ㅡ(땅) · 세로 ㅣ(사람) 중 더 길게 뻗은 쪽
    function classify(g, pts) {
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (len < g.R1 * 0.22) return '·';
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      return Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? 'ㅡ' : 'ㅣ';
    }
    // 그은 획이 가 앉을 자리 [시작, 끝] — 그은 방향 그대로 (오른쪽에서 왼쪽으로 그었으면 거꾸로)
    function settleTarget(g) {
      const gap = g.R1 * GAP, half = g.R1 * HALF;
      const a = stroke.pts[0], b = stroke.pts[stroke.pts.length - 1];
      if (pick === '·') return [[g.cx - gap, g.cy], [g.cx - gap, g.cy]];
      if (pick === 'ㅡ') {
        const L = [g.cx - half, g.cy], R2 = [g.cx + half, g.cy];
        return a[0] <= b[0] ? [L, R2] : [R2, L];
      }
      const U = [g.cx + gap, g.cy - half], D = [g.cx + gap, g.cy + half];
      return a[1] <= b[1] ? [U, D] : [D, U];
    }

    // 손을 떼면: 그은 획을 읽고 흐름을 시작함
    function start() {
      const g = geo();
      const pts = stroke.pts;
      pick = classify(g, pts);
      stroke.res = resample(pts, 32);
      k0 = 0; // 늘 ㄱ(맨 위)부터 시계 방향으로 ㄴ ㅁ ㅅ ㅇ
      if (reduce) { finish(); return; } // 움직임 줄이기: 곧바로 원판
      audio();
      schedule();
      t0 = performance.now();
      state = 'play';
      const name = { '·': '하늘(·)', 'ㅡ': '땅(ㅡ)', 'ㅣ': '사람(ㅣ)' }[pick];
      const nameEn = { '·': 'sky (·)', 'ㅡ': 'earth (ㅡ)', 'ㅣ': 'human (ㅣ)' }[pick];
      say(tr(`그은 획이 ${name}이 되었습니다. 가운데에 · ㅡ ㅣ 가 서고, 그 둘레에서 다섯 획이 뻗어 나가 원 위에 기본자 ㄱ ㄴ ㅁ ㅅ ㅇ 로 생겨나며, 획을 더해 열일곱 자가 됩니다`,
        `Your stroke became ${nameEn}. · ㅡ ㅣ stand in the center; five strokes reach out from around them and become the basic letters ㄱ ㄴ ㅁ ㅅ ㅇ on the circle, and adding strokes makes seventeen letters`));
    }
    // 흐르는 중에 또 누르면: 남은 장면을 건너뛰고 곧바로 원판으로 내려앉음 (건너뛴 소리는 내지 않음)
    function skip() {
      const t = performance.now() - t0;
      if (t >= T.wheel) return;
      t0 -= T.wheel - t;
      while (events.length && events[0].at < T.wheel) events.shift();
    }

    /* 장면 */
    // 긋기 시작하면 문구·본보기가 스르르 사라지는 정도 (1 → 0)
    const fadeAt = (now) => (state === 'idle' ? 1 : 1 - span(now - downAt, 0, T.fadeDur));

    // 안내 동작 (나무·연못·불 페이지와 같은 모양): 옅은 손끝이 가운데를 눌러(고리가 퍼짐) 획을 긋고,
    // 그 위에 작은 글씨 '화면에 획을 그어보세요'. 가로 ㅡ → 세로 ㅣ → 점 · 차례로, 한 장면 3초 · 사이 쉼 0.35초
    const G_PHASE = 3000, G_GAP = 350;
    const gSmooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
    function gFinger(g, x, y, sinceDown, alpha) {
      ctx.fillStyle = ctx.strokeStyle = ink;
      if (sinceDown >= 0 && sinceDown < 450) { // 누르는 순간 둘레로 고리가 퍼짐
        const k = sinceDown / 450;
        ctx.globalAlpha = alpha * 0.8 * (1 - k);
        ctx.lineWidth = Math.max(1.5, g.m * 0.0025);
        ctx.beginPath();
        ctx.arc(x, y, g.m * (0.008 + 0.026 * k), 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(5, g.m * 0.009), 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    function drawGuide(g, ms, fade) {
      const P = G_PHASE + G_GAP;
      const c = ['ㅡ', 'ㅣ', '·'][Math.floor(ms / P) % 3];
      const tp = ms % P;
      if (tp > G_PHASE) return;
      const f = fade * gSmooth(tp / 200) * (1 - gSmooth((tp - (G_PHASE - 400)) / 400));
      const fa = 0.6 * f;
      const half = g.R1 * 0.4, tsw = g.R1 * TSW; // 시범 획은 실제 ㅡ ㅣ 보다 길게 (긋는 움직임이 잘 보이게)
      // 손끝: 0.3초에 누르고, 0.4~1.3초 동안 그음 (점은 누르기만)
      const k = c === '·' ? 0 : gSmooth((tp - 400) / 900);
      const [x0, y0, x1, y1] = c === 'ㅡ' ? [g.cx - half, g.cy, g.cx + half, g.cy]
        : c === 'ㅣ' ? [g.cx, g.cy - half, g.cx, g.cy + half] : [g.cx, g.cy, g.cx, g.cy];
      const x = lerp(x0, x1, k), y = lerp(y0, y1, k);
      // 손끝이 지나간 자리에 옅은 먹선 (점이면 누른 자리에 점)
      const ia = 0.35 * f * (tp > 300 ? 1 : 0);
      if (c === '·') dot(x0, y0, g.R1 * DOT * easeBack(span(tp, 300, 300)), ia);
      else if (k > 0) {
        line(x0, y0, x, y, tsw, ia);
        dot(x0, y0, tsw / 2, ia);
        dot(x, y, tsw / 2, ia);
      }
      gFinger(g, x, y, tp - 300, fa);
      // 안내 글씨: 장면마다 왼쪽부터 조용히 드러났다가 끝날 때 옅어지며 사라짐. 긋기 시작해도 옅어지며 사라짐
      guideText(g, 0.75, span(tp, 250, 500), Math.max(span(tp, G_PHASE - 350, 350), 1 - fade));
    }
    // 작은 글씨: 가운데 위에 '화면에 획을 그어보세요' (.intro-hint 의 글 — 언어를 바꾸면 따라 바뀜)
    // wipe · out: 첫 문구처럼 왼쪽부터 조용히 드러나고, 옅어지며 사라짐 (wipeText)
    function guideText(g, alpha, wipe = 1, out = 0) {
      const text = (hintEl && hintEl.textContent.trim()) || '';
      if (!text || alpha <= 0.003) return;
      ctx.fillStyle = ink;
      const fs = Math.round(Math.max(15, g.R1 * 0.17));
      ctx.font = `600 ${fs}px ${fam()}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      wipeText(text, g.cx, g.cy - g.R1 * 0.62, ctx.measureText(text).width, fs, alpha, wipe, out);
    }

    // 긋는 중인 먹선 (둥근 끝)
    function drawLive(g) {
      const q = stroke.pts, w = g.R1 * TSW;
      polyline(q, w, 1);
      dot(q[0][0], q[0][1], w / 2, 1);
      dot(q[q.length - 1][0], q[q.length - 1][1], w / 2, 1);
    }

    // 손을 뗀 뒤: 그은 획이 반듯하게 펴지며 제자리로 (e: 0 → 1)
    function drawSettle(g, e) {
      const P = stroke.res, n = P.length;
      const [A, B] = settleTarget(g);
      const tsw = g.R1 * TSW;
      const w = pick === '·' ? lerp(tsw, g.R1 * DOT * 2, e) : tsw;
      const q = P.map((p, i) => {
        const v = n > 1 ? i / (n - 1) : 0;
        return [lerp(p[0], lerp(A[0], B[0], v), e), lerp(p[1], lerp(A[1], B[1], v), e)];
      });
      polyline(q, w, 1);
      const capR = pick === '·' ? w / 2 : (w / 2) * (1 - e); // ㅡ ㅣ 는 끝이 각지게 바뀜
      dot(q[0][0], q[0][1], capR, 1);
      dot(q[n - 1][0], q[n - 1][1], capR, 1);
    }

    function drawIdle(now) {
      const g = geo();
      const s = (now - idleAt) / 1000;
      const fade = fadeAt(now);
      if (!reduce && s > 1.4) drawGuide(g, (s - 1.4) * 1000, fade); // 안내 문구가 나올 즈음부터
      if (reduce) guideText(g, 0.6 * fade); // 움직임 줄이기: 안내 동작 없이 글씨만
      drawPhrase(g, fade, reduce ? 1 : span(s, 0.2, 0.7));
      if (state === 'draw') drawLive(g);
    }

    function drawPlay(t) {
      const g = geo();
      const w = ease(span(t, T.wheel, T.wheelDur)); // 원판으로 바뀌는 정도
      const land = w > 0 ? landing() : null;
      const C = land ? [lerp(g.cx, land.disc.x, w), lerp(g.cy, land.disc.y, w)] : [g.cx, g.cy];
      const Rr = land ? lerp(g.R1, land.disc.r, w) : g.R1;
      const ringW = land ? lerp(g.lw, land.edgeW, w) : g.lw;
      const idxOf = (k) => (k - k0 + 5) % 5;

      // 1. 오행의 원: 누른 쪽 자리에서 시계 방향으로 그어짐
      const pr = span(t, T.born + T.flyDur, T.bornStep * 5);
      if (pr > 0) {
        ctx.globalAlpha = 1;
        // 원판으로 내려앉으며 테두리 색(회색)으로 바뀜
        const a = toRGB(ink), b = land && land.edgeC;
        ctx.strokeStyle = a && b ? `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], w))).join(',')})` : ink;
        ctx.lineWidth = ringW;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        if (pr >= 1) ctx.arc(C[0], C[1], Rr, 0, TAU);
        else ctx.arc(C[0], C[1], Rr, ang(k0), ang(k0) + TAU * pr);
        ctx.stroke();
      }

      // 3. 가운데: 모음의 바탕 · ㅡ ㅣ — 사용자가 그은 획(pick)은 펴지며 제자리로 가 앉고, 나머지 둘이 이어 그어짐
      const side = document.documentElement.dataset.theme === 'dark' ? -1 : 1; // ㅏ 면 오른쪽, ㅓ 면 왼쪽
      const tsw = g.R1 * TSW, gap = g.R1 * GAP, half = g.R1 * HALF;
      drawPhrase(g, fadeAt(t0 + t)); // 빨리 그었으면 문구가 마저 사라짐
      const dx0 = g.cx - gap, dy0 = g.cy;
      const r0d = g.R1 * DOT;
      const others = TRIO.filter((c) => c !== pick);
      const at = (c) => T.poke + others.indexOf(c) * T.trioStep; // 나머지 둘이 그어지기 시작하는 때
      const settle = ease(span(t, 0, T.poke));
      const mine = (c) => (pick === c ? (settle >= 1 ? 1 : 0) : span(t, at(c), T.trioDur)); // 0 이면 아직 안 그림
      if (settle < 1 && !land) drawSettle(g, settle);
      // 원판으로 바뀔 때 세 모음이 모두 오른쪽 위 음양 버튼으로 날아감 (조금씩 엇갈려 ㅣ → ㅡ → · 차례로):
      //   ㅣ(사람) → 버튼의 기둥, ㅡ(땅) → 날아가며 일어서서 기둥에 겹쳐 하나가 됨, ·(하늘) → 기둥 옆 짧은 획 (ㅏ · ㅓ)
      const fly = (delay) => (land ? ease(span(t, T.wheel + delay, T.wheelDur - 500)) : 0);
      const wI = fly(0), wE = fly(150), wD = fly(300);
      if (!land) {
        const pD = mine('·');
        if (pD > 0) dot(dx0, dy0, r0d * (pick === '·' ? 1 : easeBack(pD)), 1);
      } else {
        // · → 버튼 글자의 짧은 획 (둥근 끝 선: 길이 0 이면 점, 내려앉으며 획이 됨)
        const { x: bx, y: by, u } = land.yy;
        const ax = lerp(dx0, bx + 1.3 * u * side, wD), bx2 = lerp(dx0, bx + 7 * u * side, wD);
        line(ax, lerp(dy0, by, wD), bx2, lerp(dy0, by, wD), lerp(r0d * 2, 2.6 * u, wD), lerp(1, 0.8, wD), 'round');
      }
      const pE = mine('ㅡ'); // ㅡ: 왼쪽에서 오른쪽으로
      if (pE > 0) {
        if (!land) line(g.cx - half, g.cy, g.cx - half + 2 * half * easeOut(pE), g.cy, tsw, 1);
        else {
          // 버튼 가운데로 날아가며 90° 일어서고, 길이·굵기는 버튼 기둥에 맞춰짐
          const { x: bx, y: by, u } = land.yy;
          const ex = lerp(g.cx, bx, wE), ey = lerp(g.cy, by, wE);
          const eh = lerp(half, 9.8 * u, wE), th = (Math.PI / 2) * wE;
          const c = Math.cos(th) * eh, s2 = Math.sin(th) * eh;
          line(ex - c, ey - s2, ex + c, ey + s2, lerp(tsw, 2.6 * u, wE), lerp(1, 0.8, wE));
        }
      }
      const pI = mine('ㅣ'); // ㅣ: 위에서 아래로
      if (pI > 0) {
        const tx = land ? land.yy.x : g.cx + gap, ty = land ? land.yy.y : g.cy;
        const th = land ? 9.8 * land.yy.u : half, tw2 = land ? 2.6 * land.yy.u : tsw;
        const ix = lerp(g.cx + gap, tx, wI), iy = lerp(g.cy, ty, wI), ih = lerp(half, th, wI);
        line(ix, iy - ih, ix, iy - ih + 2 * ih * easeOut(pI), lerp(tsw, tw2, wI), lerp(1, 0.8, wI));
      }

      // 4. 다섯 기운: 가운데 둘레에서 획이 하나씩 뻗어 나가 원 위 제자리에 닿으면 그 자리에서 기본자가 써짐
      const r0 = g.R1 * 0.48;
      ELEM.forEach((E, k) => {
        const u = span(t, T.born + idxOf(k) * T.bornStep, T.flyDur);
        if (u <= 0 || u >= 1) return;
        const a = ang(k);
        const head = lerp(r0, g.R1, easeOut(u));
        const tail = Math.max(r0, head - g.R1 * 0.3 * (1 - 0.6 * u));
        ctx.globalAlpha = 1;
        ctx.strokeStyle = ink;
        ctx.lineWidth = g.s1 * SW;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(...pt(g, a, tail));
        ctx.lineTo(...pt(g, a, head));
        ctx.stroke();
      });

      // 5. 파생자 · 이체 (기본자 뒤에 그림 — 거둬들일 때 기본자 속으로 들어가게)
      const rad = [g.R1, g.R2, g.R3], sz = [g.s1, g.s2, g.s3];
      ELEM.forEach((E, k) => {
        const idx = idxOf(k);
        const a = ang(k);
        const back = span(t, T.lap + idx * T.lapStep + 60, T.backDur); // 상생 기운이 지나가면 거둬들임
        if (back >= 1) return;
        const b = ease(back);
        E.add.forEach((ch, j) => {
          const u = span(t, T.add1 + idx * T.addStep + j * T.add2Gap, T.addDur);
          if (u <= 0) return;
          // 부드럽게: 처음부터 끝까지 한 번의 느긋한 곡선으로 미끄러져 나오고 (끝에 튀는 것 없음),
          // 진하기도 천천히 차오르며 앞 글자 → 이 글자로 겹쳐 바뀜 (진하기만)
          const mv = ease(u);
          const Rd = lerp(lerp(rad[j], rad[j + 1], mv), g.R1, b);
          const s = lerp(lerp(sz[j], sz[j + 1], mv), g.s1, b);
          const [x, y] = pt(g, a, Rd);
          const prev = j ? E.add[j - 1] : E.base;
          const grow = ease(clamp01((u - 0.2) / 0.65));
          const show = (1 - b) * ease(clamp01(u / 0.4));
          fontAt(prev, x, y, fpx(s), 0, show * (1 - grow));
          fontAt(ch, x, y, fpx(s), 0, show * grow);
        });
        if (E.odd) {
          const u = span(t, T.odd + idx * T.oddStep, T.oddDur);
          if (u > 0) {
            // 가획자와 똑같이: 한 곡선으로 미끄러져 나오며 기본자 → 이체자로 겹쳐 바뀜 (비틀기 없음, 같은 진하기)
            const e = ease(u);
            const Rd = lerp(lerp(g.R1, g.Rv, e), g.R1, b);
            const A = lerp(lerp(a, a + g.dv, e), a, b);
            const s = lerp(lerp(g.s1, g.sv, e), g.s1, b);
            const m = ease(clamp01((u - 0.2) / 0.65));
            const show = (1 - b) * ease(clamp01(u / 0.4));
            const [x, y] = pt(g, A, Rd);
            if (m < 1) fontAt(E.base, x, y, fpx(s), 0, show * (1 - m));
            fontAt(E.odd, x, y, fpx(s), 0, show * m);
          }
        }
      });

      // 6. 기본자: 기운이 닿은 자리에서 써짐. 파생자를 거둬들일 때도 크기는 그대로 (커지며 울리던 것은 뺐음).
      //    원판으로 바뀌면 원에 붙은 채 시계 방향으로 한 바퀴 돌며 원판 글자 자리 · 기울기 · 크기 · 색으로 꼭 맞춰 내려앉음
      ELEM.forEach((E, k) => {
        const idx = idxOf(k);
        const tw = T.born + idx * T.bornStep + T.flyDur;
        if (t < tw) return;
        const pw = span(t, tw, T.writeDur);
        const s = g.s1 * lerp(0.82, 1, easeBack(clamp01(pw * 1.2)));
        const a0 = -90 + k * 72;
        let x, y, rot = 0, alpha = clamp01(pw * 1.6), color = ink, padR = s * 0.62 * clamp01(pw * 2);
        let F = fpx(s);
        if (!land) {
          [x, y] = pt(g, (a0 * Math.PI) / 180, g.R1);
        } else {
          const sp = land.spots[k];
          const dg = (Math.atan2(sp.y - land.disc.y, sp.x - land.disc.x) * 180) / Math.PI;
          const a1 = a0 + shortest(dg - a0) + 360;            // 시계 방향으로 한 바퀴 돌아 제자리로
          const aa = lerp(a0, a1, w);
          const rr = lerp(g.R1, Math.hypot(sp.x - land.disc.x, sp.y - land.disc.y), w);
          x = C[0] + rr * Math.cos((aa * Math.PI) / 180);
          y = C[1] + rr * Math.sin((aa * Math.PI) / 180);
          const out = aa + 90;                                 // 바깥을 향해 섬
          rot = ((out + shortest(sp.rot - (a1 + 90))) * w * Math.PI) / 180;
          F = lerp(F, (100 * sp.unit) / baseH(), w);         // 원판 글자와 같은 글꼴 크기로
          alpha = lerp(alpha, sp.o, w);
          if (sp.c) {
            const from = toRGB(ink);
            color = `rgb(${(from || sp.c).map((v, j) => Math.round(lerp(v, sp.c[j], w))).join(',')})`;
          }
          padR = lerp(padR, DOT_R * sp.unit, w);               // 원판 .cell-dot 크기로
        }
        pad(x, y, padR);
        fontAt(E.base, x, y, F, rot, alpha, color);

        // 오행 한자: 기본자 안쪽에 옅게 (원판으로 바뀌기 시작하면 사라짐)
        const ha = 0.5 * span(t, tw + 150, 350) * (1 - span(t, T.wheel, 450));
        if (ha > 0) {
          const [hx, hy] = pt(g, ang(k), g.R1 * 0.58);
          han(E.han, hx, hy, g.s1 * 0.34, ha);
        }
      });
    }

    /* 매 프레임 */
    let raf = 0, ended = false;
    function frame(now) {
      raf = 0;
      if (ended) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      try {
        if (state !== 'play') drawIdle(now); // 빈 화면 · 긋는 중
        else {
          const t = now - t0;
          while (events.length && events[0].at <= t) events.shift().fn();
          if (t >= T.wheel) intro.classList.add('is-leaving'); // 바탕을 걷어 원판 자리가 이어지게
          if (t >= T.end) { drawPlay(T.end); finish(); return; }
          drawPlay(t);
        }
      } catch (err) {
        console.error(err);
        finish(); // 그리다 막혀도 원판은 쓸 수 있게
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    say(tr('빈 화면. 한 획을 그으면 시작합니다. Enter 를 누르면 점을 찍어 시작합니다',
      'A blank screen. Draw a stroke to begin, or press Enter to begin with a dot'));

    // 소개를 걷고 원판을 쓸 수 있게 (한 번만): 원판 글자 · 테두리 · 음양 버튼을 바로 보이고, 캔버스는 스르르 걷힘
    function finish() {
      if (ended) return;
      ended = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', resize);
      themeObs.disconnect();
      const frameEls = art.querySelectorAll('.edge, .cell-dot');
      frameEls.forEach((n) => { n.style.transition = 'none'; });
      penta.classList.add('is-landed');
      penta.classList.remove('is-intro', 'is-intro-frame');
      // 맨 위 칸(ㄱ)의 오행 설명도 원판을 돌렸을 때처럼 왼쪽부터 드러나게: 소개 동안 이미 끝난 나타남을 다시 시작
      const firstInfo = elementEls.find((e) => e.classList.contains('is-active'));
      if (firstInfo) firstInfo.classList.remove('is-active');
      void penta.offsetWidth;
      // 설명 칸 전체가 떠오르기 시작한 뒤에 드러나게 조금 늦춤 (그새 원판을 돌렸으면 돌린 쪽이 이미 보이고 있음)
      if (firstInfo) setTimeout(() => {
        if (!elementEls.some((e) => e.classList.contains('is-active'))) firstInfo.classList.add('is-active');
      }, reduce ? 0 : 350);
      frameEls.forEach((n) => { n.style.transition = ''; });
      intro.classList.add('is-leaving', 'is-gone');
      setTimeout(() => intro.remove(), reduce ? 0 : 550);
      setTimeout(() => penta.classList.remove('is-landed'), 1300);
      busy = false;
      say('');
      svg.focus({ preventScroll: true });
    }

    // 긋기: 누르면 먹선이 시작되고, 끌면 따라 그어지고, 떼면 그 획으로 흐름이 시작됨. 흐르는 중에 누르면 건너뜀
    function onKey(e) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Escape') return;
      // 아래 About project · Share · Language 를 쓰는 중이면 그쪽 키로 둠 (창 닫기 Esc 등)
      if (document.querySelector('dialog[open]') || e.target.closest?.('.main-links')) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat || ended) return;
      if (state === 'play') skip();
      else if (state === 'idle') { // 가운데에 점(·)을 찍은 것으로
        stroke = { id: null, pts: [[W / 2, H / 2]] };
        downAt = performance.now();
        state = 'draw';
        start();
      }
    }
    intro.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (ended) return;
      if (state === 'play') { skip(); return; }
      if (state !== 'idle') return;
      state = 'draw';
      downAt = performance.now();
      stroke = { id: e.pointerId, pts: [[e.clientX, e.clientY]] };
      try { intro.setPointerCapture(e.pointerId); } catch (_) { /* 못 잡아도 그리기는 됨 */ }
    });
    intro.addEventListener('pointermove', (e) => {
      if (state !== 'draw' || e.pointerId !== stroke.id) return;
      const list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      for (const c of list.length ? list : [e]) {
        const last = stroke.pts[stroke.pts.length - 1];
        if (Math.hypot(c.clientX - last[0], c.clientY - last[1]) >= 1.5) stroke.pts.push([c.clientX, c.clientY]);
      }
    });
    const release = (e) => {
      if (state !== 'draw' || e.pointerId !== stroke.id || ended) return;
      start();
    };
    intro.addEventListener('pointerup', release);
    intro.addEventListener('pointercancel', release);
    window.addEventListener('keydown', onKey, true);
  }
})();

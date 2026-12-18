/* ㅁ 흙더미 (土 · 쌓임 · 모임) — 원판의 ㅁ 칸을 누르면 열림 (js/penta.js)
   흙은 아래로 갈수록 눌려 무겁다.
   · 왼쪽 설명 칸을 뺀 나머지(오른쪽 위 음양 버튼 밑까지)를 ㅁ 이 흙처럼 가득 채움.
     획 수가 곧 무게: ㅁ(0) → ㅂ(1) → ㅍ(2) → ㅃ(3), 무거울수록 진함
   · 쌓기: 칸을 톡 누르면 획 하나, 꾹 누르고 있으면 계속 부어짐 (ㅃ 에서 멈춤)
   · 골 긋기: 누른 채 그으면 골이 파이고 흙 글자가 양옆으로 밀려 둑처럼 쌓임. 무거울수록 덜 밀림
   · 깊은 흙: 땅 밑에는 ㅂ, 그 밑에 ㅍ, 그 밑에 ㅃ 가 깔려 있음. 위의 흙을 밀어내면 밑의 흙이 올라옴. ㅃ 까지 밀어내면 맨바닥(빈 땅)이 드러남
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
  const TONE = [0.24, 0.58, 0.8, 0.95]; // 맨 위 ㅁ 은 옅게, 깊은 층(ㅂ ㅍ ㅃ)일수록 확 진하게 → 파인 곳이 또렷
  const POP = 420;    // 획을 받은 칸이 진하게 톡 튀었다 돌아오는 시간(ms)
  const POUR = 240;   // 꾹 누르고 있을 때 획이 하나씩 부어지는 간격(ms)

  // 안내 글 [한국어, 영어]
  const T = {
    start: ['칸을 눌러 흙에 획을 얹어 보세요 · 꾹 누르고 있으면 계속 부어집니다 · 손으로 그으면 골이 파입니다',
      'Tap the cells to add strokes to the soil · hold to keep pouring · draw your hand through it to carve a furrow'],
    deep: ['밀려난 흙 밑에서 더 무거운 흙이 올라옵니다 · 같은 자리를 다시 그으면 ㅍ, 그 밑에 ㅃ, 끝까지 파면 맨바닥이 드러납니다',
      'Heavier soil rises from under the soil you pushed away · carve the same spot again for ㅍ, then ㅃ, and dig through to reach bare ground'],
    fresh: ['새 땅입니다', 'Fresh ground'],
    // 안내 동작의 작은 글씨
    gDig: ['누른 채 긋기', 'Press and drag'],
    gTap: ['톡 누르기', 'Tap'],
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
  /* 땅은 층으로 되어 있음: 맨 위 ㅁ, 그 밑에 ㅂ, 더 밑에 ㅍ, 맨 밑에 ㅃ (아래로 갈수록 눌려 무거움).
     흙알(grain) 하나하나가 따로 움직임. 칸마다 지금 드러난 층의 깊이(depth)와, 그 자리를 덮고 있는 흙알(cover)을 기억함.
     손으로 그어 덮고 있던 흙알이 밀려나면, 그 자리 밑의 층에서 다음 흙알이 올라옴 */
  let W = 0, H = 0, dpr = 1, cell = 26, cols = 0, rows = 0, ox = 0, oy = 0;
  let grains = [];                 // { bx, by: 처음 자리(칸 배수) · mx, my / tx, ty: 밀린 만큼(칸 배수, 그려지는 · 목표)
                                   //   r / tr: 기울기(그려지는 · 목표) · s: 크기 · n: 글자 0 ㅁ 1 ㅂ 2 ㅍ 3 ㅃ
                                   //   bold: 획을 얹은 흙알(굵은 획) · pop: 획을 받은 때 · born: 밑에서 올라온 때 }
  let depth = new Int8Array(0);    // 칸마다 드러난 층 0~3, 4 는 맨바닥 (덮은 흙 없음)
  let cover = [];                  // 칸마다 그 자리를 덮고 있는 흙알
  // 불규칙한 배치: 흙알마다 칸 가운데에서 비켜난 정도(칸 배수) · 기울기(라디안) · 크기 배수
  const JIT = 0.3, TILT = 0.38;
  const FURROW = 1.25;                  // 손가락이 파는 골의 반폭 (칸 배수)
  const RIDGE = 1.2;                   // 골 양옆에 쌓이는 둑의 폭 (칸 배수)
  const PUSH_MAX = 3.2;                // 제 자리에서 밀려날 수 있는 가장 먼 거리 (칸 배수)
  const EASE = 9;                      // 목표 자리로 따라가는 빠르기 (1/s, 클수록 빨리)
  const HEAVY = [1, 0.8, 0.6, 0.45];   // 무거울수록(ㅁ → ㅃ) 덜 밀림. ㅃ 를 밀어내면 그 밑은 맨바닥(빈 땅)
  const UNCOVER = 0.7;                 // 덮고 있던 흙알이 이만큼(칸 배수) 밀려나면 밑의 흙이 올라옴
  const RISE = 520;                    // 밑의 흙이 올라오는 시간(ms)
  const SETTLE = 700;                  // 올라온 흙은 이 시간 동안은 밀리지 않음 (한 번 그어 한 층씩)
  const sprites = [[], []];        // [가는 획, 굵은 획][ㅁ ㅂ ㅍ ㅃ]
  let spriteSize = 0;
  let kc = 0;                      // 키보드 칸
  let kbdAt = -1e9;                // 키보드를 마지막으로 쓴 때 (칸 테두리 보임)

  const tri = () => rand() + rand() - 1; // -1~1, 가운데에 몰림 (대부분 조금, 가끔 많이 비켜남)
  function makeGrain(c, r, n, now) {
    const rot = tri() * TILT;
    return {
      bx: c + 0.5 + tri() * JIT, by: r + 0.5 + tri() * JIT,
      mx: 0, my: 0, tx: 0, ty: 0, r: rot, tr: rot, s: 0.78 + rand() * 0.4,
      n, bold: 0, pop: -1e9, born: now,
    };
  }
  // 처음 땅: 맨 위는 모두 ㅁ
  function newSoil() {
    grains = [];
    depth = new Int8Array(cols * rows);
    cover = new Array(cols * rows).fill(null);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const g = makeGrain(c, r, 0, -1e9);
        grains.push(g);
        cover[r * cols + c] = g;
      }
    }
  }
  const gx = (g) => ox + (g.bx + g.mx) * cell;
  const gy = (g) => oy + (g.by + g.my) * cell;

  /* 골 긋기 (손가락으로 흙에 골을 긋듯): 누른 채 그은 선을 따라
     골이 파이고, 골 안의 흙알은 가까운 옆쪽으로 비켜나 골 가장자리에 둑처럼 쌓임.
     둑 바로 바깥의 흙도 조금 밀려나 둑이 두툼해짐. 무거울수록 덜 밀림. 밀리며 살짝 돌아감.
     덮고 있던 흙알이 밀려난 칸에서는 밑의 층이 올라옴 */
  function pushAt(x0, y0, x1, y1) {
    const dx = (x1 - x0) / cell, dy = (y1 - y0) / cell; // 이제부터 칸 배수로
    const len = Math.hypot(dx, dy);
    if (!len) return;
    const ux = dx / len, uy = dy / len;
    const ax0 = (x0 - ox) / cell, ay0 = (y0 - oy) / cell;
    const G = FURROW, RID = RIDGE, reach = G + RID;
    const xmin = Math.min(ax0, ax0 + dx) - reach, xmax = Math.max(ax0, ax0 + dx) + reach;
    const ymin = Math.min(ay0, ay0 + dy) - reach, ymax = Math.max(ay0, ay0 + dy) + reach;
    const now = performance.now();
    for (let k = 0; k < grains.length; k++) {
      const g = grains[k];
      const px = g.bx + g.tx, py = g.by + g.ty; // 지금(목표) 자리
      if (px < xmin || px > xmax || py < ymin || py > ymax) continue;
      const heavy = HEAVY[g.n];
      if (!heavy || now - g.born < SETTLE) continue;
      // 손이 지나간 선분에서 가장 가까운 점
      const t = clamp((px - ax0) * ux + (py - ay0) * uy, 0, len);
      const nx = ax0 + ux * t, ny = ay0 + uy * t;
      let ex = px - nx, ey = py - ny;
      let d = Math.hypot(ex, ey);
      if (d >= reach) continue;
      if (d < 0.001) { // 선 바로 위: 아무 옆으로
        const side = k % 2 ? 1 : -1;
        ex = -uy * side; ey = ux * side; d = 0;
      } else { ex /= d; ey /= d; }
      let qx, qy; // 옮겨 갈 자리
      if (d < G) {
        // 골 안: 가장자리 바로 바깥으로 (조금씩 다른 거리 → 둑이 고르지 않게, 골 가까이에 더 많이)
        const to = G + RID * (0.05 + 0.75 * Math.pow(((k * 7919) % 100) / 100, 1.4));
        qx = nx + ex * to + ux * 0.25; // 손이 가는 쪽으로도 살짝 끌려감
        qy = ny + ey * to + uy * 0.25;
      } else {
        // 둑 자리: 원래 거기 있던 흙만 새로 밀려온 흙에 눌려 조금 바깥으로
        // (이미 밀려와 쌓인 흙은 그대로 둠 → 둑이 한 줄로 몰리지 않고 두툼하게 남음)
        if (Math.hypot(g.tx, g.ty) > 0.4) continue;
        const kk = (1 - (d - G) / RID) * 0.35;
        qx = px + ex * RID * kk;
        qy = py + ey * RID * kk;
      }
      g.tx += (qx - px) * heavy;
      g.ty += (qy - py) * heavy;
      // 긋는 소리: 이번에 밀린 흙의 양 (무거운 흙을 밀면 낮고 둔탁하게)
      const mv = Math.hypot(qx - px, qy - py) * heavy;
      rustle += mv;
      rustleN += mv * g.n;
      const m = Math.hypot(g.tx, g.ty);
      if (m > PUSH_MAX) { g.tx *= PUSH_MAX / m; g.ty *= PUSH_MAX / m; }
      g.tr = clamp(g.tr + (ex * uy - ey * ux) * heavy * 0.12, -1.2, 1.2); // 밀려난 쪽으로 살짝 돌아감
    }
    // 덮고 있던 흙알이 밀려난 칸: 밑의 층이 올라옴
    const cA = Math.max(0, Math.floor(xmin)), cB = Math.min(cols - 1, Math.floor(xmax));
    const rA = Math.max(0, Math.floor(ymin)), rB = Math.min(rows - 1, Math.floor(ymax));
    for (let r = rA; r <= rB; r++) {
      for (let c = cA; c <= cB; c++) {
        const i = r * cols + c;
        const g = cover[i];
        if (!g || Math.hypot(g.tx, g.ty) < UNCOVER) continue;
        if (depth[i] >= 3) { // ㅃ 까지 밀어냄: 더 올라올 흙이 없어 맨바닥이 드러남
          depth[i] = 4;
          cover[i] = null;
          continue;
        }
        depth[i]++;
        const ng = makeGrain(c, r, depth[i], now);
        grains.push(ng);
        cover[i] = ng;
        if (!seenDeep) { seenDeep = true; showRule('가획'); hint(t('deep')); }
        else if (depth[i] === 3) showRule('병서');
      }
    }
  }
  let seenDeep = false;
  // 그려지는 자리를 목표 자리로 부드럽게 (매 프레임)
  let easeAt = 0;
  function easePush(now) {
    const dt = Math.min(0.1, (now - easeAt) / 1000);
    easeAt = now;
    if (dt <= 0) return;
    const f = 1 - Math.exp(-EASE * dt);
    for (const g of grains) {
      const ex = g.tx - g.mx, ey = g.ty - g.my, er = g.tr - g.r;
      if (ex * ex + ey * ey < 1e-6 && er * er < 1e-6) continue;
      g.mx += ex * f;
      g.my += ey * f;
      g.r += er * f;
    }
  }

  // 땅의 자리: 왼쪽 설명 칸(돌아가기·저장 버튼 포함)을 뺀 오른쪽 전부를 위에서 아래까지 칸으로 채움.
  // 오른쪽 위 음양 버튼 자리까지 흙으로 채움 (버튼은 흙 위에 떠 있음). 좁은 화면은 설명 아래부터.
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.body.clientWidth;
    H = document.body.clientHeight;
    // 크기가 같으면 다시 정하지 않음 (캔버스 크기를 정하면 그림이 지워져, 들어가고 나올 때 한 번 깜빡였음)
    const cw = Math.round(W * dpr), chh = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }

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
    cell = clamp(Math.min(fw, fh) / 28, 18, 36 * Math.max(1, Math.min(W / 1920, H / 1080))); // 칸 (글자 수 · 크기): 나눌 수가 작을수록 글자가 적고 큼
    const c = Math.max(6, Math.floor(fw / cell));
    const r = Math.max(6, Math.floor(fh / cell));
    let fresh = false;
    if (c !== cols || r !== rows) {
      cols = c;
      rows = r;
      fresh = true;
      kc = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    }
    ox = Math.round(left + (fw - cols * cell) / 2);
    oy = Math.round(top + (fh - rows * cell) / 2);

    if (fresh) newSoil(); // 칸 수가 바뀌면 새 땅
    fam = getComputedStyle(document.body).fontFamily;
    makeSprites();
  }

  // 글자 모양: 손으로 그린 선 대신 사이트 글꼴(Pretendard)의 진짜 ㅁ ㅂ ㅍ ㅃ 를 씀
  // (선으로 그린 ㅁ 은 그냥 네모처럼 보였음). 깊은 층일수록 굵은 글꼴, 획을 얹은 흙알(bold)은 한 단계 더 굵게
  const CHARS = ['ㅁ', 'ㅂ', 'ㅍ', 'ㅃ'];
  const WEIGHT = [400, 500, 600, 700];
  const weightOf = (bold, n) => Math.min(900, WEIGHT[n] + (bold ? 200 : 0));
  const GLYPH = 0.6; // 칸 대비 글자 크기 (ㅂ 의 잉크 높이 = 칸 × GLYPH × 0.8)
  const meta = [[], []]; // 저장(SVG)용: 글자 크기와, 잉크 가운데를 (0,0)에 두는 글자 자리
  function makeSprites() {
    const L = cell * GLYPH;
    spriteSize = Math.ceil(L * 1.6);
    const font = (wt, px) => `${wt} ${px}px ${fam}`;
    // 글자 크기: ㅂ 의 잉크 높이를 기준으로 네 글자 모두 같은 크기 (글꼴의 제 비율 그대로)
    const mc = (sprites[0][0] || document.createElement('canvas')).getContext('2d');
    mc.font = font(400, 100);
    const mb = mc.measureText('ㅂ');
    const px = (100 * L * 0.8) / Math.max(1, mb.actualBoundingBoxAscent + mb.actualBoundingBoxDescent);
    for (let w = 0; w < 2; w++) {
      for (let n = 0; n < 4; n++) {
        const s = sprites[w][n] || document.createElement('canvas');
        s.width = Math.ceil(spriteSize * dpr);
        s.height = Math.ceil(spriteSize * dpr);
        const c = s.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, spriteSize, spriteSize);
        c.font = font(weightOf(w, n), px);
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        const m = c.measureText(CHARS[n]);
        // 잉크의 가운데가 그림 가운데에 오게
        const x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
        const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        c.fillStyle = FG;
        c.fillText(CHARS[n], spriteSize / 2 + x, spriteSize / 2 + y);
        meta[w][n] = { px, x, y, wt: weightOf(w, n) };
        sprites[w][n] = s;
      }
    }
  }
  // 굵기마다 글꼴 파일이 따로라, 다 받아진 뒤에 한 번 더 그림 (처음엔 대신 글꼴로 그려질 수 있음)
  if (document.fonts) {
    Promise.all([400, 500, 600, 700, 800, 900].map((wt) => document.fonts.load(`${wt} 20px Pretendard`, CHARS.join(''))))
      .then(() => { if (spriteSize) makeSprites(); }).catch(() => {});
  }

  const cellAt = (x, y) => {
    const c = Math.floor((x - ox) / cell);
    const r = Math.floor((y - oy) / cell);
    return c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : -1;
  };

  /* ---------- 설명 · 안내 ---------- */
  // 왼쪽 설명: 방금 손으로 한 일이나 안내 동작이 보여 주는 원리 하나만 (다른 것이 올 때까지 남음). 처음엔 없음
  let ruleNow = '';
  function showRule(name) {
    if (!rulesEl || name === ruleNow) return;
    ruleNow = name;
    rulesEl.querySelectorAll('.rule').forEach((el) => el.classList.toggle('is-active', el.dataset.rule === name));
  }
  // 안내는 화면에 띄우지 않고 화면 읽기 프로그램에만 알림 (화면에서는 왼쪽 설명 카드가 대신함)
  function hint(text) {
    if (live && earthOn()) live.textContent = text;
  }

  /* ---------- 소리 (처음 손을 댄 뒤에 켜짐) ---------- */
  // 공용 소리 엔진(js/audio.js)의 흙 출구로 나감 → 흙 화면을 나가면 땅 울림도 바로 줄어듦. 없으면 소리만 안 남
  let ac = null, dest = null;
  function audio() {
    const HA = window.hangulAudio;
    const c = HA ? HA.ctx() : null; // 멈춰 있으면 깨움
    if (c && !ac) { ac = c; dest = HA.out('earth'); }
    return ac;
  }
  /* 흙 만지는 소리: 손바닥으로 흙을 쓸 때 나는 낮고 부드러운 '쓱 · 스윽'.
     높은 소리(딱딱 튀는 알갱이)는 거의 없이, 둔하게 걸러진 잡음이 손의 마찰처럼 잘게 일렁이고
     끊김 없이 되풀이하며 밀린 흙의 양만큼만 작게 들림.
     무거운 흙(ㅂ ㅍ ㅃ)을 밀면 더 낮고 둔탁하게 */
  let rustle = 0, rustleN = 0, rustleLv = 0, rustleAt = 0, bed = null;
  function makeBed() {
    const sr = ac.sampleRate, n = sr * 2;
    const buf = ac.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    // 바탕: 고운 모래를 쓸듯 부드러운 잡음 (흰 잡음을 둔하게 걸러 '스' 에 가깝게).
    // 예전엔 1초에 수십 번 세기가 툭툭 바뀌어 알갱이가 부딪는 '블록' 소리처럼 들렸음 →
    // 이제는 1초에 서너 번쯤 천천히 숨 쉬듯 일렁이기만 함 (끊기는 결 없이)
    let b = 0, b2 = 0, env = 0.6, envTo = 0.6, envLeft = 0;
    for (let i = 0; i < n; i++) {
      b += 0.18 * ((rand() * 2 - 1) - b);
      b2 += 0.5 * (b - b2); // 한 번 더 걸러 거친 기운을 덜어냄
      if (--envLeft <= 0) { envTo = 0.55 + rand() * 0.45; envLeft = Math.floor(sr * (0.18 + rand() * 0.2)); }
      env += (envTo - env) * 0.00008;
      d[i] = b2 * env * 2.4;
    }
    // 되풀이 이음매: 끝과 처음을 살짝 겹쳐 부드럽게
    const X = Math.floor(sr * 0.02);
    for (let i = 0; i < X; i++) { const k = i / X; d[i] = d[i] * k + d[n - X + i] * (1 - k); }
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.loopEnd = (n - X) / sr;
    const hi = ac.createBiquadFilter();
    hi.type = 'highpass'; hi.frequency.value = 260; hi.Q.value = 0.4;
    const lo = ac.createBiquadFilter();
    lo.type = 'lowpass'; lo.frequency.value = 1100; lo.Q.value = 0.3;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(hi); hi.connect(lo); lo.connect(g); g.connect(dest);
    src.start();
    bed = { g, lo };
  }
  function updateRustle(now) {
    const dt = Math.min(0.1, (now - rustleAt) / 1000);
    rustleAt = now;
    const heavyAvg = rustle > 0 ? rustleN / rustle : 0;      // 밀린 흙의 평균 무게 0~3
    const want = dt > 0 ? Math.min(1, rustle / dt / 18) : 0; // 1초에 밀린 흙의 양 → 0~1
    rustle = 0;
    rustleN = 0;
    // 흙알이 밀리는 양은 프레임마다 들쭉날쭉 → 느리게 따라가 툭툭 끊기지 않고 스르르 이어지게
    rustleLv += (want - rustleLv) * Math.min(1, dt * (want > rustleLv ? 6 : 2.5));
    if (!ac) return;
    if (!bed) makeBed();
    const t = ac.currentTime;
    // 작게: 가장 세게 그어도 은은하게 (스르르 커졌다 스르르 잦아듦)
    bed.g.gain.setTargetAtTime(earthOn() ? 0.14 * Math.sqrt(rustleLv) : 0, t, 0.18);
    bed.lo.frequency.setTargetAtTime(1100 - 180 * heavyAvg, t, 0.25);
  }
  /* ---------- 쌓기 ---------- */
  // 칸을 누르면 그 자리를 덮고 있는 흙알에 획 하나: ㅁ → ㅂ → ㅍ(가획) → ㅃ(병서). ㅃ 에서 멈춤
  function addGrain(i) {
    if (i < 0) return;
    const g = cover[i];
    if (!g || g.n >= 3) return;
    g.n++;
    g.pop = performance.now();
    g.bold = 1;
    showRule(g.n === 3 ? '병서' : '가획');
  }

  /* ---------- 손짓: 누르기 · 꾹 누르기 · 긋기 ---------- */
  // 누르면 획 하나, 그대로 꾹 누르고 있으면 계속 부어짐. 누른 채 움직이면 붓지 않고 골만 그음
  let press = null; // { id, cell, x, y, lastAt, moved }
  canvas.addEventListener('pointerdown', (e) => {
    if (!earthOn() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    audio();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 이미 사라진 포인터 */ }
    const i = cellAt(e.clientX, e.clientY);
    press = { id: e.pointerId, cell: i, x: e.clientX, y: e.clientY, lastAt: performance.now(), moved: false };
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY }; // 누른 자리부터 골을 긋기 시작
    kbdAt = -1e9;
    touched = true;
    lastInput = performance.now();
    // 획은 움직이지 않고 눌렀다 뗄 때(또는 꾹 누르고 있을 때) 얹힘 — 누른 채 그으면 골만 파임
  });
  let hand = null; // 손의 마지막 자리 (골 긋기)
  canvas.addEventListener('pointermove', (e) => {
    // 누른 채 움직일 때만 골이 파임 (마우스를 누르지 않고 지나가기만 하면 그대로)
    if (earthOn() && press && press.id === e.pointerId) {
      lastInput = performance.now();
      if (hand && hand.id === e.pointerId) pushAt(hand.x, hand.y, e.clientX, e.clientY);
      hand = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
    if (press && e.pointerId === press.id && !press.moved
      && Math.hypot(e.clientX - press.x, e.clientY - press.y) > cell * 0.5) press.moved = true;
  });
  const release = (e) => {
    if (press && e.pointerId === press.id) {
      if (!press.moved && !press.poured) addGrain(press.cell); // 톡 누르고 뗌: 획 하나
      press = null;
    }
    if (hand && hand.id === e.pointerId) hand = null; // 떼면 다음엔 새로 시작
  };
  canvas.addEventListener('pointerleave', (e) => { if (hand && hand.id === e.pointerId) hand = null; });
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // 키보드: 방향키로 칸을 옮기고 Space·Enter 로 얹음 (누르고 있으면 부어짐)
  window.addEventListener('keydown', (e) => {
    if (!earthOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, dialog')) return;
    const k = e.key;
    lastInput = performance.now();
    touched = true;
    if (k === 'r' || k === 'R') { reset(); hint(t('fresh')); return; }
    const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[k];
    if (mv) {
      e.preventDefault();
      const c = clamp((kc % cols) + mv[0], 0, cols - 1);
      const r = clamp(Math.floor(kc / cols) + mv[1], 0, rows - 1);
      kc = r * cols + c;
      kbdAt = performance.now();
      if (press && press.id === 'key') { press.cell = kc; press.lastAt = kbdAt; addGrain(kc); }
      return;
    }
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      audio();
      kbdAt = performance.now();
      press = { id: 'key', key: k, cell: kc, x: 0, y: 0, lastAt: kbdAt, moved: false };
      addGrain(kc);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (press && press.id === 'key' && e.key === press.key) press = null;
  });

  /* ---------- 안내 동작 (나무·연못·쇠처럼) ----------
     처음 들어와 잠깐, 또는 한 번 해 본 뒤 오래 멈추면 땅 위에 옅은 손끝과 글자로 차례로 보여 줌:
       ① 누른 채 긋기 → 골이 파이며 밑의 ㅂ 이 드러남 (가획 카드)
       ② 톡 누르기 → 흙알에 획이 하나씩: ㅂ → ㅍ (가획 카드) → ㅃ (병서 카드)
     화면을 누르거나 키를 누르면 바로 사라짐 */
  const G_FIRST = 2400, G_IDLE = 9000;   // 안내가 나오기까지 (ms): 처음 / 한 번 해 본 뒤
  const G_PHASE = 3400, G_GAP = 350;     // 한 장면 길이 · 장면 사이 쉼 (ms)
  const G_KINDS = ['dig', 'tap'];
  const TAPS = [500, 1350, 2200];        // 톡 누르는 때 (ms)
  let lastInput = 0, touched = false, guideAt = 0, fam = 'sans-serif';
  const guide = { a: 0, i: -1, t0: 0, sc: null };
  const smooth = (v) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  function guideScene(kind) {
    if (!cols || !rows) return null;
    const cr = Math.floor(rows / 2);
    if (kind === 'dig') {
      const c0 = Math.max(1, Math.floor(cols / 2) - 4), c1 = Math.min(cols - 2, Math.floor(cols / 2) + 4);
      const y = oy + (cr + 0.5) * cell;
      return { kind, x0: ox + (c0 + 0.5) * cell, x1: ox + (c1 + 0.5) * cell, y, c0, c1, r: cr };
    }
    const i = cr * cols + Math.min(cols - 1, Math.floor(cols / 2) + 2);
    const g = cover[i];
    return g ? { kind, x: gx(g), y: gy(g), r: g.r } : null;
  }
  // 손끝: 누르는 순간 작은 원이 퍼지고, 누르고 있는 동안 점
  function finger(x, y, sinceDown, down, alpha) {
    ctx.fillStyle = ctx.strokeStyle = FG;
    if (sinceDown >= 0 && sinceDown < 450) {
      const k = sinceDown / 450;
      ctx.globalAlpha = alpha * 0.8 * (1 - k);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, cell * (0.25 + 0.7 * k), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha * (down ? 1 : 0.6);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, cell * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
  function gLabel(text, x, y, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = FG;
    ctx.font = `600 ${Math.round(Math.max(15, cell * 0.62))}px ${fam}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(text, x, y);
  }
  // 옅은 흙알 그림 (굵은 획, 크게)
  function ghostGrain(n, x, y, r, s, alpha) {
    const half = spriteSize / 2;
    ctx.globalAlpha = alpha;
    const cs = Math.cos(r) * s * dpr, sn = Math.sin(r) * s * dpr;
    ctx.setTransform(cs, sn, -sn, cs, x * dpr, y * dpr);
    ctx.drawImage(sprites[1][n], -half, -half, spriteSize, spriteSize);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawGuide(now) {
    const dt = Math.min(0.1, (now - guideAt) / 1000);
    guideAt = now;
    let want = earthOn() && !press && now - lastInput > (touched ? G_IDLE : G_FIRST);
    if (want && (!guide.sc || now - guide.t0 > G_PHASE + G_GAP)) {
      guide.i = (guide.i + 1) % G_KINDS.length;
      guide.sc = guideScene(G_KINDS[guide.i]);
      guide.t0 = now;
      if (!guide.sc) want = false;
    }
    guide.a += ((want ? 1 : 0) - guide.a) * (1 - Math.exp(-dt / (want ? 0.25 : 0.09)));
    if (!want && guide.a < 0.02) { guide.a = 0; guide.sc = null; return; }
    const S = guide.sc;
    const tp = now - guide.t0;
    if (!S || tp > G_PHASE) return;
    const fade = guide.a * smooth(tp / 200) * (1 - smooth((tp - (G_PHASE - 400)) / 400));
    if (S.kind === 'dig') {
      // 누른 채 왼쪽에서 오른쪽으로 그음: 지나간 자리에 밑의 ㅂ 이 옅게 드러남
      const k = smooth((tp - 400) / 1800);
      const x = lerp(S.x0, S.x1, k);
      for (let c = S.c0; c <= S.c1; c++) {
        const cx = ox + (c + 0.5) * cell;
        if (cx > x) break;
        const e = smooth((x - cx) / (cell * 1.5));
        ghostGrain(1, cx, S.y + cell * 0.25 * (1 - e), 0, 0.9 + 0.2 * e, 0.6 * fade * e);
      }
      if (fade > 0.3) showRule('가획');
      finger(x, S.y, tp - 250, tp > 250 && tp < 2300, 0.6 * fade);
      gLabel(t('gDig'), x, S.y - cell * 0.9, 0.75 * fade * smooth((tp - 250) / 300));
    } else {
      // 같은 흙알을 톡, 톡, 톡: ㅂ → ㅍ → ㅃ (마지막은 병서)
      let n = 0, last = -1e9;
      for (const at of TAPS) if (tp >= at) { n++; last = at; }
      if (n) {
        const pk = clamp(1 - (tp - last) / 420, 0, 1);
        ghostGrain(n, S.x, S.y, S.r, 1.5 + 0.5 * pk * pk, 0.65 * fade);
        if (fade > 0.3) showRule(n === 3 ? '병서' : '가획');
      }
      const next = TAPS.find((at) => at > tp - 120);
      const down = next !== undefined && Math.abs(tp - next) < 120;
      finger(S.x + cell * 0.9, S.y + cell * 0.9, last === -1e9 ? -1 : tp - last, down, 0.6 * fade);
      gLabel(t('gTap'), S.x, S.y - cell * 1.3, 0.75 * fade * smooth((tp - 200) / 300));
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 그리기 ---------- */
  let onAt = -1e9;
  function frame(now) {
    requestAnimationFrame(frame);
    if (earthOn()) onAt = now;
    else if (now - onAt > 1200) return; // 원판에 있을 땐 쉼 (땅이 스르르 사라지는 동안은 계속 그림)
    easePush(now);
    updateRustle(now);
    if (press && !press.moved && press.cell >= 0 && now - press.lastAt >= POUR) {
      press.lastAt = now;
      press.poured = true;
      addGrain(press.cell);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const half = spriteSize / 2;
    for (const g of grains) {
      const x = gx(g);
      let y = gy(g);
      let a = TONE[g.n];
      let s = g.s;
      // 밀려나 둑에 쌓인 흙은 조금 진하게 (겹쳐 쌓인 느낌)
      const pm = Math.hypot(g.mx, g.my);
      if (pm > 0.3) a = Math.min(1, a * (1 + 0.55 * Math.min(1, (pm - 0.3) / 1.2)));
      // 밑에서 올라옴: 작고 옅게 조금 아래에서 → 제자리로 (흐림 없이)
      const bt = now - g.born;
      if (bt >= 0 && bt < RISE) {
        const k = bt / RISE;
        const e = 1 - Math.pow(1 - k, 3);
        a *= e;
        s *= 0.55 + 0.45 * e;
        if (!reduce) y += cell * 0.35 * (1 - e);
      }
      // 획을 받은 흙알: 진하게 톡 튀어 올랐다가 제 진하기로
      const pt = now - g.pop;
      if (pt >= 0 && pt < POP) {
        const k = 1 - pt / POP;
        a = lerp(a, 1, k);
        s *= 1 + 0.55 * k * k;
      }
      if (a <= 0.005) continue;
      ctx.globalAlpha = a;
      // 제 자리·기울기·크기로 (save/restore 없이 변환만 바꿔 빠르게)
      const cs = Math.cos(g.r) * s * dpr, sn = Math.sin(g.r) * s * dpr;
      ctx.setTransform(cs, sn, -sn, cs, x * dpr, y * dpr);
      ctx.drawImage(sprites[g.bold][g.n], -half, -half, spriteSize, spriteSize);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 키보드 칸
    if (now - kbdAt < 4000 && kc >= 0 && kc < cols * rows) {
      const c = kc % cols, r = (kc - c) / cols;
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = FG;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox + c * cell + 1, oy + r * cell + 1, cell - 2, cell - 2);
    }
    drawGuide(now);
    ctx.globalAlpha = 1;
  }

  /* ---------- 저장: 지금 땅의 글자들을 SVG 로 ---------- */
  function soilSVG() {
    const f = (x) => +x.toFixed(2);
    const out = [];
    for (const g of grains) {
      const n = g.n, mt = meta[g.bold][n];
      if (!mt) continue;
      out.push(`  <text transform="translate(${f(gx(g))} ${f(gy(g))}) rotate(${f((g.r * 180) / Math.PI)}) scale(${f(g.s)})" x="${f(mt.x)}" y="${f(mt.y)}" font-size="${f(mt.px)}" font-weight="${mt.wt}" fill-opacity="${TONE[n]}">${CHARS[n]}</text>`);
    }
    // 땅 부분만 (왼쪽 설명 칸은 빼고), 둘레에 반 칸 여백
    const m = Math.round(cell / 2);
    const vx = Math.round(ox - m), vy = Math.round(oy - m);
    const vw = Math.round(cols * cell + m * 2), vh = Math.round(rows * cell + m * 2);
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw * 2}" height="${vh * 2}">`,
      `  <title>ㅁ 흙더미</title>`,
      `  <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${BG}"/>`,
      `  <g fill="${FG}" font-family="Pretendard, 'Noto Sans KR', sans-serif">`,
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
    press = null;
    newSoil();
    seenDeep = false;
    showRule(''); // 처음엔 설명 없이 (안내 동작이나 손으로 한 일에 따라 원리 카드가 뜸)
    touched = false;
    lastInput = performance.now();
    Object.assign(guide, { a: 0, i: -1, t0: 0, sc: null });
  }
  window.hangulEarth = {
    // 들어갈 때: 새 땅 (나온 뒤 땅이 다 사라지고 나서도 부름)
    reset() { reset(); },
    // 땅이 열림 → 자리를 다시 맞추고 첫 안내
    land() {
      layout();
      setTimeout(() => { if (earthOn()) hint(t('start')); }, 600);
    },
    // 원판의 ㅁ ↔ 땅 한가운데 흙알 (js/penta.js 가 그 사이를 날려 보냄): 잉크 가운데 (x, y), 잉크 높이 h, 기울기 a
    glyph() {
      layout();
      const g = cover[Math.floor(rows / 2) * cols + Math.floor(cols / 2)];
      if (!g) return null;
      return { x: gx(g), y: gy(g), h: cell * GLYPH * g.s * 0.72, a: g.r, fade: true };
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

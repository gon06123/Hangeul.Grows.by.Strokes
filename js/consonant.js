/* 01 자음 — ㄱ 나무. 화면 아래 가운데의 ㄱ 에서 글자만으로 된 나무가 자란다.
   가지 끝에는 늘 기본자 ㄱ 이 돋고, 사람이 손으로 바꿔 줘야 나무가 자란다.
   · 가획: 가로로 한 획 그으면 그 획이 붙어 ㅋ → 그은 쪽으로 새 ㄱ 하나가 돋음 (한 갈래)
   · 병서: ㄱ 을 하나 더 쓰면(가로로 가다 꺾어 아래로) 같은 ㄱ 이 나란히 붙어 ㄲ → 새 ㄱ 둘이 돋음 (두 갈래)
   조작은 획 긋기 둘뿐이고, 글자를 맞힐 필요 없이 빈 곳 어디서 해도 됨: 지금 바꿀 층에서 그은 자리에 가장 가까운 ㄱ 이 바뀜.
   새 ㄱ 은 앞 글자의 70% 크기. 맨 끝 세대는 획 긋기(ㅋ)만 되고, 자리가 없으면 그 가지는 멈춘다.
   세대 물결: ㄱ 하나를 손으로 바꾸면, 같은 높이(세대)의 다른 ㄱ 들도 그 자리에서부터 옆으로 번지며 저절로 바뀐다.
   손으로 고른 글자를 70% 정도 따르고 30% 는 다른 글자가 된다(ㄲ 자리가 없으면 ㅋ). 그래서 한 층에 한 번씩,
   맨 아래부터 꼭대기까지 일곱 번이면 나무가 다 찬다. 위층에 새로 돋은 ㄱ 은 다시 손으로 바꿔 줘야 한다.
   더 바꿀 ㄱ 이 없을 때 빈 곳을 누르면 가지 끝마다 열매 ㆁ 이 맺힌다 (이체: ㄱ 과 같은 어금닛소리지만 ㅇ 의 모양을
   빌린 글자라, ㄱ 에서 자라지 않고 열매로 맺힘. 꼭지가 열매 꼭지). 한 번 더 누르면 열매가 똑똑 떨어져 땅에서 한 번 통 튀고
   화면 아래로 떨어져 나가며, 끝의 ㅋ 들은 낙엽처럼 떨어지고 다시 ㄱ 으로 돌아간다.
   키보드: 다 자란 뒤 Space/Enter 는 누르기와 같음. */
(() => {
  const canvas = document.getElementById('tree');
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live');
  const tr = (ko, en) => (document.documentElement.lang === 'en' ? en : ko); // 말에 맞춰 (js/lang.js)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MAX_GEN = 6;
  const ROOT = 220;                    // 맨 아래 ㄱ 크기 (설계 단위, 화면 높이 960 기준)
  const RATIO = 0.7;                   // 새 글자는 앞 글자의 70%
  const GROW = reduce ? 300 : 1100;    // 새 ㄱ 이 다 자라기까지(ms)
  const SHRINK = reduce ? 300 : 600;   // 시들어 들어가는 시간(ms)
  const CONV = reduce ? 200 : 520;     // ㄱ 이 ㅋ·ㄲ 으로 바뀌는 시간(ms)

  // 글자 모양 — 글자 크기 = 1, 원점 = 세로획 아래 가운데, 위쪽이 -y, +u 가 가로획이 뻗는 쪽
  // T·TH·ARM 은 measureShape() 가 페이지 글꼴(Pretendard SemiBold)의 ㄱ 을 재서 맞춤 → 원판의 ㄱ 과 같은 모양
  let T = 0.17;          // 세로획 굵기
  let TH = 0.17;         // 가로획 굵기
  let ARM = 0.86;        // ㄱ·ㅋ 가로획 끝
  const MID = -0.47;     // ㅋ 가운데 획 높이
  const MID_END = 0.96;  // ㅋ 가운데 획 끝 (위 가로획 끝 ARM 에 대한 비율 — 거의 같은 길이로)
  const KK_ARM1 = 0.62;  // ㄲ 이 된 본래 ㄱ 의 가로획 끝
  const KK_LEN2 = 0.62;  // 떨어져 나온 ㄱ 의 가로획 길이
  const KK_GAP = 0.075;  // 나란히 선 두 ㄱ 사이 틈
  // 떨어져 나온 ㄱ 의 세로획 자리: 본래 ㄱ 가로획 끝(+쪽) 또는 세로획(-쪽)에서 틈만큼 띄움
  const kkCopyAt = (side) => (side > 0 ? KK_ARM1 + KK_GAP + T / 2 : -T / 2 - KK_GAP - KK_LEN2);

  // 세대 물결
  const FOLLOW = 0.7;                    // 물결로 바뀌는 ㄱ 이 손으로 고른 글자를 따를 확률
  const WAVE_MS = reduce ? 0.3 : 1.3;    // 물결이 옆으로 번지는 빠르기 (설계 단위 1 만큼에 ms)
  const AUTO_WAIT = reduce ? 60 : 160;   // 물결이 닿은 ㄱ 이 바뀌기 시작하기까지 최소(ms), 여기에 조금씩 흩어짐

  // 글꼴 ㄱ 을 캔버스에 크게 써서 픽셀로 잼: 잉크 높이를 1 로 두고 세로획·가로획 굵기와 전체 폭
  function measureShape() {
    const px = 240, pad = 40;
    const cv = document.createElement('canvas');
    cv.width = cv.height = px + pad * 2;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.font = `600 ${px}px ${getComputedStyle(document.body).fontFamily}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ㄱ', cv.width / 2, cv.height / 2);
    const N = cv.width;
    const data = c.getImageData(0, 0, N, N).data;
    const ink = (x, y) => data[(y * N + x) * 4 + 3] > 127;
    let x0 = N, x1 = -1, y0 = N, y1 = -1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!ink(x, y)) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return;
    const h = y1 - y0 + 1, w = x1 - x0 + 1;
    let th = 0, tv = 0;
    const cx = Math.round(x0 + w * 0.3); // 가로획만 지나는 세로줄
    for (let y = y0; y <= y1; y++) if (ink(cx, y)) th++;
    const cy = Math.round(y0 + h * 0.6); // 세로획만 지나는 가로줄
    for (let x = x0; x <= x1; x++) if (ink(x, cy)) tv++;
    const t = tv / h, tH = th / h, arm = w / h - t / 2;
    if (t < 0.05 || t > 0.35 || tH < 0.05 || tH > 0.35 || arm < 0.4 || arm > 1.4) return; // 이상하게 재졌으면 그대로
    T = t; TH = tH; ARM = arm;
  }
  measureShape();
  if (document.fonts) {
    document.fonts.load('600 100px Pretendard', 'ㄱ').then(measureShape, () => {});
    document.fonts.ready.then(measureShape);
  }

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const seg = (p, a, b) => clamp01((p - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); // 살짝 튕기며 붙음
  const rand = Math.random;

  /* ---------- 소리: 파일 없이 Web Audio 로 만든 숲 소리 (악기 음 없이 잡음을 걸러 만든 자연음) ----------
     ㅋ 은 가지가 뻗으며 잎이 스치는 쉭 + 마른 가지 톡, ㄲ 은 두 가지라 두 번. 물결로 번지면 잎 스치는 소리가
     이어져 바람이 나무를 훑는 듯. 자리가 없으면 가지가 버티는 낮은 툭, 열매 ㆁ 은 맺힐 때 작게 톡 (꽃눈 터지듯),
     땅에 닿으면 흙에 둔하게 툭, 낙엽은 바람결처럼 커졌다 작아지는 사르륵. */
  const sfx = (() => {
    let ac = null, out = null, noise = null, lastAuto = 0;
    // 브라우저는 손으로 누르기 전에는 소리를 막으므로, 누를 때 깨움
    function wake() {
      if (!ac) {
        const HA = window.hangulAudio; // 공용 소리 엔진 (js/audio.js) — 없으면 소리만 안 남
        ac = HA ? HA.ctx() : null;
        if (!ac) return;
        out = ac.createGain();
        out.gain.value = 0.5;
        const comp = ac.createDynamicsCompressor();
        out.connect(comp);
        comp.connect(HA.out('tree')); // 나무 화면을 나가면 이 출구가 줄어듦
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    }
    const ready = () => ac && treeOn();
    const t0 = (delayMs) => ac.currentTime + Math.max(0, delayMs || 0) / 1000;
    // 사인파 하나: 빠르게 올라 dec 초 동안 사라짐 (f1 이 있으면 그 음까지 미끄러짐)
    function tone(t, f, vol, dec, f1, type = 'sine') {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec * 0.6);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + dec + 0.05);
    }
    // 거른 잡음 한 줌: 필터(type, f → f1, Q)를 지나 atk 초에 올라 dec 초에 사라짐
    function hiss(t, { type = 'bandpass', f, f1, Q = 1, vol, atk = 0.005, dec }) {
      const src = ac.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const fl = ac.createBiquadFilter();
      fl.type = type;
      fl.frequency.setValueAtTime(f, t);
      if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + atk + dec);
      fl.Q.value = Q;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dec);
      src.connect(fl);
      fl.connect(g);
      g.connect(out);
      src.start(t, rand() * 0.8); // 잡음 시작점을 흩어 매번 결이 조금씩 다름
      src.stop(t + atk + dec + 0.05);
    }
    const jit = (v, k = 0.15) => v * (1 + (rand() * 2 - 1) * k);
    // 잎 스치는 쉭: 높은 잡음이 살짝 올라갔다 내려앉음
    const leafy = (t, vol, dec = 0.28) =>
      hiss(t, { f: jit(2200), f1: jit(4200), Q: 0.7, vol, atk: 0.06, dec });
    // 차분한 스윽: 붓이나 손바닥이 종이를 쓸고 지나가는 마찰음 (바람처럼 뭉근하지 않게)
    //   - 결: 중고음 대역(약 1.5~3kHz)을 좁게 걸러 종이 사각거림의 '스' 를 만듦
    //   - 거칠기: 아주 느린 잡음으로 크기를 미세하게 흔들어, 표면을 문지르는 까슬한 질감을 줌
    //   - 몸통: 낮은 대역을 조금 섞어 손이 닿은 무게감 ('윽')
    //   - 크기: 부드러운 곡선으로 올라 쓸고 지나간 뒤 스르르 멈춤 (때리는 시작 없음)
    function swish(t, vol, dur = 0.5) {
      const atk = dur * 0.3;
      const end = t + dur;
      const src = ac.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      // 종이 결
      const hi = ac.createBiquadFilter();
      hi.type = 'bandpass';
      hi.Q.value = 1.4;
      hi.frequency.setValueAtTime(jit(1700, 0.08), t);
      hi.frequency.linearRampToValueAtTime(jit(2900, 0.08), t + atk); // 쓸어 나가며 밝아지고
      hi.frequency.linearRampToValueAtTime(jit(2000, 0.08), end);      // 끝에서 살짝 내려앉음
      // 손 무게
      const lo = ac.createBiquadFilter();
      lo.type = 'bandpass';
      lo.Q.value = 0.9;
      lo.frequency.value = jit(650, 0.1);
      const loG = ac.createGain();
      loG.gain.value = 0.45;
      // 까슬한 마찰 질감: 느린 잡음이 크기를 ±35% 흔듦
      const tex = ac.createGain();
      tex.gain.value = 1;
      const grain = ac.createBufferSource();
      grain.buffer = noise;
      grain.loop = true;
      const gLp = ac.createBiquadFilter();
      gLp.type = 'lowpass';
      gLp.frequency.value = 35;
      const gAmt = ac.createGain();
      gAmt.gain.value = 1.4; // 35Hz 아래로 거르면 크기가 작아져서 키움
      grain.connect(gLp); gLp.connect(gAmt); gAmt.connect(tex.gain);
      // 전체 크기
      const env = ac.createGain();
      env.gain.setValueAtTime(0, t);
      env.gain.setTargetAtTime(vol, t, atk / 2.5);
      env.gain.setTargetAtTime(0, t + atk + dur * 0.25, dur * 0.12);
      src.connect(hi); hi.connect(tex);
      src.connect(lo); lo.connect(loG); loG.connect(tex);
      tex.connect(env); env.connect(out);
      const off = rand() * 0.8;
      src.start(t, off); grain.start(t, (off + 0.37) % 1);
      src.stop(end + 0.5); grain.stop(end + 0.5);
    }
    // 물결로 한꺼번에 바뀔 때 소리가 뭉개지지 않게 아주 가까운 것은 거름
    function thin(auto) {
      if (!auto) return false;
      if (ac.currentTime - lastAuto < 0.035) return true;
      lastAuto = ac.currentTime;
      return false;
    }
    return {
      wake,
      // 가획 ㅋ: 가지가 뻗음 — 잎이 쉭 스치고 가지가 톡 (물결로 바뀔 땐 잎 소리만 작게 → 바람결처럼 이어짐)
      k(genIdx, auto, delayMs) {
        if (!ready() || thin(auto)) return;
        const t = t0(delayMs);
        if (auto) { swish(t, 0.06, 0.4); return; }
        swish(t, 0.18);
      },
      // 병서 ㄲ: 두 가지가 나란히 — 스윽 두 번이 겹쳐 이어짐
      kk(genIdx, auto) {
        if (!ready() || thin(auto)) return;
        const t = t0(0);
        if (auto) { swish(t, 0.07, 0.45); return; }
        swish(t, 0.16, 0.5);
        swish(t + 0.22, 0.12, 0.5);
      },
      // 자리가 없음: 굵은 가지가 버티는 낮은 툭
      thud() {
        if (!ready()) return;
        const t = t0(0);
        hiss(t, { f: 260, Q: 5, vol: 0.4, atk: 0.003, dec: 0.12 });
        tone(t, 90, 0.15, 0.12, 70);
      },
      // 열매 ㆁ 이 맺힘: 꽃눈이 터지듯 작게 톡 (물방울 같은 짧은 뽁)
      ripen(i, delayMs) {
        if (!ready()) return;
        const t = t0(delayMs);
        tone(t, jit(900, 0.1), 0.07, 0.06, 450);
        hiss(t, { type: 'highpass', f: 3000, vol: 0.03, atk: 0.002, dec: 0.03 });
      },
      // 열매가 흙에 떨어짐: 둔하게 툭
      bounce() {
        if (!ready()) return;
        const t = t0(0);
        hiss(t, { type: 'lowpass', f: 380, Q: 0.7, vol: 0.45, atk: 0.003, dec: 0.16 });
        tone(t, jit(110, 0.1), 0.25, 0.14, 60);
      },
      // 낙엽이 떨어짐: 바람결처럼 커졌다 작아지는 사르륵
      rustle() {
        if (!ready()) return;
        const t = t0(0);
        hiss(t, { f: 2600, f1: 1500, Q: 0.6, vol: 0.06, atk: 0.4, dec: 1.6 });
        for (let i = 0; i < 6; i++) leafy(t + 0.1 + rand() * 1.4, jit(0.04, 0.4), jit(0.2, 0.3)); // 잎 하나하나 스침
      },
    };
  })();

  // 글자가 차지하는 가로 범위 [u0, u1]
  function extent(type, side) {
    if (type !== 'ㄲ') return [-T / 2, ARM];
    return side > 0 ? [-T / 2, kkCopyAt(1) + KK_LEN2] : [kkCopyAt(-1) - T / 2, KK_ARM1];
  }

  /* ---------- 캔버스 ---------- */
  let W = 0, H = 0, dpr = 1, base = 1;
  let ink = [14, 14, 14], paper = [255, 255, 255];
  const rgb = (str) => (str.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.body.clientWidth;
    H = document.body.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    base = Math.min(W / 600, H / 960);
    readColors();
  }
  // 글자색·바탕색: 음양 버튼으로 화면이 바뀌는 동안에도 따라가도록 매 프레임 읽음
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
  resize();
  window.addEventListener('resize', resize);

  // 새로 돋은 글자일수록 진하고, 오래된 글자는 조금씩 옅어짐
  const color = (k) => `rgb(${ink.map((c, i) => Math.round(lerp(c, paper[i], k))).join(',')})`;

  /* ---------- 나무 ---------- */
  // x, y: 세로획 아래 가운데 (맨 아래 ㄱ 기준 설계 단위), d: 가로획이 뻗는 쪽 (-1 왼쪽 = 보통 ㄱ, +1 오른쪽)
  // conv: ㄱ 이 바뀐 기록 { at: 시작 시각, side: ㄲ 의 떨어져 나온 쪽, from: 놓은 자리, until: 되돌리기 시작 }
  // auto: 0 이면 손으로 바꿀 ㄱ, 1 이면 물결이 닿아 곧 저절로 바뀔 ㄱ (autoAt: 바뀌는 시각)
  function makeNode(parent, d, x, y, s, start) {
    return {
      parent, gen: parent ? parent.gen + 1 : 0, type: 'ㄱ', d, x, y, s,
      start, end: Infinity, children: [], shade: 0, dropped: false, conv: null, shake: -Infinity,
      auto: 0, autoAt: Infinity,
    };
  }

  const root = makeNode(null, -1, 0, 0, ROOT, performance.now() + 250);
  let gen = 0;            // 지금 가장 높은 세대
  let stage = 'grow';     // 'grow' | 'falling'
  let growEnd = 0;        // 자라거나 바뀌는 중인 것이 끝나는 시각
  let touched = false;
  let breathFrom = 0;     // 이 시각부터 맨 아래 ㄱ 이 서서히 숨 쉬기 시작
  let fallTimer = 0;
  let wasDone = false;

  // 나무 화면일 때만 반응 (오각형 첫 화면·ㅇ 연못에서는 가만히)
  const treeOn = () => document.body.dataset.view === 'tree';

  const each = (n, fn) => { fn(n); n.children.forEach((c) => each(c, fn)); };

  function life(n, now) {
    const g = clamp01((now - n.start) / GROW);
    return n.end === Infinity ? g : Math.min(g, 1 - clamp01((now - n.end) / SHRINK));
  }

  // 0 → 1: 더한 획이 붙는 정도 / 떨어져 나온 ㄱ 이 자리 잡는 정도
  function convK(n, now) {
    if (!n.conv) return 0;
    const t = clamp01((now - n.conv.at) / CONV);
    const k = n.type === 'ㄲ' ? easeOutBack(t) : easeOut(t);
    return n.conv.until === Infinity ? k : Math.min(k, 1 - clamp01((now - n.conv.until) / CONV));
  }

  // 손으로 바꿀 수 있는 가지 끝 ㄱ (저절로 바뀔 ㄱ 은 빼고)
  const pending = (n, now) => n.type === 'ㄱ' && n.auto === 0 && !n.dropped && n.end === Infinity && life(n, now) >= 0.7;

  function boxOf(type, d, x, y, s, side = 1) {
    const [u0, u1] = extent(type, side);
    return d > 0
      ? { x0: x + u0 * s, x1: x + u1 * s, y0: y - s, y1: y }
      : { x0: x - u1 * s, x1: x - u0 * s, y0: y - s, y1: y };
  }
  const box = (n) => boxOf(n.type, n.d, n.x, n.y, n.s, n.conv ? n.conv.side : 1);

  // 다른 글자와 겹치지 않는 자리인지 (skip 에 든 글자는 빼고)
  function free(b, skip, margin) {
    let ok = true;
    each(root, (n) => {
      if (!ok || n.dropped || skip.includes(n)) return;
      const o = box(n);
      if (b.x0 - margin < o.x1 && b.x1 + margin > o.x0 && b.y0 - margin < o.y1 && b.y1 + margin > o.y0) ok = false;
    });
    return ok;
  }

  /* ---------- 바뀐 글자 위에 새 ㄱ 돋우기 (ㅋ 한 갈래, ㄲ 두 갈래) ---------- */
  function sprout(p, at, prefer) {
    if (p.gen >= MAX_GEN) return 0;
    const s = p.s * RATIO;
    const half = (T * RATIO) / 2; // 새 글자 세로획의 반 굵기 (부모 글자 단위)
    // 새 ㄱ 하나마다 [가로획 위 자리 u, 향하는 쪽 f] 후보를 순서대로 시도
    let slots;
    if (p.type === 'ㄲ') {
      const outerEnd = extent('ㄲ', p.conv.side)[1];
      const innerMid = p.conv.side > 0 ? KK_ARM1 / 2 : kkCopyAt(-1) + KK_LEN2 / 2;
      slots = [
        [{ u: outerEnd - half, f: p.d }, { u: outerEnd - half, f: -p.d }], // 바깥 가로획 끝: 바깥쪽으로
        [{ u: innerMid, f: -p.d }, { u: innerMid, f: p.d }],               // 안쪽 가로획: 반대쪽으로
      ];
    } else {
      const f = prefer || (rand() < 0.5 ? 1 : -1);
      slots = [[
        { u: ARM - half, f }, { u: ARM - half, f: -f },
        { u: ARM / 2, f }, { u: ARM / 2, f: -f },
      ]];
    }
    let made = 0;
    for (const options of slots) {
      for (const o of options) {
        const x = p.x + p.d * o.u * p.s;
        const y = p.y - p.s;
        if (!free(boxOf('ㄱ', o.f, x, y, s), [p], s * 0.1)) continue;
        const start = at + CONV * 0.8 + made * 120;
        p.children.push(makeNode(p, o.f, x, y, s, start));
        growEnd = Math.max(growEnd, start + GROW);
        made++;
        break;
      }
    }
    if (made) gen = Math.max(gen, p.gen + 1);
    return made;
  }

  /* ---------- 세대 물결: 손으로 바꾼 ㄱ 과 같은 높이의 ㄱ 들이 그 자리에서부터 옆으로 번지며 바뀜 ---------- */
  const waves = new Map(); // 세대 → { kind: 손으로 고른 글자, x: 시작한 자리, at: 시작한 때 }

  function startWave(n, kind, at) {
    if (waves.has(n.gen)) return; // 이미 번지고 있는 층
    waves.set(n.gen, { kind, x: n.x, at });
    live.textContent += tr(' 같은 높이의 ㄱ 들도 물결처럼 바뀝니다.', ' The ㄱ letters at the same height change too, like a wave.');
  }

  // 가획: ㄱ → ㅋ (auto: 물결로 저절로 바뀌는 것)
  function makeK(n, at, dir, auto = false) {
    n.type = 'ㅋ';
    n.conv = { at, side: 1, from: 0, until: Infinity };
    growEnd = Math.max(growEnd, at + CONV);
    sprout(n, at, dir);
    sfx.k(n.gen, auto, at - performance.now());
    if (!auto) {
      touched = true;
      ruleHold = { name: '가획', until: at + 2500 }; // 왼쪽 설명의 가획이 잠깐 진해짐
      live.textContent = tr('ㄱ 에 획을 더해 ㅋ 이 되었습니다.', 'A stroke was added to ㄱ, making ㅋ.');
      startWave(n, 'ㅋ', at);
    }
  }

  // 병서: ㄱ → ㄲ (side: 떨어져 나온 ㄱ 이 놓이는 쪽, from: 손을 놓은 자리)
  function makeKK(n, side, from, now, auto = false) {
    if (n.gen >= MAX_GEN) return false;
    const s = n.s;
    if (!free(boxOf('ㄲ', n.d, n.x, n.y, s, side), [n, n.parent].filter(Boolean), s * 0.06)) {
      if (!auto) n.shake = now; // 옆에 자리가 없음
      return false;
    }
    n.type = 'ㄲ';
    n.conv = { at: now, side, from, until: Infinity };
    growEnd = Math.max(growEnd, now + CONV);
    sprout(n, now);
    sfx.kk(n.gen, auto);
    if (!auto) {
      touched = true;
      ruleHold = { name: '병서', until: now + 2500 };
      live.textContent = tr('ㄱ 을 나란히 써서 ㄲ 이 되었습니다.', 'Two ㄱ written side by side make ㄲ.');
      startWave(n, 'ㄲ', now);
    }
    return true;
  }

  // 물결이 지나는 층의 ㄱ: 다 자라면 시작한 자리에서 먼 것일수록 늦게 차례가 오고, 차례가 되면 바뀜.
  // 손으로 고른 글자를 FOLLOW 만큼 따르고 나머지는 다른 글자 (맨 끝 세대·자리 없음은 ㅋ)
  function autoStep(now) {
    if (stage !== 'grow' || !waves.size) return;
    const due = [];
    each(root, (n) => {
      if (n.type !== 'ㄱ' || n.dropped || n.end !== Infinity) return;
      const w = waves.get(n.gen);
      if (!w) return;
      if (n.auto === 0) {
        if (life(n, now) < 0.7) return; // 아직 자라는 중 — 다 자라면 물결을 받음
        n.auto = 1;
        n.autoAt = Math.max(now + AUTO_WAIT, w.at + Math.abs(n.x - w.x) * WAVE_MS) + rand() * 90;
      }
      if (now >= n.autoAt) due.push(n);
    });
    for (const n of due) {
      const w = waves.get(n.gen);
      const kind = rand() < FOLLOW ? w.kind : w.kind === 'ㅋ' ? 'ㄲ' : 'ㅋ';
      if (kind === 'ㄲ' && n.gen < MAX_GEN) {
        const side = rand() < 0.5 ? 1 : -1;
        if (makeKK(n, side, 0, now, true) || makeKK(n, -side, 0, now, true)) continue;
      }
      makeK(n, now, rand() < 0.5 ? 1 : -1, true);
    }
  }

  function isComplete(now) {
    if (stage !== 'grow' || now < growEnd) return false;
    let left = false;
    each(root, (n) => { if (n.type === 'ㄱ' && !n.dropped) left = true; });
    return !left;
  }

  /* ---------- 다 자란 뒤 한 번 더 누르면: 가지 끝마다 열매 ㆁ (이체) ---------- */
  // 열매 모양 — 글자 크기 = 1, 원점 = 동그라미 가운데. 동그라미 위에 짧은 꼭지 (높이 합 1)
  const FR = 0.38;         // 동그라미 바깥 반지름
  const STEM = 0.24;       // 꼭지 길이
  const FRUIT_LW = 0.09;   // 동그라미 굵기 (가지 글자보다 가늘게)
  const FRUIT_TW = 0.08;   // 꼭지 굵기
  const MAX_FRUITS = 6;    // 한 번에 맺히는 열매 수
  const RIPEN = reduce ? 300 : 1100; // 열매 하나가 맺히는 시간(ms)
  const FRUIT_G = 0.0016;  // 떨어질 때 중력 (설계 단위/ms²)
  const fruits = [];       // { cx, cy, s, start, top, drop, vx, vy, rot, spin, bounced }

  function fruitBox(cx, cy, s) {
    return { x0: cx - FR * s, x1: cx + FR * s, y0: cy - (FR + STEM) * s, y1: cy + FR * s };
  }
  const hanging = () => fruits.filter((f) => !f.drop);

  // 열매 자리: 맨 꼭대기 층(가장 높은 세대) 글자 위에만, 가로로 고르게 퍼지게, 가로획 위에 글자·다른 열매와 겹치지 않게 얹음 (끝 글자보다 조금 크게).
  // 맺히는 때는 하나씩 톡톡 엇갈림. 하나도 자리가 없으면 맨 위 끝에 작게 하나
  function placeFruits(now) {
    const top = [];
    each(root, (n) => { if (!n.dropped && n.end === Infinity && n.gen === gen) top.push(n); }); // 맨 꼭대기 층 글자에만
    // 왼쪽부터 채우면 한쪽에만 열리므로, 가로로 고르게 떨어진 글자부터 차례로 시도 (나머지는 그 뒤에 섞어서)
    top.sort((a, b) => a.x - b.x);
    const nodes = [];
    const k = Math.min(MAX_FRUITS, top.length);
    for (let i = 0; i < k; i++) {
      const n = top[k > 1 ? Math.round((i * (top.length - 1)) / (k - 1)) : Math.floor(top.length / 2)];
      if (!nodes.includes(n)) nodes.push(n);
    }
    nodes.push(...top.filter((n) => !nodes.includes(n)).sort(() => rand() - 0.5));
    const make = (n, u, s) => {
      const top = n.y - n.s;
      return { cx: n.x + n.d * u * n.s, cy: top - FR * s, s, top, start: 0, drop: 0, vx: 0, vy: 0, rot: 0, spin: 0, bounced: false };
    };
    const clear = (b, m) => fruits.every((o) => {
      const q = fruitBox(o.cx, o.cy, o.s);
      return b.x0 - m >= q.x1 || b.x1 + m <= q.x0 || b.y0 - m >= q.y1 || b.y1 + m <= q.y0;
    });
    for (const n of nodes) {
      if (fruits.length >= MAX_FRUITS) break;
      const armEnd = n.type === 'ㄲ' ? KK_ARM1 : ARM;
      let put = null;
      for (const size of [0.2, 0.15, 0.1]) {
        const s = Math.max(n.s, ROOT * size);
        for (const u of [armEnd * 0.5, armEnd * 0.3, armEnd * 0.8]) {
          const f = make(n, u, s);
          const b = fruitBox(f.cx, f.cy, s);
          if (free(b, [n], s * 0.06) && clear(b, s * 0.1)) { put = f; break; }
        }
        if (put) break;
      }
      if (put) fruits.push(put);
    }
    if (!fruits.length) fruits.push(make(nodes[0], ARM * 0.5, nodes[0].s));
    fruits.forEach((f, i) => { f.start = now + i * 220 + rand() * 80; sfx.ripen(i, f.start - now + RIPEN * 0.3); });
    growEnd = Math.max(growEnd, ...fruits.map((f) => f.start + RIPEN));
  }

  // 떨어지는 열매: 땅에 닿으면 나무 바깥쪽으로 한 번 통 튀고, 그 뒤에는 땅을 지나 화면 아래로 떨어져 나감
  function stepFruits(now, dt) {
    dt = Math.min(dt, 40);
    for (let i = fruits.length - 1; i >= 0; i--) {
      const f = fruits[i];
      if (!f.drop || now < f.drop) continue;
      f.vy += FRUIT_G * dt;
      f.cx += f.vx * dt;
      f.cy += f.vy * dt;
      f.rot += f.spin * dt;
      if (f.bounced || reduce) {
        if (V.oy + (f.cy - FR * f.s) * V.U > H) fruits.splice(i, 1); // 화면 아래로 다 나감
        continue;
      }
      const floor = -FR * f.s; // 동그라미 아래가 땅(y = 0)에 닿는 높이
      if (f.cy < floor) continue;
      f.cy = floor;
      f.bounced = true;
      sfx.bounce();
      f.vy = -Math.min(f.vy * 0.4, 0.5);
      f.vx = (Math.sign(f.cx - rootCenter()) || 1) * (0.05 + rand() * 0.05); // 나무 바깥쪽으로
      f.spin = f.vx / (FR * f.s);
    }
  }

  // 열매 하나 그리기 (화면 좌표의 동그라미 가운데 x, y)
  function drawFruitAt(x, y, size, rot, p, col) {
    const a = reduce ? 1 : easeOut(seg(p, 0, 0.6)); // 동그라미가 그어지는 정도
    const b = reduce ? 1 : easeOut(seg(p, 0.5, 1)); // 꼭지가 돋는 정도
    if (a <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(size, size);
    ctx.strokeStyle = ctx.fillStyle = col;
    ctx.lineWidth = FRUIT_LW;
    ctx.beginPath();
    ctx.arc(0, 0, FR - FRUIT_LW / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * a);
    ctx.stroke();
    if (b > 0) ctx.fillRect(-FRUIT_TW / 2, -FR + 0.02 - STEM * b, FRUIT_TW, STEM * b);
    ctx.restore();
  }

  function drawFruits(now) {
    for (const f of fruits) {
      const p = f.drop ? 1 : clamp01((now - f.start) / RIPEN);
      if (p <= 0) continue;
      let size = f.s, cy = f.cy, rot = f.rot;
      if (!f.drop || now < f.drop) {
        // 맺힐 때: 가지에 붙은 채 작게 돋아 살짝 튕기며 커짐. 다 익으면 가만히 흔들림
        const k = reduce ? 1 : lerp(0.3, 1, easeOutBack(seg(p, 0, 0.8)));
        size *= k;
        cy = f.top - FR * size;
        if (!reduce) rot = Math.sin(now * 0.0021 + f.cx * 0.05) * 0.07 * seg(p, 0.8, 1);
      }
      drawFruitAt(V.ox + f.cx * V.U, V.oy + cy * V.U, size * V.U, rot, p, color(0));
    }
  }

  /* ---------- 다 자란 뒤: 끝의 ㅋ 은 낙엽처럼 떨어지고, 나머지는 끝에서부터 시들어 ㄱ 으로 ---------- */
  const leaves = [];

  function fall(now) {
    stage = 'falling';
    // 열매가 먼저 하나씩 똑똑 떨어짐 (덜 맺혔으면 다 맺힌 크기로)
    hanging().forEach((f, i) => {
      f.drop = now + i * 90 + rand() * 120;
      f.start = Math.min(f.start, now - RIPEN);
      f.vx = (rand() - 0.5) * 0.08;
      f.spin = (rand() - 0.5) * 0.004;
    });
    // 낙엽은 ㅋ 만. 중간에 멈춘 ㄲ 끝가지는 떨어지지 않고 나머지와 함께 시들어 들어감
    each(root, (n) => {
      if (!n.parent || n.children.length || n.type !== 'ㅋ') return;
      const size = n.s * V.U;
      const [u0, u1] = extent('ㅋ');
      const cu = (u0 + u1) / 2; // 글자 가운데 (회전 축)
      const ax = V.ox + n.x * V.U;
      const ay = V.oy + n.y * V.U;
      leaves.push({
        type: 'ㅋ', d: n.d, size, cu, color: color(n.shade),
        x: ax + n.d * cu * size,
        y: ay - 0.5 * size,
        vx: (rand() - 0.5) * 0.03 * base,
        vt: (0.12 + rand() * 0.1) * base, // 떨어지는 속도 (px/ms)
        amp: (0.03 + rand() * 0.05) * base,
        fq: 0.0012 + rand() * 0.0014,
        ph: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 0.0012,
        born: now + rand() * 400,
      });
      n.dropped = true;
    });

    if (leaves.length) sfx.rustle();

    const DELAY = 500;
    each(root, (n) => {
      if (!n.parent || n.dropped) return;
      n.end = now + DELAY + (gen - n.gen) * 110 + rand() * 80;
      if (n.conv) n.conv.from = 0; // 떨어져 나왔던 ㄱ 은 다시 겹쳐 들어감
    });
    // 맨 아래 글자도 마지막에 ㄱ 으로 되돌아감
    const rootBack = now + DELAY + gen * 110 + 80 + SHRINK * 0.6;
    if (root.conv) { root.conv.from = 0; root.conv.until = rootBack; }
    fallTimer = setTimeout(() => {
      waves.clear();
      root.children = [];
      root.type = 'ㄱ';
      root.conv = null;
      gen = 0;
      stage = 'grow';
      growEnd = 0;
      wasDone = false;
    }, rootBack - now + CONV + 60);
    live.textContent = tr('열매 ㆁ 이 땅에 떨어지고, 끝의 ㅋ 들이 낙엽처럼 떨어져 다시 ㄱ 으로 돌아갑니다.',
      'The ㆁ fruits fall to the ground, and the ㅋ at the tips drop like leaves, turning back into ㄱ.');
  }

  // 다 자란 뒤 누름: 처음엔 가지 끝마다 열매 ㆁ 이 맺히고 (이체), 다 맺힌 뒤 한 번 더 누르면 열매와 낙엽이 떨어짐
  function tapDone(now) {
    if (hanging().length) { fall(now); return; }
    placeFruits(now);
    ruleHold = { name: '이체', until: now + 4000 }; // 왼쪽 설명이 이체로 (다른 쪽이 올 때까지 남음)
    live.textContent = tr('가지 끝에 열매 ㆁ 이 맺혔습니다. ㆁ 은 ㄱ 과 같은 어금닛소리지만 ㅇ 의 모양을 빌린 이체 글자입니다. 한 번 더 누르면 열매와 끝의 ㅋ 들이 떨어집니다.',
      'ㆁ fruits have formed at the branch tips. ㆁ is a molar sound like ㄱ, but a variant letter that borrows the shape of ㅇ. Press once more and the fruits and the ㅋ at the tips fall.');
  }

  /* ---------- 손동작 ---------- */
  // 화면 좌표 → 그 글자의 좌표 (u: 가로획 쪽이 +, y: 위가 -)
  function toLocal(n, x, y) {
    const sPx = n.s * V.U;
    const bx = V.ox + n.x * V.U;
    const by = V.oy + n.y * V.U;
    return { u: ((x - bx) / sPx) * n.d, y: (y - by) / sPx, sPx };
  }

  // 그은 선이 어느 가지 끝 ㄱ 의 가운데를 가로질렀는지 (한 번에 여러 개도 됨)
  function strokeHits(pts, now) {
    const dense = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
      for (let j = 1; j <= steps; j++) dense.push({ x: lerp(a.x, b.x, j / steps), y: lerp(a.y, b.y, j / steps) });
    }
    const hits = [];
    each(root, (n) => {
      if (!pending(n, now)) return;
      let uMin = Infinity, uMax = -Infinity, count = 0;
      for (const q of dense) {
        const l = toLocal(n, q.x, q.y);
        if (l.y >= -0.68 && l.y <= -0.2 && l.u >= -0.25 && l.u <= ARM + 0.05) {
          count++;
          uMin = Math.min(uMin, l.u);
          uMax = Math.max(uMax, l.u);
        }
      }
      if (count >= 2 && uMax - uMin >= 0.35 && uMin <= 0.4) hits.push(n);
    });
    return hits;
  }

  // 빈 곳에서 한 손짓이 바꿀 ㄱ: 지금 손으로 바꿀 층(가장 낮은 세대) 가운데 손짓 자리에서 가장 가까운 것.
  // 글자가 작아져도 맞힐 필요 없이, 그 층 어디서든 시작하면 물결이 거기서부터 번짐
  function nearestPending(x, y, now) {
    let best = null, bestGen = Infinity, bestD = Infinity;
    each(root, (n) => {
      if (!pending(n, now)) return;
      const sPx = n.s * V.U;
      const cx = V.ox + n.x * V.U + n.d * (ARM / 2) * sPx; // 글자 가운데
      const cy = V.oy + n.y * V.U - 0.5 * sPx;
      const d = Math.hypot(cx - x, cy - y);
      if (n.gen < bestGen || (n.gen === bestGen && d < bestD)) {
        best = n;
        bestGen = n.gen;
        bestD = d;
      }
    });
    return best;
  }

  // 그은 선이 ㄱ 모양인지: 가로로 가다가 꺾여 아래로 (왼쪽·오른쪽 어느 쪽으로 가로획을 그어도 됨).
  // 처음과 끝을 잇는 선에서 가장 멀리 떨어진 점을 꺾인 곳으로 보고, 앞은 가로로·뒤는 아래로 곧은지 봄
  function cornerOf(pts) {
    if (pts.length < 4) return null;
    const a = pts[0];
    const b = pts[pts.length - 1];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    let ci = -1, far = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const dist = Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / L;
      if (dist > far) { far = dist; ci = i; }
    }
    if (ci < 0) return null;
    const c = pts[ci];
    const ax = c.x - a.x, ay = c.y - a.y; // 가로획
    const bx = b.x - c.x, by = b.y - c.y; // 세로획 (아래로)
    const MIN = 26;
    const arm = Math.abs(ax) >= MIN && Math.abs(ax) >= 1.6 * Math.abs(ay);
    const leg = by >= MIN && by >= 1.6 * Math.abs(bx);
    return arm && leg ? { x: c.x, y: c.y } : null;
  }

  let gesture = null;     // 긋고 있는 선 { id, pts, dist }
  const trails = [];      // 그은 선 (잠깐 남았다 사라짐)

  // 다 자랐으면 누를 수 있다는 표시, 아니면 긋는 곳
  function setCursor(now) {
    if (gesture) return;
    canvas.style.cursor = isComplete(now) ? 'pointer' : 'crosshair';
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!treeOn()) return;
    lastInput = performance.now(); // 안내는 바로 사라짐
    sfx.wake();
    if (stage === 'falling' || gesture) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 포인터가 이미 사라진 경우 */ }
    gesture = { id: e.pointerId, pts: [{ x: e.clientX, y: e.clientY }], dist: 0 };
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!gesture) { setCursor(performance.now()); return; }
    if (e.pointerId !== gesture.id) return;
    const last = gesture.pts[gesture.pts.length - 1];
    const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
    if (d >= 2) {
      gesture.pts.push({ x: e.clientX, y: e.clientY });
      gesture.dist += d;
    }
  });

  function finish(e, cancelled) {
    if (!gesture || e.pointerId !== gesture.id) return;
    const g = gesture;
    gesture = null;
    const now = performance.now();

    if (g.dist < 6) {
      // 그냥 누름: 다 자랐으면 열매가 맺히고, 한 번 더 누르면 열매·낙엽
      if (!cancelled && isComplete(now)) tapDone(now);
    } else {
      const first = g.pts[0];
      const last = g.pts[g.pts.length - 1];
      let ok = false;
      const corner = cancelled ? null : cornerOf(g.pts);
      if (corner) {
        // ㄱ 을 하나 더 씀 → 병서 ㄲ. 그린 쪽에 떨어져 나온 ㄱ 이 놓임 (자리가 없으면 반대쪽)
        const n = nearestPending(corner.x, corner.y, now);
        if (n && n.gen >= MAX_GEN) {
          n.shake = now; // 맨 끝 세대는 ㅋ 만 됨
          sfx.thud();
        } else if (n) {
          const bx = V.ox + n.x * V.U;
          const side = (corner.x >= bx ? 1 : -1) * n.d;
          ok = makeKK(n, side, 0, now) || makeKK(n, -side, 0, now);
          if (!ok) sfx.thud(); // 양쪽 다 자리가 없음
        }
      } else if (!cancelled && Math.abs(last.x - first.x) >= 1.4 * Math.abs(last.y - first.y)) {
        // 가로로 한 획 → 가획 ㅋ. 글자 가운데를 지나면 그 글자, 빈 곳이면 가장 가까운 ㄱ
        let hits = strokeHits(g.pts, now);
        if (!hits.length && g.dist >= 36) {
          const n = nearestPending((first.x + last.x) / 2, (first.y + last.y) / 2, now);
          if (n) hits = [n];
        }
        const dir = last.x >= first.x ? 1 : -1; // 그은 쪽으로 새 가지가 향함
        hits.forEach((n, i) => makeK(n, now + i * 60, dir));
        ok = hits.length > 0;
      }
      trails.push({ pts: g.pts, at: now, ok });
    }
    setCursor(now);
  }
  canvas.addEventListener('pointerup', (e) => finish(e, false));
  canvas.addEventListener('pointercancel', (e) => finish(e, true));

  // 키보드: 다 자란 뒤 Space/Enter 는 누르기와 같음 — 열매, 그다음 낙엽 (ㅋ·ㄲ 은 획을 그어서만 만듦)
  window.addEventListener('keydown', (e) => {
    if (!treeOn()) return;
    lastInput = performance.now();
    if (stage === 'falling') return;
    if (e.target.closest?.('button, a, [role="button"]')) return; // 버튼 누르기는 그대로 둠
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    sfx.wake();
    const now = performance.now();
    if (isComplete(now)) tapDone(now);
  });

  /* ---------- 글자 그리기 (현재 좌표계: 글자 크기 1, +x 가 가로획 쪽) ---------- */
  // p: 0 → 1 자람, ov: 부모 가로획 속으로 살짝 내려 이음새가 안 보이게
  // k: ㅋ·ㄲ 으로 바뀐 정도, side·from: ㄲ 의 떨어져 나온 ㄱ 이 놓이는 쪽과 손을 놓은 자리
  function drawLetter(type, p, ov, k = 0, side = 1, from = 0) {
    const vT = easeOut(seg(p, 0, 0.42));
    if (vT <= 0) return;
    const aT = easeOut(seg(p, 0.4, 0.7));

    // 세로획: 아래에서 위로 솟음
    ctx.fillRect(-T / 2, -vT, T, vT + ov);
    // 가로획: 꺾이는 곳에서 바깥으로 뻗음 (ㄲ 이 되면 나란히 서도록 짧아짐)
    if (aT > 0) {
      const end = type === 'ㄲ' ? lerp(ARM, KK_ARM1, k) : ARM;
      ctx.fillRect(-T / 2, -1, (end + T / 2) * aT, TH);
    }
    // ㅋ: 세로획에 가운데 획이 더해짐 (가획)
    if (type === 'ㅋ' && k > 0) ctx.fillRect(0, MID - TH / 2, ARM * MID_END * k, TH);
    // ㄲ: 떨어져 나온 ㄱ 이 옆에 나란히 붙음 (병서)
    if (type === 'ㄲ' && (k > 0 || from !== 0)) {
      const vx = lerp(from, kkCopyAt(side), k);
      const len = lerp(ARM, KK_LEN2, k);
      ctx.fillRect(vx - T / 2, -1, T, 1 + ov);
      ctx.fillRect(vx - T / 2, -1, len + T / 2, TH);
    }
  }

  /* ---------- 화면 맞추기: 나무가 커지면 부드럽게 물러나고 가운데로 ---------- */
  const rootCenter = () => { const b = boxOf('ㄱ', root.d, 0, 0, ROOT); return (b.x0 + b.x1) / 2; };
  const groundY = () => H - Math.max(40, H * 0.08);
  // 왼쪽(넓은 화면) 또는 위쪽(좁은 화면) 설명 칸을 피한 빈 자리
  const rulesEl = document.getElementById('rules');
  function room() {
    const r = rulesEl.getBoundingClientRect();
    if (!r.width) return { left: 0, top: 32 };
    return W > 700 ? { left: r.right + 24, top: 32 } : { left: 0, top: r.bottom + 16 };
  }
  const midX = () => (room().left + W) / 2;
  let zoom = 1;
  let panX = rootCenter();
  let V = { U: base, ox: midX() - panX * base, oy: groundY() };

  function view(dt) {
    let x0 = Infinity, x1 = -Infinity, top = 0;
    const add = (b) => {
      if (b.x0 < x0) x0 = b.x0;
      if (b.x1 > x1) x1 = b.x1;
      if (b.y0 < top) top = b.y0;
    };
    each(root, (n) => add(box(n)));
    hanging().forEach((f) => add(fruitBox(f.cx, f.cy, f.s)));
    const oy = groundY();
    const space = room();
    const target = Math.max(0.25, Math.min(1, (oy - space.top) / (-top * base), (W - space.left - 48) / ((x1 - x0) * base)));
    const k = reduce ? 1 : 1 - Math.exp(-dt / 350); // 프레임 간격이 들쭉날쭉해도 같은 빠르기로 따라감
    zoom += (target - zoom) * k;
    panX += ((x0 + x1) / 2 - panX) * k;
    const U = base * zoom;
    V = { U, ox: (space.left + W) / 2 - panX * U, oy };
  }

  // 글자 하나의 좌표계로 옮겨서 그리기
  function inLetter(n, size, fn) {
    ctx.save();
    ctx.translate(V.ox + n.x * V.U, V.oy + n.y * V.U);
    ctx.scale(n.d * size, size);
    fn();
    ctx.restore();
  }

  function drawNode(n, now) {
    if (n.dropped) return;
    const p = life(n, now);
    if (p <= 0) return;
    let size = n.s * V.U;
    if (!n.parent && !touched && !reduce) {
      size *= 1 + 0.02 * clamp01((now - breathFrom) / 1000) * Math.sin(now * 0.004); // 처음엔 숨 쉬듯
    }
    let k = convK(n, now);
    if (n.end !== Infinity) k = Math.min(k, seg(p, 0.7, 1)); // 시들 때는 더한 획부터 거둠
    ctx.save();
    const st = (now - n.shake) / 360; // 자리가 없어 ㄲ 이 안 될 때 도리질
    if (st < 1) ctx.translate(Math.sin(st * 22) * 0.05 * size * (1 - st), 0);
    // 다 자라면 바로 끝의 ㅋ 들이 이따금 살랑임 → 눌러 볼 수 있다는 표시
    if (leafCue >= 0 && n.type === 'ㅋ' && n.parent && !n.children.length) {
      const ph = ((leafCue + n.x * 3) % 2800) / 1200;
      if (ph > 0 && ph < 1) {
        // 가지에 붙은 아래쪽을 축으로 바람에 흔들리듯 기울어짐 (작은 글자도 눈에 띄게 각도로)
        const sway = Math.sin(ph * Math.PI * 4) * (1 - ph);
        const bx = V.ox + n.x * V.U, by = V.oy + n.y * V.U;
        ctx.translate(bx, by);
        ctx.rotate(sway * 0.22);
        ctx.translate(-bx, -by);
      }
    }
    ctx.fillStyle = color(n.shade);
    inLetter(n, size, () => drawLetter(n.type, p, n.parent ? 0.06 : 0, k, n.conv ? n.conv.side : 1, n.conv ? n.conv.from : 0));
    ctx.restore();
  }

  // 그은 선
  function drawTrails(now) {
    const strokeLine = (pts, alpha) => {
      if (pts.length < 2) return;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color(0);
      ctx.lineWidth = Math.max(3, 7 * base);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    };
    if (gesture) strokeLine(gesture.pts, 0.45);
    for (let i = trails.length - 1; i >= 0; i--) {
      const q = trails[i];
      const t = clamp01((now - q.at) / (q.ok ? 260 : 420));
      if (t >= 1) { trails.splice(i, 1); continue; }
      strokeLine(q.pts, 0.45 * (1 - t));
    }
    ctx.globalAlpha = 1;
  }

  // 떨어진 뒤 흐른 시간만으로 자리를 계산 (프레임이 끊겨도 같은 궤적)
  const LEAF_TAU = 400; // 이 시간쯤 지나면 거의 최고 속도
  function drawLeaves(now) {
    for (let i = leaves.length - 1; i >= 0; i--) {
      const q = leaves[i];
      const age = Math.max(0, now - q.born);
      const x = q.x + q.vx * age + (q.amp / q.fq) * (Math.cos(q.ph) - Math.cos(age * q.fq + q.ph));
      const y = q.y + q.vt * (age - LEAF_TAU * (1 - Math.exp(-age / LEAF_TAU)));
      const rot = (Math.sin(age * q.fq + q.ph) - Math.sin(q.ph)) * 0.45 + age * q.spin;
      const fade = 1 - clamp01((y - (V.oy - 30)) / 70);
      if (fade <= 0) { leaves.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(q.d * q.size, q.size);
      ctx.translate(-q.cu, 0.5);
      ctx.fillStyle = q.color;
      drawLetter(q.type, 1, 0, 1);
      ctx.restore();
    }
  }

  /* ---------- 조작 안내: 가만히 있으면 옅은 손 획이 가획·병서를 그어 보임 ---------- */
  // 처음 들어와서 잠깐, 또는 한 번 해 본 뒤 오래 멈추면, 지금 바꿀 ㄱ 에
  //   ① 가로로 한 획 + '가획'
  //   ② 옆에 ㄱ 모양(가로로 가다 꺾어 아래로) + '병서'
  // 를 번갈아 보여 줌. 화면을 누르거나 획을 그으면 바로 사라짐.
  const FIRST_WAIT = 600;   // 처음 들어와서 안내가 나오기까지(ms)
  const IDLE_WAIT = 5000;   // 한 번 해 본 뒤 오래 멈췄을 때(ms)
  const PHASE = 2600;       // 가획·병서 한 장면 길이(ms)
  const GAP = 300;          // 장면 사이 쉼(ms)
  let lastInput = performance.now();
  let leafCue = -1;         // 다 자란 뒤 가만히 있은 시간(ms), 아니면 -1
  let doneAt = 0;
  const guide = { a: 0, n: null, t0: 0, told: false };
  let labelFont = '';

  // 왼쪽 설명 칸: 지금 안내하거나 방금 손으로 한 쪽 하나만 보임 (다른 쪽이 올 때까지 그대로 둠)
  let ruleHold = { name: '', until: 0 }; // 손으로 바꾼 직후 잠깐
  let guidePhase = '';                    // 안내 획이 보여 주는 중인 쪽
  let shownRule = null;
  const ruleEls = [...rulesEl.querySelectorAll('.rule')];
  function updateRules(now) {
    const name = (now < ruleHold.until ? ruleHold.name : guidePhase) || shownRule || '';
    if (name === shownRule) return;
    shownRule = name;
    ruleEls.forEach((r) => r.classList.toggle('is-active', r.dataset.rule === name));
  }

  // 안내할 ㄱ: 지금 손으로 바꿀 층(가장 낮은 세대)에서 화면 가운데에 가장 가까운 것
  function pickTarget(now) {
    let best = null, bestD = Infinity;
    each(root, (n) => {
      if (!pending(n, now)) return;
      const d = Math.abs(V.ox + n.x * V.U - W / 2);
      if (!best || n.gen < best.gen || (n.gen === best.gen && d < bestD)) { best = n; bestD = d; }
    });
    return best;
  }

  // 점들을 이은 선을 앞에서부터 frac 만큼만, 끝에 손끝 점
  function ghostLine(pts, frac, alpha, lw) {
    const lens = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(l); total += l; }
    let left = total * frac;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = ctx.fillStyle = color(0);
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    let head = pts[0];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const k = Math.min(1, left / (lens[i - 1] || 1));
      head = { x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k) };
      ctx.lineTo(head.x, head.y);
      left -= lens[i - 1];
    }
    ctx.stroke();
    if (frac < 1) { // 긋고 있는 손끝
      ctx.beginPath();
      ctx.arc(head.x, head.y, lw * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 획 옆 작은 글씨 (화면 밖으로 나가면 반대쪽에)
  function label(text, x, y, altX, alpha) {
    if (!labelFont) labelFont = getComputedStyle(document.body).fontFamily;
    const px = Math.round(Math.max(15, 20 * base));
    ctx.font = `600 ${px}px ${labelFont}`;
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(text).width;
    let tx = x;
    if (tx + w > W - 16) tx = altX - w;
    tx = Math.max(16, tx);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color(0);
    ctx.fillText(text, tx, y);
  }

  function drawGuide(now, dt) {
    guidePhase = '';
    const idle = now - lastInput;
    let want = treeOn() && stage === 'grow' && !gesture && idle > (touched ? IDLE_WAIT : FIRST_WAIT);
    if (want && (!guide.n || !pending(guide.n, now))) {
      if (guide.a < 0.02) { guide.n = pickTarget(now); guide.t0 = now; } // 다 사라진 뒤에 새 ㄱ 으로
      else want = false;
    }
    if (!guide.n) want = false;
    guide.a += ((want ? 1 : 0) - guide.a) * (1 - Math.exp(-dt / (want ? 250 : 90)));
    if (!want && guide.a < 0.02) { guide.a = 0; guide.n = null; return; }
    if (want && !guide.told) {
      guide.told = true;
      live.textContent = tr('화면 어디든 가로로 한 획 그으면 가획으로 ㅋ, ㄱ 모양을 그리면 병서로 ㄲ 이 됩니다.',
        'Draw a horizontal stroke anywhere to add a stroke and make ㅋ; draw a ㄱ shape to double it into ㄲ.');
    }

    const n = guide.n;
    const kk = n.gen < MAX_GEN;               // 맨 끝 세대는 가획만
    const cycle = kk ? 2 * (PHASE + GAP) : PHASE + GAP;
    const t = (now - guide.t0) % cycle;
    const second = t >= PHASE + GAP;
    const tp = second ? t - PHASE - GAP : t;
    if (tp > PHASE) return;

    const sPx = n.s * V.U;
    const P = (u, y) => ({ x: V.ox + n.x * V.U + n.d * u * sPx, y: V.oy + n.y * V.U + y * sPx });
    const lw = Math.max(3, 7 * base);
    const fade = guide.a * easeOut(seg(tp, 0, 200)) * (1 - seg(tp, 2100, PHASE));
    const draw = reduce ? 1 : easeOut(seg(tp, 300, 1100)); // 손 획이 그어지는 정도
    const show = seg(tp, 1000, 1500);                      // 결과·글씨가 드러나는 정도
    const gap = Math.max(12, 0.12 * sPx);
    if (fade > 0.3) guidePhase = second ? '병서' : '가획';
    const en = document.documentElement.lang === 'en'; // 안내 글씨도 말에 맞춰 (왼쪽 카드 이름과 같게)

    ctx.save();
    if (!second) {
      // ① 가획: 글자 가운데를 가로지르는 한 획 (화면에서 늘 왼쪽 → 오른쪽)
      const a = P(-0.35, MID).x, b = P(ARM + 0.3, MID).x;
      const y = P(0, MID).y;
      const x0 = Math.min(a, b), x1 = Math.max(a, b);
      ghostLine([{ x: x0, y }, { x: x1, y }], draw, 0.4 * fade, lw);
      label(en ? 'Adding strokes' : '가획', x1 + gap, y, x0 - gap, 0.7 * fade * show);
    } else {
      // ② 병서: 세로획 바깥 옆에 ㄱ 을 하나 더 씀 (화면에서 늘 바른 ㄱ: 오른쪽으로 가다 아래로)
      const a = P(-0.3, 0).x, b = P(-0.3 - (ARM - T), 0).x; // 가로획: 원래 ㄱ 가로획보다 획 굵기만큼 살짝 짧게 (둥근 끝이 더해지는 만큼)
      const x0 = Math.min(a, b), x1 = Math.max(a, b);
      const top = P(0, -1 + TH / 2).y, bottom = P(0, 0).y;
      ghostLine([{ x: x0, y: top }, { x: x1, y: top }, { x: x1, y: bottom }], draw, (0.4 + 0.15 * show) * fade, lw);
      // 획이 끝나는 곳(세로획 아래 끝) 옆. 글씨 아래 끝이 획 끝에 맞도록 글씨 높이 반만큼 올림
      const px = Math.round(Math.max(15, 20 * base));
      label(en ? 'Doubling' : '병서', x1 + gap, bottom - px / 2, x0 - gap, 0.7 * fade * show);
    }
    ctx.restore();
  }

  /* ---------- 오각형 첫 화면(js/penta.js)과 주고받는 것 ---------- */
  window.hangulTree = {
    // 지금 그려진 맨 아래 글자: 세로획 아래 가운데 (x, y), 글자 크기 s(px), 옅어진 정도 shade
    rootGlyph: () => ({ x: V.ox, y: V.oy, s: ROOT * V.U, shade: root.shade }),
    // 글꼴 ㄱ 을 다시 재고, 나무 ㄱ 모양을 돌려줌 (원판 쪽이 글꼴을 받은 뒤 부름)
    measure() { measureShape(); return { T, TH, ARM }; },
    color,
    // 나무를 ㄱ 하나로 되돌리고 화면도 처음 자리로 (그리는 애니메이션 없이 바로)
    reset() {
      onAt = performance.now(); // 쉬고 있었다면 다시 그리기 시작 (날아오는 ㄱ 이 내려앉을 자리를 미리 그려 둠)
      clearTimeout(fallTimer);
      waves.clear();
      root.children = [];
      root.type = 'ㄱ';
      root.conv = null;
      root.end = Infinity;
      root.start = Math.min(root.start, performance.now() - GROW);
      root.shade = 0;
      root.shake = -Infinity;
      gen = 0;
      stage = 'grow';
      growEnd = 0;
      wasDone = false;
      leaves.length = 0;
      trails.length = 0;
      fruits.length = 0;
      gesture = null;
      touched = false;
      breathFrom = performance.now() + 900; // 날아온 ㄱ 이 내려앉은 뒤부터 숨 쉬기
      lastInput = performance.now() + 900;  // 조작 안내도 내려앉은 뒤부터 셈
      guide.a = 0;
      guide.n = null;
      guide.told = false;
      zoom = 1;
      panX = rootCenter();
      V = { U: base, ox: midX() - panX * base, oy: groundY() };
      ruleHold = { name: '', until: 0 };
      shownRule = null; // 처음 들어오면 아무 설명도 없이 시작
      ruleEls.forEach((r) => r.classList.remove('is-active'));
      live.textContent = '';
    },
  };

  // 오래된(아래쪽) 글자일수록 옅어짐
  const shadeTarget = (n) => Math.min(0.6, (gen - n.gen) * 0.1);

  /* ---------- 저장 버튼: 지금 나무를 SVG 파일로 ---------- */
  // 글자 하나를 다 자란 모양의 사각형들로 (drawLetter 의 p = 1, k = 1 과 같은 모양, 글자 좌표계)
  function letterRects(type, ov, side) {
    const r = [[-T / 2, -1, T, 1 + ov]];                                     // 세로획
    r.push([-T / 2, -1, (type === 'ㄲ' ? KK_ARM1 : ARM) + T / 2, TH]);        // 가로획
    if (type === 'ㅋ') r.push([0, MID - TH / 2, ARM * MID_END, TH]);          // 가획
    if (type === 'ㄲ') {                                                      // 병서
      const vx = kkCopyAt(side);
      r.push([vx - T / 2, -1, T, 1 + ov], [vx - T / 2, -1, KK_LEN2 + T / 2, TH]);
    }
    return r;
  }

  function treeSVG(now) {
    const f = (v) => +v.toFixed(4);
    const nodes = [];
    each(root, (n) => { if (!n.dropped && life(n, now) > 0) nodes.push(n); });
    // 가지에 맺힌 열매 (다 맺힌 모양으로)
    const ripe = hanging().filter((q) => now >= q.start);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const add = (b) => {
      x0 = Math.min(x0, b.x0); x1 = Math.max(x1, b.x1);
      y0 = Math.min(y0, b.y0); y1 = Math.max(y1, b.y1);
    };
    nodes.forEach((n) => add(box(n)));
    ripe.forEach((q) => add(fruitBox(q.cx, q.cy, q.s)));
    const pad = ROOT * 0.15;
    x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
    const vw = x1 - x0, vh = y1 - y0;
    const bg = `rgb(${paper.join(',')})`;
    // 끝 가지부터 그려서, 부모 가로획이 이음새를 덮게 (화면과 같은 순서)
    const groups = nodes.sort((a, b) => b.gen - a.gen).map((n) => {
      const rects = letterRects(n.type, n.parent ? 0.06 : 0, n.conv ? n.conv.side : 1)
        .map(([x, y, w, h]) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`).join('');
      return `  <g fill="${color(shadeTarget(n))}" transform="translate(${f(n.x)} ${f(n.y)}) scale(${f(n.d * n.s)} ${f(n.s)})">${rects}</g>`;
    });
    ripe.forEach((q) => {
      groups.push(`  <g fill="${color(0)}" stroke="${color(0)}" transform="translate(${f(q.cx)} ${f(q.cy)}) scale(${f(q.s)})">`
        + `<circle cx="0" cy="0" r="${f(FR - FRUIT_LW / 2)}" fill="none" stroke-width="${f(FRUIT_LW)}"/>`
        + `<rect x="${f(-FRUIT_TW / 2)}" y="${f(-FR + 0.02 - STEM)}" width="${f(FRUIT_TW)}" height="${f(STEM)}" stroke="none"/></g>`);
    });
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(vw)} ${f(vh)}" width="${Math.round(vw * 2)}" height="${Math.round(vh * 2)}">`,
      `  <title>ㄱ 나무</title>`,
      `  <rect x="${f(x0)}" y="${f(y0)}" width="${f(vw)}" height="${f(vh)}" fill="${bg}"/>`,
      ...groups,
      `</svg>`,
    ].join('\n');
  }

  document.getElementById('save-svg')?.addEventListener('click', () => {
    if (!treeOn()) return; // 연못 화면이면 js/pond.js 가 저장
    // 내려받고 + 저장한 그림을 창에 띄워 바로 공유 (js/saved.js)
    window.saveImage(treeSVG(performance.now()), 'ㄱ나무', document.documentElement.lang === 'en' ? 'Tree of ㄱ' : 'ㄱ 나무');
  });

  /* ---------- 매 프레임 ---------- */
  // 나무 화면이 아니면 쉼 (나간 뒤 1.2초는 더 그리고, 쉴 때 캔버스를 한 번 비워 다시 들어올 때 옛 나무가 번쩍이지 않게).
  // 원판에서 들어올 땐 reset() 이 onAt 을 당겨 놓아, ㄱ 이 날아오는 동안에도 미리 그려 둠
  let lastT = performance.now();
  let onAt = -1e9, cleared = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, Math.max(0, now - lastT)); // 쉬었다 돌아와도 한 번에 크게 건너뛰지 않게
    lastT = now;
    if (treeOn()) onAt = now;
    else if (now - onAt > 1200) {
      if (!cleared) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); cleared = true; }
      return;
    }
    cleared = false;
    autoStep(now);
    view(dt);

    readColors();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const done = treeOn() && isComplete(now);
    if (done && !wasDone) doneAt = now;
    stepFruits(now, dt);
    leafCue = done && !reduce ? now - doneAt : -1; // 다 자라자마자 끝의 ㅋ 들이 살랑이기 시작 (손을 움직여도 계속)

    // 바닥: 나무가 서 있는 땅 한 줄. ㅅ 쇠 화면의 바닥과 같게 화면 왼쪽 끝부터 오른쪽 끝까지,
    // 같은 옅기(글자색 22%)·굵기. 나무보다 먼저 그려 줄기가 덮게
    ctx.fillStyle = color(0.78);
    ctx.fillRect(0, Math.round(V.oy), W, Math.max(1, Math.min(W / 1920, H / 1080) * 1.6));

    // 끝 가지부터 그려서, 부모 가로획이 이음새를 덮게
    const all = [];
    const ks = 1 - Math.exp(-dt / 500);
    each(root, (n) => {
      const target = shadeTarget(n);
      n.shade += (target - n.shade) * ks;
      all.push(n);
    });
    all.sort((a, b) => b.gen - a.gen).forEach((n) => drawNode(n, now));
    drawFruits(now);
    drawTrails(now);
    drawLeaves(now);
    drawGuide(now, dt);
    updateRules(now);

    if (done && !wasDone && !hanging().length) live.textContent = tr('나무가 다 자랐습니다. 빈 곳을 누르면 가지 끝에 열매가 맺힙니다.', 'The tree is fully grown. Tap an empty spot and fruit forms at the branch tips.');
    wasDone = done;
  }
  requestAnimationFrame(frame);
})();

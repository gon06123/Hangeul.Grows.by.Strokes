/* ㄴ 불 지피기 (火 · 원시의 불 피우기) — 원판의 ㄴ 칸을 누르면 열림 (js/penta.js). 시험판 nieun-kindle.html 을 옮김
   ㄴ 은 세로 막대(ㅣ)를 가로 판(ㅡ)에 세운 모양: 나무를 비벼 불을 피우는 도구. 불은 ㄴ 의 꺾인 곳에서 난다.
   1. 비비기: 좌우로 빠르게 문지르면 막대가 비벼지며 꺾인 곳이 달아오름(열기). 멈추면 식음.
      충분히 뜨거우면 꺾인 곳에서 옅은 연기가 피어오름
   2. 불붙음: 연기가 날 만큼 뜨거운 채로 1초 남짓 버티면 바로 불이 붙음 (예전의 불씨·입김 단계는 뺌).
      불꽃이 피어나 스스로 커짐 (가획 = 불의 세기). 다 크면 불을 피운 것.
      그 뒤로는 계속 탐. 누르면 불길이 확 일고, R 을 누르면 처음부터
   3. 땔감(가획 ㄷ ㅌ · 굽은 가지 이체 ㄹ)은 어둠 곳곳에 숨어 있음. 불이 마우스를 따라다니니 어둠을 비추며 찾아가 불을 대면 옮겨붙음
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
  const TO_EMBER = 1.2;       // 뜨거운 채로 버티면 불이 붙는 시간(s)
  const BEAT = [0.55, 1.5];   // 알맞은 입김 간격(s)
  const TOO_FAST = 0.35;      // 이보다 빨리 연달아 불면 불씨가 흩어짐

  // 안내 글 [한국어, 영어] — 화면 읽기 프로그램에만 알림 (화면에서는 왼쪽 설명 카드가 대신함)
  const TXT = {
    start: ['막대를 좌우로 빠르게 문질러 ㄴ 의 꺾인 곳을 달구세요', 'Rub the stick quickly left and right to heat the corner of ㄴ'],
    ember: ['꺾인 곳에 불씨가 맺혔습니다. 불씨가 숨 쉬는 박자에 맞춰 눌렀다 떼며 입김을 부세요',
      'An ember has formed at the corner. Tap in time with its breathing to blow on it'],
    scatter: ['너무 세게 불어 불씨가 흩어집니다', 'You blew too hard and the ember scatters'],
    out: ['불씨가 꺼졌습니다. 다시 비비세요 (판이 아직 따뜻합니다)', 'The ember went out. Rub again (the board is still warm)'],
    caught: ['불이 붙었습니다. ㄴ 이 불 속으로 빨려 들어가 탑니다', 'It caught fire. The ㄴ is drawn into the flames and burns away'],
    lit: ['불을 피워 어둠 속에 빛이 생겼습니다. 어둠 속에 땔감이 하나씩 차례로 나타납니다. 불이 마우스를 따라다니니, 어둠을 비추며 찾아가 불을 대 보세요. 곧은 땔감은 획을 더해 불을 키우고, 굽은 가지는 불꽃의 모양을 바꿉니다. 위쪽 방향키로 곧은 땔감, 아래쪽 방향키로 굽은 가지를 바로 넣을 수도 있습니다. R 을 누르면 처음부터',
      'You made fire, and there is light in the dark. Pieces of firewood appear in the dark one at a time. The fire follows your pointer: light up the dark and touch the fire to the wood you find. Straight logs add a stroke and grow the fire; the bent branch changes the shape of the flames. The up arrow adds a straight log and the down arrow the bent branch. Press R to start over'],
    stroke1: ['땔감이 타며 획이 하나 더해져 불꽃이 ㄷ 이 되었습니다. 빛이 더 멀리 닿습니다. 좌우로 빠르게 흔들어 보세요. 그 뒤 어둠 속에 다음 땔감이 나타납니다',
      'The log burns and adds a stroke: the flames turn to ㄷ and the light reaches farther. Shake quickly left and right; then the next log appears in the dark'],
    stroke2: ['획을 하나 더 더해 불꽃이 ㅌ 이 되었습니다. 불길이 가장 세고, 밤이 가장 환합니다', 'One more stroke: the flames turn to ㅌ. The fire is at its strongest and the night is at its brightest'],
    curl: ['굽은 가지가 타며 불꽃이 굽이치는 ㄹ 이 되었습니다. 획은 그대로, 모양만 바뀌었습니다 (이체)',
      'The bent branch burns and the flames twist into ㄹ. No stroke was added; only the shape changed (variant form)'],
    calm: ['굽은 가지가 다 타서 불이 다시 처음의 ㄴ 불로 돌아갑니다. 어둠 속에 땔감이 다시 나타납니다',
      'The bent branch has burned away and the fire returns to the first ㄴ flame. Firewood appears in the dark again'],
    again: ['처음부터 다시 비빕니다', 'Starting over'],
    pair: ['불꽃을 세게 흔들자 ㄷ 이 나란히 서서 ㄸ 이 되었습니다. 같은 글자를 나란히 써서 된소리를 나타냅니다 (병서)',
      'Shaken hard, the ㄷ flames stand side by side as ㄸ: the same letter written twice marks a tense sound (doubling)'],
    // 안내 동작의 작은 글씨
    gRub: ['좌우로 빠르게 문지르기', 'Rub fast, left and right'],
    gLog: ['불을 땔감으로 가져가기', 'Take the fire to a log'],
    gBent: ['불을 굽은 가지로 가져가기', 'Take the fire to the bent branch'],
    gPair: ['좌우로 빠르게 흔들기', 'Shake quickly, left and right'],
    gMove: ['불을 움직여 어둠 비추기', 'Move the fire to light up the dark'],
    move: ['불이 마우스를 따라다니며 어둠을 비춥니다. 좌우로 빠르게 흔들면 불이 커집니다. 땔감에 불을 갖다 대면 옮겨붙습니다',
      'The fire follows your pointer and lights up the dark. Shake quickly left and right to make it grow. Touch it to a log and it catches'],
  };
  const txt = (k) => TXT[k][en() ? 1 : 0];
  const say = (k) => { if (live && fireOn()) live.textContent = txt(k); };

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
  let W = 0, H = 0, dpr = 1, S = 200, T = 18, cornerX = 0, cornerY = 0, areaL = 0;
  let NS = 47, NB = 38, NW = 248; // 큰 ㄴ: 막대 굵기 · 판 굵기 · 전체 폭 (layout 에서 정함)
  const sprites = [];
  let spriteSize = 0;
  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    // 크기가 같으면 다시 정하지 않음 (캔버스 크기를 정하면 그림이 지워져, 들어가고 나올 때 한 번 깜빡였음)
    const cw = Math.round(W * dpr), chh = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }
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
    areaL = left;
    const fw = Math.max(200, W - left);
    const fh = Math.max(200, H - top);
    S = Math.max(120, Math.min(fw, fh) * 0.36); // 큰 ㄴ 크기
    T = S * 0.085;                               // 획 굵기 (땔감 · 작은 글자 등)
    // 큰 ㄴ 은 원판의 ㄴ (Pretendard SemiBold) 과 같은 비율: 잉크 높이 S, 폭 1.24S,
    // 세로 막대 굵기 .235S, 가로 판 굵기 .19S (글꼴을 재어 얻은 값)
    NS = S * 0.235;
    NB = S * 0.19;
    NW = S * 1.24;
    cornerX = left + fw / 2 - S * 0.4;           // 꺾인 곳 = 불이 나는 곳 (판이 오른쪽으로 길어서 조금 왼쪽)
    cornerY = top + fh * 0.74;
    makeSprites();
    gFam = getComputedStyle(document.body).fontFamily;
  }

  // 큰 ㄴ 의 막대 축: 밑동은 꺾인 곳(cornerX, 판 밑면)에 고정, 윗끝은 tx 로 기울어짐.
  // cxAt(y) = 높이 y 에서의 막대 가운데, hw = 그 높이에서 막대 폭의 절반(기울면 조금 넓어짐)
  function nieunEdge(tx) {
    const yb = cornerY + NB / 2, yt = yb - S, yk = cornerY - NB / 2;
    const cxAt = (y) => cornerX + (tx - cornerX) * ((yb - y) / (yb - yt));
    const hw = (NS / 2) * (Math.hypot(tx - cornerX, yb - yt) / (yb - yt));
    return { cxAt, hw, yk, yb, yt };
  }

  function letterPath(c, n) {
    c.beginPath();
    if (n === 3) { // ㄹ
      c.moveTo(-0.34, -0.38); c.lineTo(0.4, -0.38); c.lineTo(0.4, -0.01); c.lineTo(-0.34, -0.01);
      c.lineTo(-0.34, 0.36); c.lineTo(0.4, 0.36);
    } else if (n === 0) { // ㄴ
      c.moveTo(-0.34, -0.42); c.lineTo(-0.34, 0.36); c.lineTo(0.4, 0.36);
    } else if (n === 4) { // ㄸ: 좁은 ㄷ 둘을 나란히
      c.moveTo(-0.12, -0.38); c.lineTo(-0.46, -0.38); c.lineTo(-0.46, 0.36); c.lineTo(-0.12, 0.36);
      c.moveTo(0.46, -0.38); c.lineTo(0.08, -0.38); c.lineTo(0.08, 0.36); c.lineTo(0.46, 0.36);
    } else { // ㄷ, ㅌ
      c.moveTo(0.4, -0.38); c.lineTo(-0.34, -0.38); c.lineTo(-0.34, 0.36); c.lineTo(0.4, 0.36);
      if (n === 2) { c.moveTo(-0.34, -0.01); c.lineTo(0.32, -0.01); }
    }
  }
  const LETTER_D = ['M-0.34 -0.42L-0.34 0.36L0.4 0.36', 'M0.4 -0.38L-0.34 -0.38L-0.34 0.36L0.4 0.36',
    'M0.4 -0.38L-0.34 -0.38L-0.34 0.36L0.4 0.36M-0.34 -0.01L0.32 -0.01',
    'M-0.34 -0.38L0.4 -0.38L0.4 -0.01L-0.34 -0.01L-0.34 0.36L0.4 0.36',
    'M-0.12 -0.38L-0.46 -0.38L-0.46 0.36L-0.12 0.36M0.46 -0.38L0.08 -0.38L0.08 0.36L0.46 0.36'];
  // 작은 글자 그림 (크게 그려 두고 줄여 씀): 0 ㄴ, 1 ㄷ, 2 ㅌ, 3 ㄹ, 4 ㄸ
  function makeSprites() {
    const L = 64;
    spriteSize = Math.ceil(L * 1.5);
    for (let n = 0; n < 5; n++) {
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
  /* 정신 사납지 않게: 짧은 소리를 잔뜩 흩뿌리지 않고, 끊김 없이 이어지는 소리 셋(비비기 · 불 · 바람)의
     크기만 부드럽게 오르내리게 함. 툭·확 같은 한 번 소리는 꼭 필요한 때(불붙음, 땔감)에만, 작게 */
  let beds = null;
  function bed(type, freq, q) {
    const n = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, n, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = rand() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    return { f, g };
  }
  let rubbing = 0; // 지금 비비는 정도 0 ~ 1 (손을 멈추면 곧 0)
  function scratch() { rubbing = 1; } // 나무가 비벼지는 소리: 이어지는 소리를 키움
  function updateSound(dt) {
    rubbing = Math.max(0, rubbing - dt * 5);
    if (!ac) return;
    if (!beds) beds = { rub: bed('bandpass', 520, 0.9), fire: bed('lowpass', 380, 0.5), wind: bed('bandpass', 450, 0.6) };
    const on = soundOn() ? 1 : 0;
    const t = ac.currentTime;
    const lit = stage === 'flame' || stage === 'lit' ? 1 : 0;
    beds.rub.g.gain.setTargetAtTime(on * rubbing * (0.018 + 0.022 * heat) * (1 - lit), t, 0.06);
    beds.rub.f.frequency.setTargetAtTime(480 + 260 * heat, t, 0.2);
    beds.fire.g.gain.setTargetAtTime(on * lit * 0.07 * Math.min(1.4, fire), t, 0.3);
    beds.fire.f.frequency.setTargetAtTime(300 + 120 * level + 80 * fire, t, 0.4);
    beds.wind.g.gain.setTargetAtTime(CURL_ENABLED ? on * lit * 0.03 * wind : 0, t, 0.15); // 바람 소리도 ㄹ 을 켤 때만
  }
  const crackle = () => {}; // 타닥 소리는 뺌 (잦으면 정신 사나움)
  const breath = (k) => soundOn() && noise(ac.currentTime, 0.4, 300, 0.05 + 0.03 * k, 'lowpass');
  const hiss = () => soundOn() && noise(ac.currentTime, 0.6, 600, 0.05, 'lowpass');
  const roar = () => soundOn() && noise(ac.currentTime, 1.6, 200, 0.22, 'lowpass');
  // 땔감이 판·더미에 닿는 나무 소리 (툭)
  const thunk = (k = 1) => soundOn() && noise(ac.currentTime, 0.09, 240, 0.25 * k, 'lowpass', 120);
  // 땔감에 불이 옮겨붙음: 툭 + 낮게 확 (획이 늘수록 조금 더 크게)
  const kindle = (n) => {
    if (!soundOn()) return;
    thunk();
    noise(ac.currentTime + 0.04, 1.4, 200 + 40 * n, 0.18 + 0.06 * n, 'lowpass');
  };
  const fanSound = () => {}; // 바람 소리는 이어지는 소리(wind)로
  // ㄹ 이 될 때: 낮게 한 번 일렁임
  const trill = () => soundOn() && noise(ac.currentTime, 0.6, 320, 0.12, 'lowpass');

  /* ---------- 상태 ---------- */
  let held = false;     // 원판에서 ㄴ 이 날아오는 중 (큰 ㄴ 을 아직 안 그림)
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

  /* 불이 붙으면 큰 ㄴ 은 불길에 빨려 들어가 타 사라짐: 막대(ㅣ)가 위에서부터 타 내려가고,
     판(ㅡ)은 양 끝에서 불꽃 쪽으로 오그라들며, 타는 끝에서 작은 ㄴ 들이 불 속으로 빨려 듦.
     가획(땔감 넣기): 그 뒤 오른쪽에 땔감(가로 획) 둘이 쌓임. 끌어다 불 속에 던져 넣으면 땔감도 타 들어가고
     획이 하나 더해져 불꽃 속 글자가 ㄴ → ㄷ → ㅌ 으로 바뀌며 불길이 세짐 */
  const BURN = 1500;    // 큰 ㄴ 이 다 타는 데 걸리는 시간(ms)
  let burnAt = -1e9;    // 큰 ㄴ 이 타기 시작한 때 (불이 붙은 때)
  const LOGS = 2;
  const BASE_FIRE = [1.05, 1.13, 1.21]; // 획 수에 따른 불길의 바탕 세기 (가획으로 커지는 폭은 작게)
  let level = 0;        // 더한 획 수 0 ~ 2 (0 ㄴ, 1 ㄷ, 2 ㅌ)
  let logs = [];        // 불에 넣은 땔감 { at, x, y } — 놓은 자리에서 불 바닥으로 날아가 누운 뒤 타 사라짐
  const sucks = [];     // 타는 끝에서 불 속으로 빨려 드는 작은 글자 { x, y, at, life, n, size }
  /* 이체(ㄹ): 불이 붙은 뒤 화면을 좌우로 휘저어 바람을 일으키면 불꽃이 크게 굽이치고,
     바람이 충분히 세면 불꽃 속 글자가 ㄹ 로 바뀜 (획을 더하지 않고 모양을 달리함). 바람이 잦아들면 다시 ㄴ·ㄷ·ㅌ */
  let wind = 0;         // 바람의 세기 0 ~ 1
  let curl = false;     // 지금 불꽃이 ㄹ 인지
  // ㄹ(이체)은 굽은 가지를 넣을 때 나옴. (예전 방식: CURL_ENABLED 를 true 로 하면 아주 세게 비빌 때 ㄹ)
  const CURL_ENABLED = false;
  const CURL_ON = CURL_ENABLED ? 0.88 : Infinity, CURL_OFF = 0.2;
  // 불꽃이 굽이치는 정도: ㄹ 로 탈 때만 (비비기로는 휘지 않음)
  const bendNow = () => (curl ? 0.75 : CURL_ENABLED ? wind : 0);
  const glyph = () => (curl ? 3 : pairNow() ? 4 : level); // 새로 솟는 불꽃 글자 (ㄷ 을 흔드는 동안은 ㄸ)
  let wood = [];        // 아직 안 탄 땔감 { x, y } (가운데 자리, 흩어져 있음)
  let drag = null;      // 끌고 있는 땔감 { id, w, ox, oy }
  let woodAt0 = -1e9;   // 땔감이 흩어져 나타난 때
  let picked = false;   // 한 번이라도 집어 봤는지 (그 전엔 땔감 하나가 가끔 들썩여 부름)
  function toStage(s, now) {
    stage = s;
    stageAt = now;
    if (s === 'flame') burnAt = now;
  }

  function reset() {
    held = false;
    shakeUntil = -1e9;
    toStage('rub', performance.now());
    showRule(''); // 처음엔 설명 없이 (안내 동작이나 손으로 한 일에 따라 원리 카드가 뜸)
    touched = false;
    lastInput = performance.now();
    Object.assign(guide, { a: 0, i: -1, t0: 0, sc: null });
    heat = 0;
    smoulder = 0;
    ember = 0;
    fire = 0;
    lean = 0;
    lastBreath = -1e9;
    rub = null;
    level = 0;
    logs = [];
    burnAt = -1e9;
    wind = 0;
    curl = false;
    curlUntil = -1e9;
    fdx = 0; fdy = 0; drift = 0; lastBx = null; aim = null; moved = false;
    sucks.length = 0;
    drag = null;
    wood = [];
    nextAt = Infinity;
    pairCue = false;
    picked = false;
    smokes.length = 0;
    sparks.length = 0;
    flames.length = 0;
    licks.length = 0;
    nightT = 0; nightK = 0; lightR = 0; nightOut = 0; // 들어올 때마다 밝은 데서부터 다시 저묾
  }

  /* ---------- 1. 비비기 ---------- */
  function rubBy(px, reversed) {
    if (stage !== 'rub') return;
    heat = Math.min(1, heat + px * 0.0008 + (reversed ? 0.07 : 0));
    scratch(heat);
  }

  /* ---------- 5. 이체: 휘저어 바람 일으키기 ---------- */
  function fan(px, reversed) {
    if (stage !== 'flame' && stage !== 'lit') return;
    // 비비다가 불이 붙은 직후에는 손이 아직 움직이고 있으니 바람으로 치지 않음 (바로 ㄹ 이 되지 않게)
    if (performance.now() - burnAt < 1500) return;
    wind = Math.min(1, wind + px * 0.0008 + (reversed ? 0.05 : 0));
    fanSound(wind);
    if (!curl && wind >= CURL_ON) {
      curl = true;
      showRule('이체');
      trill();
      const b = flameBase(fire);
      for (let k = 0; k < 14; k++) addSpark(b.x, b.y - S * 0.4, rand() < 0.5, true);
      say('curl');
    }
  }

  /* ---------- 3. 입김 ---------- */
  function blow(now) {
    if (stage === 'lit' || stage === 'flame') { // 불이 붙은 뒤엔 불길이 확 일어남
      fire = Math.min(BASE_FIRE[level] + 0.25, fire + 0.15);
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
      for (let k = 0; k < 10; k++) addSpark(cornerX, cornerY - NB / 2 - T * 0.5, true, true);
      crackle();
      say('scatter');
    } else if (gap <= BEAT[1] || gap > 100) {
      // 알맞은 박자 (처음 한 번은 언제 불어도 됨)
      ember = Math.min(1, ember + (gap >= BEAT[0] || gap > 100 ? 0.2 : 0.08));
      emberFlash = now;
      for (let k = 0; k < 4; k++) addSpark(cornerX + NS / 2 + T, cornerY - NB / 2 - T * 0.5, false, false);
    } else {
      // 너무 뜸했음: 조금만 살아남
      ember = Math.min(1, ember + 0.05);
      emberFlash = now;
    }
  }

  /* ---------- 4. 가획: 땔감 넣기 ---------- */
  /* 땔감은 불이 붙으면 불 둘레 빈 곳에 아무렇게나 흩어져 나타남 (매번 자리가 다름).
     어디로든 끌어 옮길 수 있고, 놓으면 그 자리에 그대로 머묾. 불꽃 어디에든 닿으면 그 자리에서 불이 옮겨붙음 */
  /* 이체(ㄹ): 곧은 땔감 둘 사이에 구불구불 굽은 가지(bent)가 하나 섞여 있음. 곧은 땔감은 획을 더하고(가획),
     굽은 가지는 획은 그대로 두고 불꽃의 모양만 바꿈 — 한동안(CURL_TIME) 불꽃이 굽이치며 ㄹ 로 타다가 다시 돌아옴.
     다 타고 나면 불이 ㄴ 불로 돌아가고 곧은 땔감부터 다시 나타나, 몇 번이든 처음부터 되풀이할 수 있음 */
  const CURL_TIME = 6000;
  let curlUntil = -1e9;

  /* 불 옮기기(확산): 불이 붙은 뒤에는 불이 마우스를 따라다님.
     빨리 옮길수록 불꽃이 움직이는 반대쪽으로 휘날리며 바람을 먹어 커짐.
     불을 땔감에 갖다 대도(땔감을 불에 끌어 오는 것과 같이) 옮겨붙음 */
  let fdx = 0, fdy = 0;   // 불 자리: 처음 자리(ㄴ 의 꺾인 곳)에서 옮긴 만큼
  /* 불이 붙은 뒤에는 불이 마우스(손)를 그대로 따라다님 — 누르거나 잡을 필요 없음.
     마우스 끝이 불꽃 아랫몸에 오도록 불 바닥은 마우스보다 조금 아래(AIM_DY).
     좌우로 빠르게 흔들면(짧은 사이 SHAKE_GAP 에 방향이 거듭 뒤집힘) 불길이 커지고, ㄷ 이면 ㄸ */
  const FOLLOW = 0.06;    // 불이 마우스를 따라가는 느림(s): 아주 조금만 (뚝뚝 끊기지 않게)
  let aim = null;         // 마우스 { x, y, dir, seg, revAt, shakeAt }
  const AIM_DY = () => S * 0.15;
  function follow(e) {
    const now = performance.now();
    lastInput = now;
    if (!aim) aim = { x: e.clientX, y: e.clientY, dir: 0, seg: 0, revAt: -1e9, shakeAt: -1e9 };
    const dx = e.clientX - aim.x;
    const d = Math.hypot(dx, e.clientY - aim.y);
    aim.x = e.clientX;
    aim.y = e.clientY;
    if (!moved && d > 0) { moved = true; say('move'); }
    let reversed = false;
    if (dx) {
      const dir = Math.sign(dx);
      aim.seg += Math.abs(dx);
      reversed = !!aim.dir && dir !== aim.dir && aim.seg > 10;
      if (reversed) {
        if (now - aim.revAt < SHAKE_GAP) aim.shakeAt = now;
        aim.revAt = now;
        aim.seg = 0;
      }
      aim.dir = dir;
    }
    if (now - aim.shakeAt < SHAKE_GAP) { // 흔들기: 불길이 커지고 촘촘해짐 (ㄷ 이면 ㄸ, 병서)
      shook(now);
      lean = Math.max(-1, Math.min(1, lean + dx * 0.02));
      fan(Math.abs(dx), reversed);
    } else fan(d * 0.08, false); // 그냥 옮기면 바람을 아주 조금 먹음
  }
  let drift = 0;          // 불이 움직이는 빠르기(px/s, 부드럽게) → 불꽃이 뒤로 휘날림
  let lastBx = null;
  let moved = false;      // 한 번이라도 옮겨 봤는지
  /* 병서(ㄸ): 불꽃이 ㄷ 일 때 마우스를 좌우로 세게 흔들면, 흔드는 동안 불꽃 글자가 ㄷ 을 나란히 쓴 ㄸ 이 됨
     (세게 흔들어 불길이 세지는 것 = 된소리). 손을 멈추면 다시 ㄷ */
  let shakeUntil = -1e9;
  const pairNow = () => level === 1 && !curl && performance.now() < shakeUntil;
  function shook(now) {
    shakeUntil = now + SHAKE_GAP;
    // (안내 동작이 먼저 병서 카드를 띄웠어도, 손으로 처음 흔든 때를 따로 셈)
    if (level === 1 && !curl && (pairCue || ruleNow !== '병서')) {
      showRule('병서');
      say('pair');
      pairCue = false;
      nextAt = Math.min(nextAt, now + READ); // ㄸ 을 보고 나면 다음 땔감
    }
  }
  const logLen = () => S * 0.42;
  // 땔감 선: 곧은 것은 가로 한 획, 굽은 가지는 좌우로 뒤집은 ㄷ 처럼 꺾인 획
  function woodPath(cx, y, half, bent) {
    ctx.beginPath();
    if (!bent) { ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); return; }
    // 굽은 가지: ㄹ 에서 ㄴ 을 뺀 모양 = ㄷ 을 좌우로 뒤집은 꺾인 획 (왼쪽이 열림). 타 들어가면 가운데로 오그라듦
    const k = half / (logLen() / 2);
    const a = logLen() * 0.32 * k, b = T * 1.15 * k;
    ctx.moveTo(cx - a, y - b);
    ctx.lineTo(cx + a, y - b);
    ctx.lineTo(cx + a, y + b);
    ctx.lineTo(cx - a, y + b);
  }
  const CARRY_WOOD = false; // true 로 하면 예전처럼 땔감을 끌어 불에 넣을 수도 있음
  const canStroke = () => stage === 'lit' && level < LOGS;
  const canUse = (w) => stage === 'lit' && !curl && (w.bent || level < LOGS);
  /* 어둠 속 땔감 찾기: 땔감은 불빛이 닿지 않는 먼 어둠 곳곳에 흩어져 있음 (밤이 덜 내렸으면 어슴푸레 보임).
     땔감은 집을 수 없고, 마우스를 따라다니는 불로 어둠을 비추며 찾아가 불을 대야 옮겨붙음.
     첫 땔감은 불빛 바로 바깥, 다음 것은 더 멀리. 가끔 어둠 속 땔감 하나가 아주 작게 반짝여 자리를 귀띔함 */
  function placeWood(bent, near) {
    const L = logLen();
    const b = flameBase(fire); // 불이 지금 있는 자리 (옮겼으면 거기)
    const x0 = Math.max(areaL + L / 2 + 16, S * 0.35), x1 = Math.min(W - L / 2 - 16, W - S * 0.35);
    const y0 = FLAME_TOP + S * 0.5, y1 = H - S * 0.2;     // 불을 들고 가서 닿을 수 있는 곳
    const [d0, d1] = near ? [S * 1.6, S * 2.4] : [S * 2.2, Infinity];
    let best = null, bestD = -1;
    for (let tries = 0; tries < 60; tries++) {
      const p = { x: x0 + rand() * Math.max(0, x1 - x0), y: y0 + rand() * Math.max(0, y1 - y0), bent };
      // 다른 땔감과 겹치지 않게
      if (!wood.every((w) => Math.abs(w.x - p.x) > L * 1.3 || Math.abs(w.y - p.y) > T * 5)) continue;
      const d = Math.hypot(p.x - b.x, p.y - (b.y - S * 0.3));
      if (d >= d0 && d <= d1) { best = p; break; }
      if (d > bestD && d <= d1 * 1.5) { best = p; bestD = d; } // 좁은 화면: 되도록 먼 곳
    }
    wood.push(best || { x: (x0 + x1) / 2, y: y0, bent });
  }
  /* 차례대로 하나씩: 땔감은 한 번에 하나만 어둠 속에 나타남. 태우면 설명 카드가 뜨고,
     카드를 읽을 틈(READ)이 지나면 다음 것이 나타남:
       곧은 땔감 → ㄷ (가획) → ㄷ 을 흔들어 ㄸ (병서) → 곧은 땔감 → ㅌ (가획) → 굽은 가지 → ㄹ (이체)
     ㄸ 단계는 흔들 때까지 기다리되, 오래(PAIR_WAIT) 안 하면 다음 땔감이 그냥 나타남 (안내 동작이 흔들기를 보여 줌) */
  const READ = 2600, PAIR_WAIT = 8000; // 몇 번째 바퀴든 같음
  let nextAt = Infinity; // 다음 땔감이 나타날 때
  function scatterWood(now) {
    wood = [];
    nextAt = now + 900; // 불이 다 피어나면 첫 땔감
  }
  function spawnNext(now) {
    if (wood.length || now < nextAt || (level >= LOGS && curl)) return;
    nextAt = Infinity;
    if (level < LOGS) placeWood(false, level === 0);
    else placeWood(true, false);
    wood[wood.length - 1].at = now;
    glint.next = now + 1800; // 새 땔감이 나타나면 곧 한 번 반짝여 알림
  }
  // 반짝: 어둠 속(불빛 밖)에 있는 땔감 하나가 가끔 아주 작게 반짝임 (어디쯤 있는지 귀띔)
  const glint = { w: null, at: -1e9, next: 0 };
  function drawGlint(now) {
    if (stage !== 'lit' || nightK < 0.6 || reduce) { glint.w = null; return; }
    if (!glint.w && now > glint.next) {
      const dark = wood.filter((w) => canUse(w) && Math.hypot(w.x - lightX, w.y - lightY) > lightR * 0.95);
      if (dark.length) { glint.w = dark[Math.floor(rand() * dark.length)]; glint.at = now; }
      glint.next = now + 4200 + rand() * 2600;
    }
    const w = glint.w;
    if (!w) return;
    const t = (now - glint.at) / 1100;
    if (t >= 1 || !wood.includes(w)) { glint.w = null; return; }
    const a = Math.sin(Math.PI * t) * 0.55;
    const r = T * (0.2 + 0.3 * Math.sin(Math.PI * t));
    const x = w.x + logLen() * 0.18, y = w.y - T * 0.3;
    ctx.globalAlpha = a;
    ctx.strokeStyle = gCol(x, y);
    ctx.lineWidth = Math.max(1, T * 0.12);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // 누른 곳의 땔감 (위에 그려진 것부터)
  function woodAt(x, y) {
    if (stage !== 'lit' || !CARRY_WOOD) return null; // 땔감은 집지 않음: 불을 들고 찾아감
    const p = S * 0.06;
    for (let i = wood.length - 1; i >= 0; i--) {
      const w = wood[i];
      if (!canUse(w)) continue;
      if (Math.abs(x - w.x) < logLen() / 2 + p && Math.abs(y - w.y) < (w.bent ? T * 1.8 : T) + p) return w;
    }
    return null;
  }
  // (cx, cy) 가 불꽃 윤곽 안인지 (pad 만큼 넉넉하게)
  function hitFire(cx, cy, pad, top = 0.9) {
    const outer = flameLayers(fire)[0];
    const b = flameBase(fire);
    const v = (b.y - cy) / outer.h;
    if (v < -0.15 || v > top) return false;
    const [sw, w] = flameWidth(outer, clamp01(v), performance.now() / 1000);
    return Math.abs(cx - b.x - sw) < Math.max(w, outer.r * 0.35) + pad;
  }
  // 땔감 가운데가 불꽃에 닿았는지 (불꽃 윤곽보다 조금 넉넉하게)
  const inFire = (cx, cy) => hitFire(cx, cy, logLen() * 0.35);
  // 땔감에 불이 옮겨붙음: 그 자리에서 타 들어가고 획이 하나 더해짐
  function ignite(w, now) {
    wood = wood.filter((o) => o !== w);
    if (w.bent) { // 굽은 가지: 획은 그대로, 불꽃 모양만 ㄹ 로
      logs.push({ at: now, x: w.x, y: w.y, n: 3, bent: true });
      curl = true;
      curlUntil = now + CURL_TIME;
      showRule('이체');
      fire = Math.min(BASE_FIRE[level] + 0.3, fire + 0.3);
      thunk();
      trill();
      for (let k = 0; k < 18; k++) addSpark(w.x + (rand() - 0.5) * logLen(), w.y - T * 0.5, rand() < 0.4, true);
      say('curl');
      return;
    }
    logs.push({ at: now, x: w.x, y: w.y, n: level + 1 });
    level++;
    showRule('가획');
    nextAt = now + (level === 1 ? PAIR_WAIT : READ); // ㄷ 이면 먼저 흔들어 ㄸ 을 볼 틈을 줌
    pairCue = level === 1; // 곧 '흔들기' 안내
    fire = Math.min(BASE_FIRE[level] + 0.3, fire + 0.4); // 넣자마자 확 타오름
    kindle(level);
    for (let k = 0; k < 18; k++) addSpark(w.x + (rand() - 0.5) * logLen(), w.y - T * 0.5, rand() < 0.4, false);
    say(level === 1 ? 'stroke1' : 'stroke2');
  }

  /* ---------- 손짓 (불 화면에서만) ---------- */
  let rub = null; // { id, x, dir, seg }
  const SHAKE_GAP = 420; // 이 시간(ms) 안에 좌우 방향이 또 뒤집히면 흔드는 것으로 봄
  canvas.addEventListener('pointerdown', (e) => {
    if (!fireOn() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    audio();
    touched = true;
    lastInput = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* 이미 사라진 포인터 */ }
    const w = woodAt(e.clientX, e.clientY);
    if (w) { // 땔감을 집음 (부는 것 아님)
      drag = { id: e.pointerId, w, ox: w.x - e.clientX, oy: w.y - e.clientY };
      wood = wood.filter((o) => o !== w).concat(w); // 집은 것을 맨 위로
      picked = true;
      thunk(0.5);
      return;
    }
    if (stage === 'lit') { follow(e); return; } // 불이 붙은 뒤: 누르지 않아도 불이 마우스를 따라다님 (누르는 것은 따로 없음)
    rub = { id: e.pointerId, x: e.clientX, dir: 0, seg: 0 };
    blow(performance.now()); // 불씨가 있으면 누를 때마다 한 번 부는 것
  });
  canvas.addEventListener('pointermove', (e) => {
    canvas.style.cursor = drag ? 'grabbing' : fireOn() && woodAt(e.clientX, e.clientY) ? 'grab' : '';
    if (fireOn() && stage === 'lit' && !drag) { follow(e); return; }
    if (drag && e.pointerId === drag.id) {
      lastInput = performance.now();
      const w = drag.w;
      w.x = Math.max(0, Math.min(W, e.clientX + drag.ox));
      w.y = Math.max(0, Math.min(H, e.clientY + drag.oy));
      if (canUse(w) && inFire(w.x, w.y)) { // 불꽃에 닿는 순간 옮겨붙음
        drag = null;
        canvas.style.cursor = '';
        ignite(w, performance.now());
      }
      return;
    }
    if (!rub || e.pointerId !== rub.id || !fireOn()) return;
    lastInput = performance.now();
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
    fan(Math.abs(dx), reversed);
  });
  const release = (e) => {
    if (rub && e.pointerId === rub.id) rub = null;
    if (drag && e.pointerId === drag.id) { // 놓은 자리에 그대로 머묾
      drag = null;
      thunk(0.4);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // 키보드: 왼쪽·오른쪽 번갈아 = 비비기, Space·Enter = 입김, R = 처음부터 (Esc 는 원판으로, js/penta.js)
  let lastArrow = '';
  window.addEventListener('keydown', (e) => {
    if (!fireOn() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input, dialog')) return; // 버튼 누르기는 그대로 둠
    touched = true;
    lastInput = performance.now();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      audio();
      if (stage === 'lit' && lastArrow && lastArrow !== e.key) shook(performance.now()); // 번갈아 누르기 = 흔들기
      lean = e.key === 'ArrowLeft' ? -1 : 1;
      rubBy(60, lastArrow && lastArrow !== e.key);
      fan(60, lastArrow && lastArrow !== e.key);
      lastArrow = e.key;
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      audio();
      if (!e.repeat) blow(performance.now());
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { // 위: 곧은 땔감, 아래: 굽은 가지 하나를 불 바닥에 넣음
      e.preventDefault();
      audio();
      const w = wood.find((o) => !!o.bent === (e.key === 'ArrowDown') && canUse(o));
      if (!e.repeat && !drag && w) {
        const b = flameBase(fire);
        w.x = b.x;
        w.y = b.y - T * 0.45;
        ignite(w, performance.now());
        picked = true;
      }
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
      x: cornerX + (rand() - 0.3) * T * 2, y: cornerY - NB * 0.5, at: now,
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
     글자는 가운데에 조금 더 몰리되 가장자리까지 고르게 퍼짐.
     진하기는 가운데(불심)가 가장 진하고 가장자리·위로 갈수록 끊김 없이 옅어짐.
     불꽃은 ㄴ 의 꺾인 곳(비벼서 불씨가 난 자리)에서 피어남 */
  const MAX_LICKS = 140, MAX_FLAMES = 24; // 한 화면에 그리는 불꽃 글자 수 상한 (정신없지 않게 · 가볍게)
  const licks = []; // 불꽃 안의 글자 { u: 가로 자리(-1~1), v0: 생겨난 높이, at, life, k: 크기 }
  function addLick(now) {
    // 가로 자리: 가운데에 조금 더 몰리되 가장자리까지 고르게 이어짐 (윤곽만 따로 진해지지 않게)
    const q = rand() * 2 - 1;
    const u = Math.sign(q) * Math.pow(Math.abs(q), 1.25);
    const edge = Math.abs(u) > 0.8;
    const v0 = Math.pow(rand(), 1.6) * 0.5; // 대부분 바닥 가까이에서 생겨남 (아래가 촘촘)
    licks.push({
      n: glyph(), // 획을 더할수록 새로 솟는 글자가 ㄷ, ㅌ 으로 바뀜 (바람이 세면 ㄹ)
      u, v0, at: now, life: (650 + rand() * 600) * (1 - 0.5 * v0),
      k: edge ? 0.8 + rand() * 0.3 : 0.75 + rand() * 0.6,
    });
  }
  function flameLayers(f) {
    // 겉불 높이. 커져도 화면 위(버튼 줄 아래)를 넘지 않게: 넘칠 만큼은 바닥이 아래로 내려가 받아 줌(flameBase)
    const h = Math.min(S * (0.3 + 1.05 * f), flameBase(f).y - FLAME_TOP);
    const r = S * (0.1 + 0.3 * f);  // 겉불 아래 둥근 반지름
    return [
      { h, r, a: 0.42, ph: 0 },                       // 겉불
      { h: h * 0.7, r: r * 0.7, a: 0.8, ph: 1.9 },    // 속불
      { h: h * 0.48, r: r * 0.48, a: 1, ph: 3.4 },    // 불심 (가장 진하게)
    ];
  }
  // 불꽃 바닥 가운데: ㄴ 의 두 획이 만나는 꺾인 곳 — 비벼서 불이 난 바로 그 자리
  // 비벼서 불이 커지면 위로만 자라지 않고 바닥도 아래로 내려가며 커짐 (화면 밖으로 덜 나가게). 화면 아래 끝은 넘지 않음
  const FLAME_TOP = 80; // 불꽃 끝이 올라갈 수 있는 가장 위 (위쪽 버튼 줄 아래)
  // 불을 옮겼으면(fdx, fdy) 그 자리. 화면 밖·위 버튼 줄로는 나가지 않음 (왼쪽 설명 칸 위로는 갈 수 있음)
  const flameBase = (f = 0) => {
    const drop = Math.max(0, Math.min(1, f - 0.85)) * S * 0.75;
    const x = Math.max(S * 0.35, Math.min(W - S * 0.35, cornerX + fdx)); // 왼쪽 설명 칸 위까지도 옮길 수 있음
    const y = Math.max(FLAME_TOP + S * 0.45, cornerY - NB * 0.5 + fdy + drop);
    return { x, y: Math.min(H - 40, y) };
  };
  // 바닥에서 위로 v(0~1) 올라간 곳의 [가운데가 흔들린 정도, 반폭]
  let swayPh = 0; // 불꽃이 좌우로 흔들리는 박자 (매 프레임 바람 세기만큼 빨리 나아감)
  function flameWidth(L, v, t) {
    const k = 0.4; // 아래 둥근 부분이 차지하는 높이
    let w;
    if (v < k) {
      const u = (k - v) / k;
      w = L.r * Math.sqrt(Math.max(0, 1 - u * u));
    } else {
      w = L.r * Math.pow(1 - (v - k) / (1 - k), 1.2);
    }
    // 위일수록 크게 흔들림. 바람이 불면 더 빠르고 크게 굽이침 (위아래가 엇갈려 S 자로)
    // (흔들림 박자는 swayPh 로 이어 감: 시각에 바람을 곱하면 바람이 조금만 변해도 자리가 튐)
    const bw = bendNow(); // 비벼서는 휘지 않음. ㄹ(굽은 가지)일 때만 굽이침
    const sway = Math.sin(swayPh + L.ph + v * (2.6 + 2 * bw)) * L.r * (0.4 + 0.7 * bw) * v * (v + 0.6 * bw * (1 - v));
    const tongue = 1 + 0.32 * v * Math.sin(v * 11 - t * 7 + L.ph);     // 혀 모양 볼록이 위로 흘러감
    // 불을 옮기는 중이면 움직이는 반대쪽으로 휘날림 (위일수록 많이)
    const trail = -Math.max(-1.2, Math.min(1.2, drift / 900)) * L.h * 0.4 * Math.pow(v, 1.6);
    return [sway + trail, Math.max(0, w * tongue)];
  }
  function drawFlame(now, f) {
    if (f < 0.02) return;
    const t = now / 1000;
    const b = flameBase(f);
    const layers = flameLayers(f);
    const outer = layers[0];
    const big = Math.min(Math.max(9, S * 0.055) * 2.3, Math.max(6, outer.r * 0.5)); // 불꽃이 작으면 글자도 작게
    for (let i = licks.length - 1; i >= 0; i--) {
      const p = licks[i];
      const tt = (now - p.at) / p.life;
      if (tt >= 1) { licks.splice(i, 1); continue; }
      const v = Math.min(1, p.v0 + (1.02 - p.v0) * Math.pow(tt, 1.3)); // 오를수록 빨라짐
      const [sw, w] = flameWidth(outer, v, t);
      const x = b.x + sw + p.u * w;
      const y = b.y - v * outer.h;
      // 진하기: 가운데(불심)가 가장 진하고 가장자리로 갈수록, 위로 갈수록 끊김 없이 옅어짐
      // (끝이 좁아 글자가 겹쳐 쌓이므로 위로 갈수록 많이 옅게 해야 아래 가운데가 가장 진해 보임)
      const a = (1 - 0.72 * Math.pow(Math.abs(p.u), 1.4)) * (1 - 0.82 * Math.pow(v, 1.1));
      const fade = tt > 0.75 ? (1 - tt) / 0.25 : Math.min(1, tt * 8);
      drawLetter(p.n, x, y, big * p.k * (1 - 0.45 * v), a * fade);
    }
  }
  // 불꽃 끝에서 떨어져 나가 솟는 작은 글자 (불티처럼)
  function emitFlame(now, f) {
    const outer = flameLayers(f)[0];
    const b = flameBase(f);
    const [sw] = flameWidth(outer, 0.85, now / 1000);
    const speed = 60 + 120 * f;
    flames.push({
      n: glyph(), x: b.x + sw + (rand() - 0.5) * outer.r * 0.4, y: b.y - outer.h * 0.85,
      at: now, life: 500 + rand() * 500, speed,
      size: Math.max(9, S * 0.055) * (0.8 + rand() * 0.4), sway: rand() * 6.28,
    });
  }

  /* ---------- 매 프레임 (불 화면이 아니면 쉼: 사라지는 동안만 조금 더 그림) ---------- */
  let lastNow = performance.now();
  let onAt = -1e9;
  let smokeAcc = 0, flameAcc = 0, lickAcc = 0, suckAcc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    if (fireOn()) onAt = now;
    else if (now - onAt > 1200) return;
    lean *= Math.exp(-dt * 6); // 손을 멈추면 막대가 바로 섬
    updateSound(dt);

    if (stage === 'rub') {
      heat = Math.max(0, heat - (0.22 + 0.3 * heat) * dt); // 멈추면 식음
      if (heat >= HOT) smoulder = Math.min(1, smoulder + dt / TO_EMBER);
      else smoulder = Math.max(0, smoulder - dt / (TO_EMBER * 1.5));
      if (smoulder >= 1) {
        // 줄임: 불씨·입김 단계 없이, 충분히 비비면 바로 불이 붙음
        toStage('flame', now);
        fire = 0.3;
        for (let k = 0; k < 12; k++) addSpark(cornerX, cornerY - NB / 2 - T * 0.5, false, false);
        roar();
        say('caught');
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
      fire = Math.min(1.3, fire + 0.45 * dt); // 스스로 커짐
      if (fire >= 1.1) {
        toStage('lit', now); // (확 소리는 불붙을 때 한 번만)
        say('lit');
      }
    } else if (stage === 'lit') {
      // 불이 붙은 뒤에도 좌우로 비비면 불길이 커지고 촘촘해짐. 대비가 잘 보이게: 가만두면 작은 불,
      // 세게 비비면 두 배 넘게 큰 불. 비비면 빨리 커지고, 멈추면 천천히 가라앉음
      // 가만두면 더 작게 사그라들고(안 비비면 작은 불), 비비거나 흔들면 예전만큼 커짐
      const base = Math.min(1.55, BASE_FIRE[level] - 0.7 + 0.9 * wind); // 비비거나 흔들어 커지는 폭은 적당히 (너무 커지면 정신없음)
      fire = fire > base ? Math.max(base, fire - 0.15 * dt)
        : Math.min(base, fire + 1.4 * dt);
      // 불을 옮겨 땔감에 갖다 대면 옮겨붙음 (땔감을 불에 끌어 오는 것과 같음)
      for (const w of wood) if (canUse(w) && inFire(w.x, w.y)) { ignite(w, now); break; }
    }
    // 불이 붙은 뒤: 불 바닥이 마우스 조금 아래로 따라감
    if (aim && stage === 'lit') {
      const k = 1 - Math.exp(-dt / FOLLOW);
      fdx += (aim.x - cornerX - fdx) * k;
      fdy += (aim.y + AIM_DY() - (cornerY - NB * 0.5) - fdy) * k;
    }
    // 불이 움직이는 빠르기 (불꽃이 뒤로 휘날리는 정도): 부드럽게 따라가고, 멈추면 천천히 바로 섬
    {
      const bx = flameBase(fire).x;
      const v = lastBx === null || dt <= 0 ? 0 : (bx - lastBx) / dt;
      lastBx = bx;
      drift += (v - drift) * Math.min(1, dt * (Math.abs(v) > Math.abs(drift) ? 10 : 4));
    }
    if (stage === 'lit' && woodAt0 < stageAt) { woodAt0 = now; scatterWood(now); } // 불이 다 피어나면 땔감 차례 시작
    if (stage === 'lit') spawnNext(now);
    // 바람은 휘젓기를 멈추면 잦아듦. 다 잦아들면 불꽃이 다시 ㄴ·ㄷ·ㅌ 으로
    wind = Math.max(0, wind - (0.07 + 0.04 * wind) * dt); // 천천히 잦아듦: 한 번 세게 비비면 10초 가까이 이어짐
    // 굽은 가지가 다 타면(CURL_TIME) 불이 처음의 ㄴ 불로 돌아가고(획이 다 타 없어짐), 곧은 땔감부터 다시 차례로 나타남
    // → ㄴ → ㄷ(ㄸ) → ㅌ → ㄹ → ㄴ … 몇 번이든 되풀이
    if (curl && (CURL_ENABLED ? wind <= CURL_OFF : now > curlUntil)) {
      curl = false; // (설명 카드는 다음 일이 있을 때까지 이체 그대로)
      if (stage === 'lit') {
        level = 0;          // 불의 세기도 ㄴ 만큼으로 천천히 가라앉음 (BASE_FIRE[0])
        pairCue = false;
        wood = [];
        nextAt = now + READ; // 카드를 읽을 틈 뒤에 첫 땔감 (불빛 바로 바깥)
      }
      say('calm');
    }
    swayPh += dt * (2.3 + 2.5 * bendNow());

    // 연기: 뜨거울수록 많이. 불씨 단계에서는 불씨가 숨 쉬는 박자에 맞춰 몽글몽글 피어오름 (입김 박자의 신호)
    const breathe = Math.pow(0.5 + 0.5 * Math.sin(((now - stageAt) / 1000) * Math.PI * 2 * 0.9), 3);
    const smokeRate = stage === 'rub' ? Math.max(0, (heat - 0.35) * 14) + smoulder * 8
      : stage === 'ember' ? (1 + ember * 2) * (0.3 + 5 * breathe) : 0;
    smokeAcc += smokeRate * dt;
    while (smokeAcc >= 1) { smokeAcc -= 1; addSmoke(now, stage === 'rub' ? heat : 0.6); }
    // 불꽃의 세기: 불씨가 거의 살아났을 때 작게 날름, 불이 붙으면 불길
    const f = stage === 'ember' ? clamp01((ember - 0.45) / 0.55) * 0.18
      : stage === 'flame' || stage === 'lit' ? fire : 0;
    const flameRate = f > 0.25 && flames.length < MAX_FLAMES ? (1 + 3.5 * f) * (0.7 + 0.8 * wind) : 0; // 끝에서 떨어져 나가는 글자
    flameAcc += flameRate * dt;
    while (flameAcc >= 1) { flameAcc -= 1; emitFlame(now, f); }
    // 불꽃 안에서 솟는 글자. 너무 많으면 서로 겹쳐 글자 모양이 안 보이므로 성기게 (불꽃 윤곽은 유지될 만큼만)
    lickAcc += (f > 0.02 && licks.length < MAX_LICKS ? (12 + 80 * f) * (0.75 + 0.7 * wind) : 0) * dt; // 가만두면 성기고, 비빌수록 조금 촘촘 (글자 수 상한)
    while (lickAcc >= 1) { lickAcc -= 1; addLick(now); }
    if (f <= 0.02) licks.length = 0;
    // 타닥 소리: 화면 새로 고침 횟수와 상관없이 1초에 1~4번쯤만 (전엔 1초에 스무 번 가까이 나서 시끄러웠음)
    if ((stage === 'flame' || stage === 'lit') && rand() < dt * fire * (1 + 0.6 * level)) crackle();

    shot = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // 어두운 화면(바탕이 검음)에서는 불빛 둘레가 살짝 밝아 보이게 바탕에 옅은 빛을 깖 (밝은 화면은 바탕이 이미 흼)
    // 어두운 화면: 들어오면 화면이 푸르스름한 달빛으로 조금 밝았다가, 밤이 내리며 그 빛이 바깥에서부터 꺼져 들어옴
    // (밝은 화면의 어둠이 조여 오는 것과 같은 자리 nightIn~nightOut 을 씀)
    if (nightOut > 0 && nightK < 0.999 && fireOn() && document.documentElement.dataset.theme === 'dark') {
      const M = 0.42 * (1 - nightK);
      const g = nightGradient((a) => `rgba(178,192,224,${M * (1 - a)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    if (nightK > 0.01 && lightR > 0 && document.documentElement.dataset.theme === 'dark') {
      const g = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, lightR);
      g.addColorStop(0, `rgba(255,236,210,${0.1 * nightK * (1 - lightC)})`);
      g.addColorStop(1, 'rgba(255,236,210,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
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

    const ease = (t) => 1 - Math.pow(1 - clamp01(t), 3);
    const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
    const hx = flameBase(f).x; // 불 바닥 가운데: ㄴ 과 땔감이 빨려 드는 곳
    const ends = [];           // 이번 프레임에 타고 있는 끝 (작은 글자가 여기서 불 속으로 빨려 듦)

    // 큰 ㄴ: 가로 판(ㅡ)은 그대로, 세로 막대(ㅣ)는 비비는 쪽으로 살짝 기울고 뜨거우면 잘게 떨림.
    // 불이 붙으면 타 사라짐: 불이 난 꺾인 곳(두 획이 만나는 곳)에서부터 타 들어감 —
    // 막대는 밑동에서 위로, 판은 왼쪽 끝(꺾인 곳)에서 오른쪽으로 타는 자리가 번져 나감
    const bp = stage === 'flame' || stage === 'lit' ? clamp01((now - burnAt) / BURN) : 0;
    if (bp < 1 && !held) {
      const se = smooth(bp / 0.85); // 막대가 밑동부터 타 올라간 정도
      const be = smooth(bp / 0.95); // 판이 꺾인 곳부터 타 나간 정도
      const jitter = !reduce && stage === 'rub' ? (rand() - 0.5) * T * 0.4 * heat : 0;
      const sTop = cornerY + NB / 2 - S;
      const sBot = cornerY + NB / 2 - S * se;                       // 막대의 타는 자리
      const bx0 = cornerX - NS / 2 + NW * be;                       // 판의 타는 자리
      const bx1 = cornerX - NS / 2 + NW;
      ctx.globalAlpha = bp > 0.85 ? (1 - bp) / 0.15 : 1;
      ctx.fillStyle = ctx.strokeStyle;
      // 막대와 판을 면으로 채워 그림: 막대는 윗면·밑면이 평평하게, 판의 왼쪽 끝은 막대의 왼쪽 변을 그대로 이어
      // 비스듬히 깎음 → 기울어도 꺾인 곳 바깥이 한 줄로 깔끔하게 이어지고 아무것도 삐져나오지 않음
      const { cxAt, hw, yk, yb } = nieunEdge(cornerX + lean * S * 0.08 + jitter);
      // 한 번에 채워 두 면이 만나는 곳에 이음매(가는 선)가 생기지 않게
      ctx.beginPath();
      if (bx1 - bx0 > 0.5) {
        ctx.moveTo(Math.max(bx0, cxAt(yk) - hw), yk);
        ctx.lineTo(bx1, yk);
        ctx.lineTo(bx1, yb);
        ctx.lineTo(Math.max(bx0, cxAt(yb) - hw), yb);
        ctx.closePath();
      }
      if (sBot - sTop > 0.5) {
        ctx.moveTo(cxAt(sTop) - hw, sTop);
        ctx.lineTo(cxAt(sTop) + hw, sTop);
        ctx.lineTo(cxAt(sBot) + hw, sBot);
        ctx.lineTo(cxAt(sBot) - hw, sBot);
        ctx.closePath();
      }
      ctx.fill();
      if (bp > 0) {
        if (sBot - sTop > 0.5) ends.push({ x: cornerX, y: sBot, n: 0 });
        if (bx1 - bx0 > 0.5) ends.push({ x: bx0, y: cornerY, n: 0 });
      }
    }

    // 불이 옮겨붙은 땔감: 닿은 그 자리에서 양 끝부터 가운데로 타 들어가 사라짐
    for (let i = logs.length - 1; i >= 0; i--) {
      const L = logs[i];
      const u = clamp01((now - L.at) / 1100);
      if (u >= 1) { logs.splice(i, 1); continue; }
      const cx = L.x;
      const y = L.y;
      const half = (logLen() / 2) * (1 - smooth(u));
      ctx.globalAlpha = u > 0.8 ? (1 - u) / 0.2 : 1;
      ctx.lineWidth = T * 0.85 * (1 - 0.4 * u);
      woodPath(cx, y, half, L.bent);
      ctx.stroke();
      if (u > 0) { ends.push({ x: cx - half, y, n: L.n }); ends.push({ x: cx + half, y, n: L.n }); }
    }

    // 타는 끝에서 작은 글자가 떨어져 나와 불 속으로 빨려 듦
    if (ends.length && !reduce) {
      suckAcc += 36 * dt;
      while (suckAcc >= 1) {
        suckAcc -= 1;
        const e = ends[Math.floor(rand() * ends.length)];
        sucks.push({ x: e.x, y: e.y, at: now, life: 500 + rand() * 500, n: e.n, size: Math.max(8, S * 0.05) * (0.8 + rand() * 0.5) });
        if (rand() < 0.3) addSpark(e.x, e.y, false, false);
      }
    } else suckAcc = 0;
    {
      const outer = flameLayers(Math.max(f, 0.3))[0];
      const tx = hx, ty = flameBase(f).y - outer.h * 0.35;
      for (let i = sucks.length - 1; i >= 0; i--) {
        const q = sucks[i];
        const t = (now - q.at) / q.life;
        if (t >= 1) { sucks.splice(i, 1); continue; }
        const k = t * t; // 처음엔 천천히, 불에 가까울수록 빨리 빨려 듦
        const x = q.x + (tx - q.x) * k;
        const y = q.y + (ty - q.y) * k - Math.sin(Math.PI * t) * S * 0.08;
        drawLetter(q.n, x, y, q.size * (1 - 0.6 * t), 0.9 * (1 - k));
      }
    }
    ctx.globalAlpha = 1;

    // 흩어져 있는 땔감 (끌고 있는 것은 맨 나중에 위에 그림)
    const logLine = (w, cx, y, a) => {
      ctx.globalAlpha = a * (canUse(w) ? 1 : 0.3); // 지금 넣을 수 없는 것(ㄹ 로 타는 동안 등)은 옅게
      ctx.lineWidth = T * 0.85;
      woodPath(cx, y, logLen() / 2, w.bent);
      ctx.stroke();
    };
    if (stage === 'lit') {
      // (어둠 속 땔감은 밤에 가려 안 보이고, 불빛이 닿아야 드러남 — drawNight). 나타날 땐 스르르
      wood.forEach((w) => {
        if (drag && drag.w === w) return;
        logLine(w, w.x, w.y, clamp01((now - (w.at || 0)) / 600));
      });
    }
    ctx.globalAlpha = 1;

    // (꺾인 곳 둘레의 열 자국 선은 없앰 — 열기는 막대의 떨림과 연기로, 불씨의 박자는 연기로 보임)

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

    // 끌고 있는 땔감은 맨 위에
    if (drag) {
      ctx.lineCap = 'butt';
      logLine(drag.w, drag.w.x, drag.w.y, 1);
    }
    ctx.globalAlpha = 1;
    drawNight(now, dt, f);
    drawGlint(now);
    drawGuide(now, dt);
  }

  /* ---------- 안내 동작 (나무·연못·쇠·흙처럼) ----------
     처음 들어와 잠깐, 또는 한 번 해 본 뒤 오래 멈추면 옅은 손끝과 그림으로 지금 해 볼 수 있는 것을 차례로 보여 줌:
       비비기(좌우로 문지르기) · 불꽃을 들고 어둠 속 땔감 찾아가기(가획 카드) · ㄷ 불꽃을 잡고 흔들기(ㄸ, 병서 카드) ·
       굽은 가지를 불에 대기(이체 카드) · 불꽃을 잡고 끌어 어둠 비추기
     밤의 어둠 위에 그림: 그 자리가 어두우면 밝은 색, 빛이 닿는 곳이면 글자색 → 어디서든 보임.
     화면을 누르거나 키를 누르면 바로 사라짐 */
  // (x, y) 의 밤 어둠 정도로 안내 색을 고름 (어두운 화면은 밤도 바탕색이라 글자색 그대로)
  function gCol(x, y) {
    if (document.documentElement.dataset.theme === 'dark' || nightK < 0.05) return ink;
    const u = clamp01((Math.hypot(x - lightX, y - lightY) - nightIn) / Math.max(1, nightOut - nightIn));
    return nightK * u > 0.4 ? '#e9e9ec' : ink;
  }
  const G_FIRST = 2400, G_IDLE = 9000;  // 안내가 나오기까지 (ms): 처음 / 한 번 해 본 뒤
  const G_PHASE = 3400, G_GAP = 350;    // 한 장면 길이 · 장면 사이 쉼 (ms)
  const G_CUE = 1200;                   // ㄷ 이 된 뒤 흔들기 안내가 나오기까지 (ms)
  let pairCue = false;                  // ㄷ 이 되었고 아직 흔들어 ㄸ 을 안 만들어 봄
  const G_KINDS = ['rub', 'log', 'pair', 'bent', 'move'];
  const G_CARD = { log: '가획', pair: '병서', bent: '이체' };
  let lastInput = 0, touched = false, gFam = 'sans-serif';
  const guide = { a: 0, i: -1, t0: 0, sc: null };
  const gSmooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
  function guideScene(kind) {
    if (kind === 'rub') return stage === 'rub' ? { kind } : null;
    if (stage !== 'lit' || curl || now0() - stageAt < 1500) return null;
    if (kind === 'log' || kind === 'bent') {
      const w = wood.find((o) => !!o.bent === (kind === 'bent') && canUse(o));
      return w ? { kind, x: w.x, y: w.y, bent: !!w.bent } : null;
    }
    if (kind === 'pair') return level === 1 ? { kind } : null;
    return { kind }; // move
  }
  const now0 = () => performance.now();
  function gFinger(x, y, sinceDown, alpha) {
    ctx.fillStyle = ctx.strokeStyle = gCol(x, y);
    if (sinceDown >= 0 && sinceDown < 450) {
      const k = sinceDown / 450;
      ctx.globalAlpha = alpha * 0.8 * (1 - k);
      ctx.lineWidth = Math.max(1.5, T * 0.15);
      ctx.beginPath();
      ctx.arc(x, y, S * (0.04 + 0.12 * k), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4, T * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  function gLabel(text, x, y, alpha) {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gCol(x, y);
    ctx.font = `600 ${Math.round(Math.max(15, S * 0.085))}px ${gFam}`;
    ctx.textBaseline = 'bottom';
    const w = ctx.measureText(text).width;
    ctx.textAlign = 'left';
    ctx.fillText(text, Math.max(8, Math.min(W - w - 8, x - w / 2)), y);
  }
  function drawGuide(now, dt) {
    // ㄷ 이 되었는데 아직 안 흔들어 봤으면: 손을 떼고 잠깐(G_CUE)만 지나도 바로 '흔들기' 안내 (ㅅ 처럼 빠르게)
    const cue = pairCue && level === 1 && !curl && stage === 'lit';
    let want = fireOn() && !rub && !drag && !held
      && now - lastInput > (cue ? G_CUE : touched ? G_IDLE : G_FIRST);
    if (want && (!guide.sc || now - guide.t0 > G_PHASE + G_GAP)) {
      let sc = cue ? guideScene('pair') : null;
      if (sc) guide.i = G_KINDS.indexOf('pair');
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
    const G = guide.sc;
    const tp = now - guide.t0;
    if (!G || tp > G_PHASE) return;
    const fade = guide.a * gSmooth(tp / 200) * (1 - gSmooth((tp - (G_PHASE - 400)) / 400));
    if (fade > 0.3 && G_CARD[G.kind]) showRule(G_CARD[G.kind]);
    const fa = 0.6 * fade, la = 0.75 * fade * gSmooth((tp - 250) / 300);
    const b = flameBase(fire);
    ctx.save();
    if (G.kind === 'rub') {
      // 막대 가운데를 좌우로 빠르게 문지름
      const y = cornerY + NB / 2 - S * 0.55;
      const x = cornerX + (tp > 300 ? Math.sin(((tp - 300) / 1000) * Math.PI * 2 * 2.2) * S * 0.28 : 0);
      gFinger(x, y, tp - 150, fa);
      gLabel(txt('gRub'), cornerX + NW * 0.3, cornerY + NB / 2 - S - S * 0.08, la);
    } else if (G.kind === 'log' || G.kind === 'bent') {
      // 불꽃을 잡아 들고 어둠 속 땔감 쪽으로 (땔감 자리는 끝에 옅게 드러남)
      const outer = flameLayers(fire)[0];
      const sx = b.x, sy = b.y - outer.h * 0.3;
      const k = gSmooth((tp - 400) / 1700);
      // 땔감 바로 앞까지만 (실제로 닿아 타 버리지 않게, 안내는 그림일 뿐)
      const tx = G.x + (sx - G.x) * 0.25, ty = G.y + (sy - G.y) * 0.25;
      const x = sx + (tx - sx) * k, y = sy + (ty - sy) * k;
      ctx.globalAlpha = 0.45 * fade * gSmooth((tp - 1500) / 600);
      ctx.strokeStyle = gCol(G.x, G.y);
      ctx.lineWidth = T * 0.85;
      ctx.lineCap = 'butt';
      woodPath(G.x, G.y, logLen() / 2, G.bent);
      ctx.stroke();
      gFinger(x, y, tp - 200, fa);
      gLabel(txt(G.bent ? 'gBent' : 'gLog'), x, y - S * 0.14, la);
    } else {
      // 불꽃을 잡고: 흔들기(ㄷ → ㄸ) 또는 천천히 끌어 옮기기
      const outer = flameLayers(fire)[0];
      const fy = b.y - outer.h * 0.3;
      let x = b.x;
      if (G.kind === 'pair') {
        if (tp > 300) x += Math.sin(((tp - 300) / 1000) * Math.PI * 2 * 2.4) * S * 0.16;
        // 흔드는 동안 불꽃 글자가 ㄸ 이 되는 모습
        // (저장 그림에 들어가지 않게 drawLetter 대신 직접 그림)
        if (tp > 900) {
          ctx.save();
          ctx.globalAlpha = 0.7 * fade * gSmooth((tp - 900) / 300);
          ctx.translate(b.x + S * 0.62, fy - S * 0.1);
          ctx.scale(S * 0.28, S * 0.28);
          ctx.lineWidth = 0.13;
          ctx.lineCap = 'butt';
          ctx.lineJoin = 'miter';
          ctx.strokeStyle = gCol(b.x + S * 0.62, fy);
          letterPath(ctx, 4);
          ctx.stroke();
          ctx.restore();
        }
      } else if (tp > 300) {
        const k = Math.sin(Math.min(1, (tp - 300) / 2600) * Math.PI);
        x += k * S * 0.6 * (b.x > W * 0.6 ? -1 : 1);
      }
      gFinger(x, fy, tp - 150, fa);
      gLabel(txt(G.kind === 'pair' ? 'gPair' : 'gMove'), b.x, b.y - outer.h - S * 0.06, la);
    }
    ctx.restore();
  }

  /* ---------- 밤: 불 화면은 어두운 밤. 불이 둘레를 밝힘 ----------
     비비는 동안엔 달아오른 꺾인 곳이 ㄴ 둘레만 어슴푸레 비추고, 불이 붙으면 불꽃 둘레가 환해짐.
     획을 더해 불이 ㄷ · ㅌ 으로 세질수록, 세게 비빌수록 더 멀리까지 밝음. 불을 옮기면 빛도 따라감
     (어둠 속 땔감은 불을 가까이 가져가야 잘 보임). 어둠은 캔버스 위에 덮는 가운데가 뚫린 그러데이션 */
  const NIGHT = 1;              // 빛이 닿지 않는 곳의 어둠 (1: 아무것도 안 보임, 바탕과 같은 색)
  const DUSK = 9;               // 밝은 데서 밤이 다 내리기까지(s)
  let nightT = 0, nightK = 0;   // 밤이 내린 정도 (화면에 들어오면 천천히 어두워짐)
  let lightR = 0, lightC = 0.6, lightX = 0, lightY = 0;
  let nightIn = 0, nightOut = 0, nightStops = []; // 이번 어둠의 모양 (어두운 화면의 달빛도 같은 모양으로 꺼짐)
  // 어둠의 모양(nightIn 안쪽은 첫 단계 그대로, nightIn~nightOut 사이에 단계들)을 가운데 반지름 0 인 그러데이션으로
  // (안쪽 원을 주면 그 안은 아예 칠해지지 않아 구멍이 뚫림)
  function hexRGB(c) {
    const m = /^#([0-9a-f]{6})$/i.exec(c.trim());
    if (!m) return '';
    const n = parseInt(m[1], 16);
    return `${n >> 16},${(n >> 8) & 255},${n & 255}`;
  }
  function nightGradient(color) {
    const g = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, nightOut);
    g.addColorStop(0, color(nightStops[0][1]));
    // (계산 오차로 1 을 아주 조금 넘으면 addColorStop 이 오류를 내고 그 프레임이 멈추므로 0~1 로 묶음)
    for (const [u, a] of nightStops) g.addColorStop(clamp01((nightIn + u * (nightOut - nightIn)) / nightOut), color(a));
    return g;
  }
  function drawNight(now, dt, f) {
    // 들어오면 처음엔 낮처럼 밝다가 해가 지듯 천천히(DUSK 초) 어두워짐. 나가면 바로 걷힘
    nightT = fireOn() ? Math.min(1, nightT + dt / DUSK) : Math.max(0, nightT - dt * 3);
    nightK = nightT * nightT * (3 - 2 * nightT);
    let R, C, X, Y;
    if (stage === 'rub' || stage === 'ember') {
      const k = Math.max(heat, smoulder);
      X = cornerX + NW * 0.3; Y = cornerY - S * 0.35;
      R = S * (1.1 + 0.4 * k);
      C = 0.6 - 0.4 * k;
    } else {
      const b = flameBase(f);
      X = b.x; Y = b.y - flameLayers(f)[0].h * 0.35;
      // 빛은 거의 불의 세기(f)만 따름: ㄷ · ㅌ 이어도 가만두면 작아지고, 비비거나 흔들어야 넓어짐.
      // 획 수(가획)로 넓어지는 몫은 아주 조금만
      // 빛 둘레는 예전보다 20% 쯤 좁게, 한가운데도 아주 환하지 않게 살짝 어둠을 남김
      R = S * (0.72 + 0.6 * f + 0.08 * level);
      C = 0.18;
    }
    if (!lightR) { lightR = R; lightC = C; lightX = X; lightY = Y; }
    const e = Math.min(1, dt * 3);
    lightR += (R - lightR) * e;
    lightC += (C - lightC) * e;
    lightX += (X - lightX) * Math.min(1, dt * 14);
    lightY += (Y - lightY) * Math.min(1, dt * 14);
    const flick = reduce ? 1 : 1 + (0.012 * Math.sin(now / 110) + 0.008 * Math.sin(now / 47)) * Math.min(1, f + 0.3); // 아주 살짝만 일렁임
    // 어둠은 화면 바깥에서부터 안으로 죄어 옴: 처음엔 빛의 테두리(rOut)가 화면 네 귀퉁이 밖에 있고
    // 그 안쪽(rIn 까지)은 다 밝음. 저물수록 테두리가 불빛 둘레(r)까지 좁혀 들어오고 안쪽 밝은 곳도 줄어듦
    const k = nightK;
    const far = Math.max(Math.hypot(lightX, lightY), Math.hypot(W - lightX, lightY),
      Math.hypot(lightX, H - lightY), Math.hypot(W - lightX, H - lightY));
    const r = Math.max(1, lightR * flick);
    const rOut = far / 0.75 + (r - far / 0.75) * k;
    const rIn = rOut * 0.75 * (1 - k);
    const C0 = lightC * k;
    const D = NIGHT * Math.min(1, k * 4); // 맨 처음 귀퉁이가 갑자기 어두워지지 않게
    const stops = [[0, C0], [0.4, C0 + (1 - C0) * 0.22], [0.75, C0 + (1 - C0) * 0.7], [1, 1]];
    nightIn = rIn; nightOut = rOut; nightStops = stops;
    if (nightK < 0.01 || !fireOn()) {
      unmaskUI();
      if (nightK < 0.01) return;
    }
    // 밤의 색: 어두운 화면은 바탕색 그대로(빛이 안 닿는 곳은 바탕과 똑같아짐), 밝은 화면은 검푸른 밤
    const nc = document.documentElement.dataset.theme === 'dark' ? hexRGB(paper) || '5,5,9' : '5,5,9';
    const g = nightGradient((a) => `rgba(${nc},${a * D})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 설명·버튼 가림막은 일렁임 없이 (매 프레임 바뀌면 화면 다시 그리기가 무거움)
    if (fireOn()) {
      const mOut = far / 0.75 + (Math.max(1, lightR) - far / 0.75) * k;
      maskUI(D, mOut * 0.75 * (1 - k), mOut);
    }
  }

  /* 왼쪽 설명·버튼도 불빛이 닿는 만큼만 보임: 캔버스의 어둠과 똑같은 모양의 둥근 가림막(mask)을 씌움.
     불 가까운 부분은 또렷하고, 멀어질수록 흐려지다 빛이 안 닿는 곳은 아예 안 보임.
     버튼은 손을 대면(마우스를 올리거나 키보드로 고르면) 바로 보임 */
  // (설명 칸은 오행·카드 덩어리마다 따로: 칸 전체에 씌우면 칸 상자 밖으로 나온 오행 제목이 잘려 안 보임)
  const UI_SEL = ['.side-info[data-scene="fire"] > *', '#to-penta', '.top-right .tool-btn', '#theme-toggle'];
  let uiEls = null, masked = false;
  function maskUI(D, mIn, mOut) {
    if (!uiEls) uiEls = UI_SEL.flatMap((s) => [...document.querySelectorAll(s)]);
    const span = mOut - mIn;
    for (const el of uiEls) {
      if (el.matches(':hover, :focus-visible')) { setMask(el, ''); continue; }
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const cx = Math.round(lightX - r.left), cy = Math.round(lightY - r.top);
      const list = [`rgba(0,0,0,${(1 - nightStops[0][1] * D).toFixed(2)}) 0px`].concat(nightStops.map(([u, a]) =>
        `rgba(0,0,0,${(1 - a * D).toFixed(2)}) ${Math.round(mIn + u * span)}px`));
      setMask(el, `radial-gradient(circle ${Math.round(Math.max(1, mOut))}px at ${cx}px ${cy}px, ${list.join(', ')})`);
    }
    masked = true;
  }
  function unmaskUI() {
    if (!masked || !uiEls) return;
    for (const el of uiEls) setMask(el, '');
    masked = false;
  }
  function setMask(el, v) {
    if (el._fireMask === v) return; // 그대로면 건드리지 않음
    el._fireMask = v;
    el.style.maskImage = v;
    el.style.webkitMaskImage = v;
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
      // 큰 ㄴ 은 불이 붙기 전에만 (붙은 뒤엔 타 사라짐)
      ...(stage === 'rub' || stage === 'ember' ? [
        // 판과 막대를 면으로 (화면과 같음: 판 왼쪽 끝은 막대 왼쪽 변을 이어 비스듬히 깎음)
        (() => {
          const { cxAt, hw, yk, yb, yt } = nieunEdge(cornerX + lean * S * 0.08);
          const bx1 = cornerX - NS / 2 + NW;
          const sub = (pts) => `M${pts.map((p) => `${f(p[0])} ${f(p[1])}`).join('L')}Z`;
          return `  <path d="${sub([[cxAt(yk) - hw, yk], [bx1, yk], [bx1, yb], [cxAt(yb) - hw, yb]])}${sub([[cxAt(yt) - hw, yt], [cxAt(yt) + hw, yt], [cxAt(yb) + hw, yb], [cxAt(yb) - hw, yb]])}" fill="${ink}" stroke="none"/>`;
        })(),
      ] : []),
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
    // 원판의 ㄴ ↔ 이 화면의 글자 (js/penta.js 가 그 사이를 날려 보냄): 잉크 가운데 (x, y), 잉크 높이 h, 기울기 a.
    // 큰 ㄴ 이 아직 있으면 그 ㄴ, 다 타 버렸으면 불꽃 바닥에서 솟는 ㄴ
    glyph() {
      layout();
      const bp = stage === 'flame' || stage === 'lit' ? clamp01((performance.now() - burnAt) / BURN) : 0;
      if (bp < 0.5) return { x: cornerX - NS / 2 + NW / 2, y: cornerY + NB / 2 - S / 2, h: S, a: 0 };
      const b = flameBase(fire);
      return { x: b.x, y: b.y - S * 0.3, h: S * 0.45, a: 0, fade: true };
    },
    // 날아오는 동안은 큰 ㄴ 을 그리지 않음 (날아온 글자가 내려앉으면 이어서 그림)
    hold(on) { held = !!on; },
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

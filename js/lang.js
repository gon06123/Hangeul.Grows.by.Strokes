/* 원판 화면 아래 가운데: Language — 위에 작은 검은 창, 한국어 / English 를 고르면 화면 글이 바뀜.
   고른 말은 이 브라우저에 기억해 둠 (처음에는 한국어).
   한국어 글은 index.html 에 그대로 두고, 처음 읽을 때 저장해 두었다가 되돌림.
   바뀐 뒤 document 에 'langchange' 이벤트를 보냄 (js/links.js 의 소개 창 제목, js/theme.js 의 음양 이름) */
(() => {
  const root = document.documentElement;
  const live = document.getElementById('live');

  // [선택자, 영어] — 영어가 문자열이면 맞는 요소 모두에, 배열이면 차례대로 하나씩
  const EN = [
    // 나무·연못 화면 왼쪽 설명
    ['.side-info[data-scene="tree"] .el-sound', 'Molar sound ㄱ → ㅋ · variant ㆁ'],
    ['.side-info[data-scene="pond"] .el-sound', 'Throat sound ㅇ → ㆆ → ㅎ'],
    ['.side-info[data-scene="tree"] .el-name', '<span class="el-hanja">木</span>Wood'],
    ['.side-info[data-scene="tree"] .el-sense', 'Growth · Reaching out'],
    ['.side-info[data-scene="pond"] .el-name', '<span class="el-hanja">水</span>Water'],
    ['.side-info[data-scene="pond"] .el-sense', 'Flow · Condensing'],
    ['.side-info[data-scene="metal"] .el-name', '<span class="el-hanja">金</span>Metal'],
    ['.side-info[data-scene="metal"] .el-sense', 'Firmness · Sharpness'],
    ['.side-info[data-scene="metal"] .el-sound', 'Tooth sound ㅅ → ㅈ → ㅊ · variant ㅿ'],
    ['.rule[data-rule="가획"] .rule-name', 'Adding strokes'],
    ['.rule[data-rule="병서"] .rule-name', 'Doubling'],
    ['.rule[data-rule="이체"] .rule-name', 'Variant form'],
    ['.rule[data-rule="손맛"] .rule-name', 'Stack to the sky'],
    ['.side-info[data-scene="earth"] .el-name', '<span class="el-hanja">土</span>Earth'],
    ['.side-info[data-scene="earth"] .el-sense', 'Gathering · Embracing'],
    ['.side-info[data-scene="earth"] .el-sound', 'Lip sound ㅁ → ㅂ → ㅍ · ㅃ'],
    ['.rule[data-rule="쌓기"] .rule-name', 'Piling soil'],
    ['.rule[data-rule="무너짐"] .rule-name', 'Collapse · Sharing'],
    ['.rule[data-rule="무너짐"] .rule-eg', 'ㅃ + a stroke → ㅁ · one to each of four neighbours'],
    ['.rule[data-rule="모임"] .rule-name', 'Gathering · Embracing'],
    ['.side-info[data-scene="fire"] .el-name', '<span class="el-hanja">火</span>Fire'],
    ['.side-info[data-scene="fire"] .el-sense', 'Spreading · Blazing'],
    ['.side-info[data-scene="fire"] .el-sound', 'Tongue sound ㄴ → ㄷ → ㅌ · variant ㄹ'],
    ['.rule[data-rule="비비기"] .rule-name', 'Rubbing'],
    ['.rule[data-rule="입김"] .rule-name', 'Blowing'],
    // 차례: 나무(4) → 연못(2) → 쇠(4) → 흙(5) → 불(3) (index.html 의 차례)
    ['.rule-desc', [
      'Add a stroke to a basic letter, and its sound grows stronger.',
      'Write the same letter side by side to mark a tense sound.',
      'A letter made in a different shape instead of following the order of added strokes. There are three: ㆁ, ㄹ and ㅿ.',
      'ㆁ (old ieung) is made by closing the throat with the root of the tongue and sending the sound through the nose — a molar sound, like ㄱ. That is why it belongs with ㄱ. But because it sounds like ㅇ, it borrows the shape of ㅇ, modeled on the throat.',
      'Add a stroke to a basic letter, and its sound grows stronger.',
      'Write the same letter side by side to mark a tense sound.',
      'Stack the metal letters until the top of the tower touches the top of the screen. Lift one high and slam it down, crash two of the same letter together, or scrape one along the floor for a long time to change the metal — and each time, a new ㅅ falls.',
      'Each time you lift a letter high and slam it onto the floor, a stroke grows. More strokes make it heavier, and its sound stronger.',
      'Write the same letter side by side to mark a tense sound. Crash two of the same letter together hard and they join; different letters bounce apart.',
      'A letter made by changing the shape instead of adding a stroke. Like a ㅅ heated until it softens, ㅿ (ban-siot) is a softer sound than ㅅ.',
      'Tap or rub the cells to add strokes one by one. Hold to keep pouring.',
      'Add a stroke to a basic letter, and its sound grows stronger. The more strokes, the heavier the soil.',
      'Write the same letter side by side to mark a tense sound. ㅃ is the heaviest letter the soil can bear.',
      'Overflowing soil returns to ㅁ and gives its four strokes to the cells above, below and beside it. If a neighbour was ㅃ, it collapses too, and the slide spreads.',
      'Soil holds what it receives and shares it with its neighbours when it overflows. Collapsed ground settles and takes in new soil again.',
      'ㄴ is shaped like a stick (ㅣ) standing on a board (ㅡ). Rub quickly left and right to heat the corner. Keep it smoking and an ember will form.',
      'Tap and release to blow once. Blow in time with the ember\'s breathing and it comes alive; blow too fast and it scatters.',
      'Add a stroke to a basic letter, and its sound grows stronger. As the ember comes alive, the fire grows stronger too.',
    ]],
    ['.rule-note', [
      'After the 16th century ㆁ merged into ㅇ; today it lives on only as the sound of ㅇ at the end of a syllable.',
      'ㆆ (yeorin hieut) was one of the 17 initial consonants of Hunminjeongeum, but it disappeared after the 15th century and is no longer used.',
      'In Hunminjeongeum, ㆅ was the initial sound of 洪 (hong), but it disappeared after the 15th century and is no longer used.',
      'ㅿ fell out of use after the 16th century.',
    ]],

    // 원판 맨 위 칸의 오행 설명
    ['.penta-eyebrow', 'Yin-Yang &amp; Five Elements 陰陽五行'],
    ['.element .el-name', [
      '<span class="el-hanja">木</span>Wood',
      '<span class="el-hanja">火</span>Fire',
      '<span class="el-hanja">土</span>Earth',
      '<span class="el-hanja">金</span>Metal',
      '<span class="el-hanja">水</span>Water',
    ]],
    ['.element .el-sense', [
      'Growth · Reaching out',
      'Spreading · Blazing',
      'Gathering · Embracing',
      'Firmness · Sharpness',
      'Flow · Condensing',
    ]],
    ['.element .el-why', [
      'The molars are uneven and long, so they belong to wood',
      'The tongue moves nimbly, so it belongs to fire',
      'The lips are square and close together, so they belong to earth',
      'The teeth are hard and cut, so they belong to metal',
      'The throat is deep and moist, so it belongs to water',
    ]],
    ['.element .el-meta', [
      'Molar sound ㄱ → ㅋ · variant ㆁ',
      'Tongue sound ㄴ → ㄷ → ㅌ · variant ㄹ',
      'Lip sound ㅁ → ㅂ → ㅍ',
      'Tooth sound ㅅ → ㅈ → ㅊ · variant ㅿ',
      'Throat sound ㅇ → ㆆ → ㅎ',
    ]],

    // About project 창: 그림
    ['.fig-organ', ['Molars', 'Tongue', 'Lips', 'Teeth', 'Throat']],
    ['.fig-core-name', 'Yin-Yang 陰陽'],
    ['.fig-core-cap', ['Sky', 'Earth', 'Human']],
    ['.fig-yy-name', ['Yang 陽', 'Yin 陰']],
    ['.fig-yy-cap', ['Dot up · out', 'Dot down · in']],

    // About project 창: 글
    ['.about-title', 'The Philosophy of Hangeul'],
    ['.about-body > p:not(.about-copy)', 'Hangeul\'s consonants are shaped after the organs that make each sound; its vowels, after heaven, earth and humankind. This project is an interactive website where you draw and turn the letters yourself to feel the principles of letter-making set out in the <i>Hunminjeongeum Haerye</i>.'],
    ['.about-list li', [
      '<b>Yin-Yang and the Five Elements</b> A long-held East Asian idea that everything in the world arises from two paired forces, yin (陰) and yang (陽), and from five forces — wood (木), fire (火), earth (土), metal (金) and water (水) — that circulate and combine.',
      '<b>Its link to Hangeul</b> The <i>Hunminjeongeum Haerye</i> says that “the way of heaven and earth is nothing but yin-yang and the five elements,” and, seeing the same principle in human speech, created the letters accordingly.',
      '<b>Consonants · Five Elements</b> The places where sounds are made were divided into five and paired with the elements. The throat (ㅇ) is deep and moist: water. The molars (ㄱ) are uneven and long: wood. The tongue (ㄴ) moves nimbly: fire. The teeth (ㅅ) are hard: metal. The lips (ㅁ) are square and close together: earth.',
      '<b>Vowels · Yin-Yang</b> The vowels are modeled on heaven (·), earth (ㅡ) and humankind (ㅣ). Heaven is yang, earth is yin, and humankind joins the two. ㅗ and ㅏ, with the dot above or outside, are yang; ㅜ and ㅓ, with the dot below or inside, are yin.',
    ]],
    ['.about-copy', '© 2026 The Philosophy of Hangeul. All rights reserved.'],

    // 처음 화면 소개 (천·지·인 이름은 js/penta.js 가 먼저 만들어 둠)
    ['.intro-title', 'The Philosophy of Hangeul'],
    ['.intro-desc', [
      'Consonants are shaped after the organs that make each sound; vowels, after heaven, earth and humankind.',
      'Draw the strokes yourself and feel the yin-yang and five-element principles beneath them.',
    ]],
    ['.intro-hint', 'Tap the screen to begin'],
  ];
  const TITLE = { ko: document.title, en: 'Consonants · The Philosophy of Hangeul' };

  // 한국어 원문을 저장해 둠
  const slots = [];
  EN.forEach(([sel, en]) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      const val = Array.isArray(en) ? en[i] : en;
      if (val != null) slots.push({ el, ko: el.innerHTML, en: val });
    });
  });

  /* 말을 바꿀 때의 모션: 글이 조용히 옅어졌다가(OUT), 바뀐 글이 천천히 차오름(IN). 흐림 없이 투명도만.
     한쪽 끝 값만 주어 지금 보이는 상태(투명도 등)에서 시작·복귀하므로, 숨어 있던 글이 번쩍이지 않음.
     처음 불러올 때와 '동작 줄이기' 설정에서는 바로 바꿈 */
  const OUT = 200, IN = 450;
  const HIDE = { opacity: 0 };
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let anims = [], timer = 0;

  let lang = 'ko';
  function apply(next, announce) {
    lang = next === 'en' ? 'en' : 'ko';
    root.lang = lang;
    root.dataset.lang = lang;
    document.title = TITLE[lang];
    menu.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    try { localStorage.setItem('lang', lang); } catch (_) {}
    if (announce && live) live.textContent = lang === 'en' ? 'Language: English' : '언어: 한국어';

    const swap = () => {
      slots.forEach((s) => { s.el.innerHTML = s[lang]; });
      document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
    };
    clearTimeout(timer);
    if (!announce || reduceMotion.matches || !Element.prototype.animate) {
      anims.forEach((a) => a.cancel()); anims = [];
      swap();
      return;
    }
    const prev = anims;
    anims = slots.map((s) => s.el.animate([HIDE], { duration: OUT, easing: 'ease-out', fill: 'forwards' }));
    prev.forEach((a) => a.cancel());
    timer = setTimeout(() => {
      swap();
      const outs = anims;
      anims = slots.map((s) => s.el.animate([{ ...HIDE, offset: 0 }], { duration: IN, easing: 'ease-in-out' }));
      outs.forEach((a) => a.cancel());
    }, OUT);
  }

  /* ---------- Language 버튼과 작은 창 (Share 창과 같은 동작) ---------- */
  const btn = document.getElementById('lang');
  const menu = document.getElementById('lang-menu');
  if (!btn || !menu) return;
  const items = () => [...menu.querySelectorAll('[role="menuitemradio"]')];
  const setOpen = (on, focusFirst = false) => {
    menu.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    if (on && focusFirst) (items().find((b) => b.dataset.lang === lang) || items()[0]).focus();
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(menu.hidden, e.detail === 0); // 키보드로 열면 지금 말에 초점
  });
  menu.addEventListener('click', (e) => {
    const item = e.target.closest('[data-lang]');
    if (!item) return;
    if (item.dataset.lang !== lang) apply(item.dataset.lang, true);
    setOpen(false);
    btn.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus({ preventScroll: true }); }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) setOpen(false);
  });
  menu.addEventListener('keydown', (e) => {
    const list = items();
    const i = list.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
  });

  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (_) {}
  apply(saved === 'en' ? 'en' : 'ko', false);
})();

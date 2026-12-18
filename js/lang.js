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
    ['.rule[data-rule="찾기"] .rule-name', 'Find the strokes hidden in the dark'],
    ['.side-info[data-scene="earth"] .el-name', '<span class="el-hanja">土</span>Earth'],
    ['.side-info[data-scene="earth"] .el-sense', 'Gathering · Embracing'],
    ['.side-info[data-scene="earth"] .el-sound', 'Lip sound ㅁ → ㅂ → ㅍ'],
    ['.side-info[data-scene="fire"] .el-name', '<span class="el-hanja">火</span>Fire'],
    ['.side-info[data-scene="fire"] .el-sense', 'Spreading · Blazing'],
    ['.side-info[data-scene="fire"] .el-sound', 'Tongue sound ㄴ → ㄷ → ㅌ · variant ㄹ'],
    // 차례: 나무(4) → 연못(2) → 쇠(3) → 흙(2) → 불(3) (index.html 의 차례)
    ['.rule-desc', [
      'Add a stroke to ㄱ, modeled on the tongue root blocking the throat, and it becomes ㅋ — a stronger sound.',
      'Write the same letter side by side to mark a tense sound.',
      'A letter made by changing the shape of a basic letter instead of adding a stroke. There are three: ㆁ, ㄹ and ㅿ.',
      'ㆁ (old ieung) is made by closing the throat with the root of the tongue and sending the sound through the nose — a molar sound, like ㄱ. That is why it belongs with ㄱ. But because it sounds like ㅇ, it borrows the shape of ㅇ, modeled on the throat.',
      'Add strokes to ㅇ, modeled on the throat, and it becomes ㆆ, then ㅎ — a stronger sound.',
      'Write the same letter side by side to mark a tense sound.',
      'Add strokes to ㅅ, modeled on the teeth, and it becomes ㅈ, then ㅊ — a stronger sound.',
      'Write the same letter side by side to mark a tense sound.',
      'A letter made by changing the shape instead of adding a stroke. ㅿ (ban-siot) is a softer sound than ㅅ.',
      'Add strokes to ㅁ, modeled on the mouth, and it becomes ㅂ, then ㅍ — a stronger sound.',
      'Write the same letter side by side to mark a tense sound.',
      'Add strokes to ㄴ, modeled on the tongue touching the upper gum, and it becomes ㄷ, then ㅌ — a stronger sound.',
      'Write the same letter side by side to mark a tense sound.',
      'A letter made by changing the shape instead of adding a stroke. ㄹ is a half-tongue sound made by rolling the tip of the tongue, and it belongs with ㄴ among the tongue sounds.',
      'Each hidden piece of firewood becomes a stroke. Move the fire to light up the dark, find the wood and touch the fire to it.', // 불: 숨겨진 획 찾기
    ]],
    ['.rule-note', [
      'After the 16th century ㆁ merged into ㅇ; today it lives on only as the sound of ㅇ at the end of a syllable.',
      'ㆆ (yeorin hieut) was one of the 17 initial consonants of Hunminjeongeum, but it disappeared after the 15th century and is no longer used.',
      'In Hunminjeongeum, ㆅ was the initial sound of 洪 (hong), but it disappeared after the 15th century and is no longer used.',
      'ㅿ (ban-siot) fell out of use after the 16th century.',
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
    ['.about-title', 'The Philosophy and Principles of Hangeul'],
    ['.about-body > p:not(.about-copy)', 'Hangeul\'s consonants are shaped after the organs that make each sound; its vowels, after the sky, the earth and humankind. This project is an interactive website where you draw and turn the letters yourself to feel how they were made, as explained in the <i>Hunminjeongeum Haerye</i>, the 1446 book that introduced Hangeul.'],
    ['.about-list li', [
      '<b>Yin-Yang and the Five Elements</b> A long-held East Asian idea that everything in the world arises from two paired forces, yin (陰) and yang (陽), and from five forces — wood (木), fire (火), earth (土), metal (金) and water (水) — that circulate and combine.',
      '<b>Its link to Hangeul</b> The <i>Hunminjeongeum Haerye</i> says that “the way of heaven and earth is nothing but yin-yang and the five elements.” Its creators saw the same principle in human speech and shaped the letters to follow it.',
      '<b>Consonants · Five Elements</b> The places where sounds are made were divided into five and paired with the elements. The throat (ㅇ) is deep and moist: water. The molars (ㄱ) are uneven and long: wood. The tongue (ㄴ) moves nimbly: fire. The teeth (ㅅ) are hard: metal. The lips (ㅁ) are square and close together: earth.',
      '<b>Consonants · Adding strokes</b> Starting from the five basic letters, a stroke is added each time the sound becomes stronger: ㄱ→ㅋ, ㄴ→ㄷ→ㅌ, ㅁ→ㅂ→ㅍ, ㅅ→ㅈ→ㅊ, ㅇ→ㆆ→ㅎ. Sounds made in the same place share one family of shapes.',
      '<b>Consonants · Variant forms</b> ㆁ (old ieung), ㄹ and ㅿ (ban-siot) were not made by adding strokes to show a stronger sound; instead, the shape of a basic letter was changed.',
      '<b>Consonants · Doubling</b> Letters written side by side record new sounds. Doubling the same letter gives tense sounds — ㄲ ㄸ ㅃ ㅆ ㅉ; putting different letters together gives clusters such as ㅄ and ㅺ.',
      '<b>Vowels · Yin-Yang</b> The vowels are modeled on the sky (·), the earth (ㅡ) and humankind (ㅣ). The sky is yang, the earth is yin, and humankind joins the two. ㅗ and ㅏ, with the dot above or outside, are yang; ㅜ and ㅓ, with the dot below or inside, are yin.',
      '<b>Vowels · One dot, two dots</b> Adding one dot to ㅡ or ㅣ gives ㅗ ㅏ ㅜ ㅓ; adding two gives ㅛ ㅑ ㅠ ㅕ. These were then combined to make vowels such as ㅘ and ㅝ.',
    ]],

    // About 창 맨 아래 크레딧 · 저작권
    ['.about-credits dt', ['Fonts', 'Library', 'Reference']],
    ['.about-credits dd', [
      '<a href="https://github.com/orioncactus/pretendard" target="_blank" rel="noopener">Pretendard</a> · <a href="https://fonts.google.com/noto/specimen/Noto+Sans+KR" target="_blank" rel="noopener">Noto Sans KR</a>',
      '<a href="https://developers.kakao.com/docs/latest/ko/javascript/getting-started" target="_blank" rel="noopener">Kakao JavaScript SDK</a> (KakaoTalk sharing)',
      '<i>Hunminjeongeum Haerye</i> (1446)',
    ]],
    ['.about-copy', '© 2026 Kim Junhee (gon06123). All rights reserved.'],

    // 처음 화면 소개 (천·지·인 이름은 js/penta.js 가 먼저 만들어 둠)
    ['.intro-title', 'Feel the philosophy and principles of Hangeul'], // 캔버스가 이 글을 읽어 점 아래에 씀
    ['.intro-hint', 'Draw a stroke on the screen'], // 가운데 안내 동작 위에 작게
  ];
  const TITLE = { ko: document.title, en: 'Hangeul.Grows.by.Strokes' };

  // 화면 읽기 프로그램용 속성 [선택자, 속성, 영어] (원판·음양 버튼·옆 장면 버튼 이름은 각 js 가 직접 바꿈)
  const ATTR = [
    ['#tree', 'aria-label', 'A tree made of letters grows from the ㄱ at the bottom. Draw a horizontal stroke anywhere on the screen to add a stroke and make ㅋ; draw the shape of ㄱ (across, then bending down) to write ㄱ twice side by side and make ㄲ. Once the tree is fully grown, tap to make ㆁ fruit form at every branch tip; tap again and the fruit and leaves fall.'],
    ['#pond', 'aria-label', 'A still water surface. Press and hold: the ㅇ under your finger swells, then gains strokes to become ㆆ and ㅎ; let go and the letter drops in, sending out ripples. The more strokes, the stronger the waves and the farther the ripples reach. Drop another ㅎ beside an ㅎ and the two join into ㆅ. When ripples reach a water-lily bud it blooms; when they reach a floating letter, it rings too and spreads ripples of its own. Bloom every bud and the whole pond is connected. You can also hold Space or Enter.'],
    ['#metal', 'aria-label', 'Two heavy metal ㅅ on the floor. Stack the metal letters: when the top of the tower reaches the top of the screen, the joints are hammered together from the bottom up with a clang and the tower becomes one block of metal, after which grabbing it moves the whole tower. As the tower grows, a thin line at the top of the screen darkens. Grab and lift a letter and it hangs from where you hold it and swings; let go and it falls, landing with a thud and sparks. Drag it along the floor and its legs scrape, trailing sparks. Lift it high and slam it down hard to raise a stroke, making ㅈ and ㅊ (simply letting it drop does not); smash two of the same letter together hard and they fuse into ㅆ and ㅉ; scrape ㅅ along the floor long enough to heat it and it softens into ㅿ. Each time a letter changes, a new ㅅ falls, and letters already placed never disappear. Choose a letter with the up and down arrows, press Space to lift and throw it and press again in midair to slam it down, and push it with the left and right arrows.'],
    ['#earth', 'aria-label', 'Ground thickly covered with ㅁ letters, like soil. Tap a cell to add a stroke, making it heavier: ㅁ, ㅂ, ㅍ, ㅃ; hold to keep pouring. Press and drag to carve a furrow: the soil letters are pushed aside into banks, the heavier ㅂ, ㅍ and ㅃ beneath come up in turn, and digging all the way reveals bare ground. Move between cells with the arrow keys and add a stroke with Space or Enter. Press R for fresh ground.'],
    ['#fire', 'aria-label', 'A large ㄴ: an upright stick standing on a horizontal board. Rub quickly left and right to work the stick, and the corner of the ㄴ heats up and smokes; keep rubbing and it catches fire, the flames blooming and growing. Once lit, the big ㄴ is drawn into the fire and burns away. Rubbing left and right after it is lit makes the flames bigger and denser. Firewood is hidden in the darkness beyond the light, so move the fire, which follows the mouse, to light up the dark and find it. Each time you touch the fire to a straight log (a horizontal stroke), a stroke is added: the letter in the flames becomes ㄷ, then ㅌ, and the fire grows stronger. While it is ㄷ, shake quickly left and right and two ㄷ stand side by side as ㄸ. Put in the winding bent branch and the strokes stay the same, but the flames twist for a while into ㄹ; once it burns out, the fire returns to the first ㄴ flame and the firewood reappears one piece at a time. Keyboard: alternate the left and right arrow keys to rub, Space to build up the flames, the up arrow to add a straight log, the down arrow to add the bent branch, R to start over.'],
    ['.side-info[data-scene="tree"] .tree-element', 'aria-label', 'Element of ㄱ'],
    ['.side-info[data-scene="pond"] .tree-element', 'aria-label', 'Element of ㅇ'],
    ['.side-info[data-scene="metal"] .tree-element', 'aria-label', 'Element of ㅅ'],
    ['.side-info[data-scene="earth"] .tree-element', 'aria-label', 'Element of ㅁ'],
    ['.side-info[data-scene="fire"] .tree-element', 'aria-label', 'Element of ㄴ'],
    ['#rules', 'aria-label', 'Principles for making consonants'],
    ['#pond-rules', 'aria-label', 'Two principles for making letters from ㅇ'],
    ['#metal-rules', 'aria-label', 'Principles for making letters from ㅅ'],
    ['#earth-rules', 'aria-label', 'Principles for making letters from ㅁ'],
    ['#fire-rules', 'aria-label', 'Principles for making letters from ㄴ'],
    ['#penta', 'aria-label', 'The five basic consonants'],
    ['.main-links', 'aria-label', 'Project'],
    ['.about svg[role="img"]', 'aria-label', 'Yin-yang, the five elements and Hangeul: on the outer circle the five basic consonants — ㄱ 木 molars, ㄴ 火 tongue, ㅁ 土 lips, ㅅ 金 teeth, ㅇ 水 throat — sit in the generating order; beyond them branch the letters with added strokes, ㅋ, ㄷ ㅌ, ㅂ ㅍ, ㅈ ㅊ, ㆆ ㅎ, and the variant forms ㆁ ㄹ ㅿ; in the center stand the vowel bases · ㅡ ㅣ, with the yang vowels ㅗ ㅏ (dot above or outside) and the yin vowels ㅜ ㅓ (dot below or inside).'],
    ['#intro', 'aria-label', 'Introduction'],
    ['.intro-canvas', 'aria-label', 'In the middle of a blank screen, a fingertip faintly draws ㅡ, ㅣ and · in turn with the prompt "Draw a stroke on the screen", and below it is the phrase "Feel the philosophy and principles of Hangeul". Draw a stroke: a short tap becomes · (sky), a horizontal stroke ㅡ (earth), a vertical stroke ㅣ (human). It settles in the center and the other two are drawn after it, so the vowel bases · ㅡ ㅣ stand together. Then five strokes reach out from around them and, starting from ㄱ, the basic letters ㄱ ㄴ ㅁ ㅅ ㅇ appear on the circle in the places of wood, fire, earth, metal and water. Next come ㅋ, ㄷ ㅌ, ㅂ ㅍ, ㅈ ㅊ, ㆆ ㅎ with added strokes and the variant forms ㆁ ㄹ ㅿ, making seventeen letters, and a thick stroke travels once around the circle in the generating order, gathering the letters back into the basic ones. The circle grows and settles into the wheel, and · and ㅣ become the yin-yang button at the top right. Press Enter or Space to begin with a dot in the center.'],
    ['#to-penta', 'aria-label', 'Back to the wheel'],
    ['.tree-tools', 'aria-label', 'Screen tools'],
    ['#save-svg', 'aria-label', 'Take a snapshot of the screen (preview, save and share)'],
    ['#save-svg', 'title', 'Screenshot'],
    ['.scene-tools', 'aria-label', 'Neighboring scenes'],
    ['#saved', 'aria-label', 'Saved picture'],
  ];

  // 한국어 원문을 저장해 둠
  const slots = [];
  EN.forEach(([sel, en]) => {
    document.querySelectorAll(sel).forEach((el, i) => {
      const val = Array.isArray(en) ? en[i] : en;
      if (val != null) slots.push({ el, ko: el.innerHTML, en: val });
    });
  });
  const attrSlots = [];
  ATTR.forEach(([sel, name, en]) => {
    document.querySelectorAll(sel).forEach((el) => {
      const ko = el.getAttribute(name);
      if (ko != null) attrSlots.push({ el, name, ko, en });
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
    attrSlots.forEach((s) => s.el.setAttribute(s.name, s[lang])); // 보이지 않으니 모션 없이 바로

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

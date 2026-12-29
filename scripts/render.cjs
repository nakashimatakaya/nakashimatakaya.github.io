// Render only the generated files in this checkout, in an isolated headless process.
// Run after scripts/build.py. Pass --share to rebuild both social preview images.
const playwright = require('playwright-core');
const engine = process.env.PREVIEW_ENGINE || 'chromium';
const { mkdir, readFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const share = process.argv.includes('--share');
const out = path.resolve(process.env.PREVIEW_DIR || path.join(root, '..', 'portfolio-preview'));
const widths = [320, 360, 375, 383, 384, 390, 412, 430, 540, 599, 600, 640, 768, 820, 839, 840, 912, 959, 960, 1024, 1119, 1120, 1200, 1280, 1366, 1440, 1600, 1920];
const photoStyle = `
  body { height: 630px; overflow: hidden; border-bottom: 14px solid var(--wine) }
  .site-header { position: absolute; top: 49px; left: 66px }
  .header-inner { min-height: 0; width: auto; border: 0 }
  #site-nav, .language, .menu-toggle, .hero-links, .hero-lead,
  .news, .section, .site-footer, .contact-section, .scroll-progress { display: none !important }
  .brand img { width: 55px; height: 55px }
  .hero-inner { width: 1068px; margin: 0 auto; padding: 48px 0; height: 616px; grid-template-columns: 590px 430px; gap: 48px }
  .hero-copy { align-self: center; padding-top: 76px }
  .hero .eyebrow { font-size: 27px; margin-bottom: 17px }
  .hero .motto:lang(ja) { font-size: 84px }
  .hero-name { font-size: 43px; margin-top: 35px }
  .degrees { font-size: 29px }
  .specialty { font-size: 83px }
  .byline { font-size: 29px; margin-top: 25px }
  .hero-copy::after { content: "Nagasaki University Hospital"; display: block; color: var(--muted); font-size: 24px; margin-top: 5px }
  html:lang(ja) .hero-copy::after { content: "長崎大学病院　麻酔科医・生物統計家"; margin-top: 10px; font-size: 23px; letter-spacing: .04em }
`;

async function render(page, lang) {
  const source = path.join(root, lang === 'en' ? 'en/index.html' : 'index.html');
  const url = pathToFileURL(source).href;
  await page.goto(url);
  const title = page.locator('h1');
  assert.equal(await title.count(), 1);
  const heading = (await title.textContent()).trim().replace(/\s+/g, ' ');
  assert.doesNotMatch(heading, /Takaya|Nakashima/i);
  if (lang === 'ja') {
    assert.match(heading, /^中島 誉也 /);
    assert.doesNotMatch(await page.locator('.hero').textContent(), /Takaya|Nakashima/i);
  } else {
    assert.equal(heading, 'Anesthesiology & Biostatistics');
    assert.match(await page.locator('.byline').textContent(), /^Takaya Nakashima, /);
  }
  const copy = JSON.parse(await readFile(path.join(root, 'data/copy.json'), 'utf8'))[lang];
  const roles = await page.locator('.hero-lead > div').evaluateAll(rows => rows.map(row => ({
    role: row.querySelector('dt').firstChild.textContent.trim(),
    place: row.querySelector('dt span').textContent,
    description: row.querySelector('dd').textContent
  })));
  assert.deepEqual(roles, copy.heroRoles);
  assert.equal(roles.length, 2);
  assert.equal(await page.locator('.motto').textContent(), lang === 'ja' ? '臨床と統計の橋渡しを。' : 'Clinical care. Statistical thinking.');
  if (share) await page.addStyleTag({ content: photoStyle });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
  if (lang === 'ja') {
    assert.ok(await page.evaluate(() => Array.from(document.fonts).some(face => face.family.includes('Zen Old Mincho') && face.status === 'loaded')), 'Japanese heading font not loaded');
  }
  if (share) {
    assert.ok(await page.evaluate(() => {
      const photo = document.querySelector('.hero-photo img');
      const header = document.querySelector('.hero-heading');
      return Array.from(document.fonts).filter(face => face.family.includes('Newsreader') && face.status === 'loaded').length === 2 &&
        photo.naturalWidth === 1968 && photo.getBoundingClientRect().bottom < innerHeight &&
        header.scrollWidth <= header.clientWidth + 1 &&
        header.getBoundingClientRect().top > document.querySelector('.brand').getBoundingClientRect().bottom &&
        header.getBoundingClientRect().bottom < innerHeight - 85 &&
        header.getBoundingClientRect().right < photo.getBoundingClientRect().left &&
        header.parentElement.getBoundingClientRect().bottom < innerHeight - 30;
    }), 'Check the portrait, typeface and text placement before exporting');
    await page.screenshot({ path: path.join(root, 'share-' + lang + '.jpg'), quality: 95 });
    return;
  }
  const data = JSON.parse(await readFile(path.join(root, 'data/content.json'), 'utf8'))[lang];
  const totals = data.pubYears.flatMap(y => y.items);
  const sizes = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map(e => e.id);
    return {
      missing: [...document.querySelectorAll('a[href^="#"]')].filter(a => !ids.includes(a.hash.slice(1))).map(a => a.hash),
      duplicates: ids.filter((id, i) => ids.indexOf(id) !== i),
      photo: document.querySelector('.hero-photo img').naturalWidth,
      overlays: document.querySelectorAll('.hero-photo svg').length,
      counts: ['.paper', '.paper[data-reviewed]', '.talk-entry', '.teaching-list .record'].map(s => document.querySelectorAll(s).length)
    };
  });
  assert.deepEqual(sizes, {
    missing: [], duplicates: [], photo: 1968, overlays: 0,
    counts: [totals.length, totals.filter(p => p.peerReviewed).length, data.talks.length, data.teaching.length]
  });
  const research = JSON.parse(await readFile(path.join(root, 'data/research.json'), 'utf8'));
  const studies = await page.locator('.selected-study').evaluateAll(rows => rows.map(row => ({
    title: row.querySelector('h3').textContent,
    journal: row.querySelector('cite').textContent,
    credit: row.querySelector('small').textContent,
    result: row.querySelector('.study-result').textContent,
    values: [...row.querySelectorAll('.study-result b')].map(e => e.textContent),
    body: row.querySelector('.study-summary p').textContent,
    methods: row.querySelector('.study-methods').textContent,
    hrefs: [...row.querySelectorAll('.study-links a')].map(a => a.href),
    figures: row.querySelectorAll('figure,.plot,img,picture,canvas,svg:not(.icon)').length,
    open: row.querySelector('details').open
  })));
  assert.deepEqual(studies, research[lang].items.map(item => ({
    title: item.title, journal: item.journal, credit: item.year + ' · ' + item.role,
    result: item.result.replaceAll('**', ''),
    values: [...item.result.matchAll(/\*\*([^*]+)\*\*/g)].map(m => m[1]),
    body: item.body, methods: item.methods,
    hrefs: [item.href, item.code].filter(Boolean), figures: 0, open: false
  })));
  const issues = [];
  const screens = widths.map(width => [width, width < 600 ? 844 : 920]);
  screens.push([320,568], [375,667], [390,730], [820,410], [1280,720], [1366,768], [1440,900]);
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    const failures = await page.evaluate(async () => {
      await document.fonts.ready;
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const bad = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('page overflow');
      if (rect('.hero-links').bottom + 24 > rect('.news').top) bad.push('news overlap');
      if (Math.abs(rect('.hero-links .button').height - rect('.quiet-link').height) > 1 ||
          rect('.hero-links .button').top !== rect('.quiet-link').top) bad.push('action wrapping');
      if (rect('.brand').right > rect('.language').left) bad.push('masthead overlap');
      const language = document.querySelector('.language a');
      if (language.getBoundingClientRect().height > 45) bad.push('language wrap');
      if (rect('header').height > 90) bad.push('tall header');
      if (document.querySelector('.hero-photo img').width > 500) bad.push('portrait width');
      const heading = rect('.hero-heading');
      const motto = rect('.motto');
      const title = rect('h1');
      if (motto.bottom > title.top + 1) bad.push('motto overlaps title');
      if (motto.left < heading.left - 6 || motto.right > heading.right + 1) bad.push('motto outside heading');
      const photo = rect('.hero-photo img');
      if (photo.height < 160 || photo.width < 190 || photo.height > photo.width * 1.46) bad.push('portrait proportions');
      if (innerWidth < 600 && (heading.bottom > photo.top || photo.bottom + 10 > rect('.hero-lead').top)) bad.push('mobile ordering');
      if (innerWidth >= 1200 && Math.abs(photo.bottom - rect('.hero-links').bottom) > 2) bad.push('desktop portrait alignment');
      if ((innerWidth === 390 && innerHeight >= 844 || innerWidth >= 1280 && innerHeight >= 720) &&
          rect('.hero-links').bottom > innerHeight) bad.push('actions outside viewport');
      const lines = [...document.querySelectorAll('.specialty span, .hero-name span, .byline')];
      if (lines.some(line => line.offsetHeight > parseFloat(getComputedStyle(line).lineHeight) + 1)) bad.push('wrapped heading');
      if (document.querySelector('.hero-name') && rect('.degrees').top > rect('.hero-name span').bottom) bad.push('wrapped degree');
      if (document.querySelector('.byline') && rect('.byline').top < rect('h1').bottom) bad.push('byline overlap');
      if (heading.bottom > rect('.hero-lead').top) bad.push('intro overlap');
      const intro = rect('.hero-lead');
      const image = rect('.hero-photo');
      if (intro.bottom > rect('.hero-links').top + 1) bad.push('roles overlap actions');
      if (intro.right > image.left + 1 && intro.top < image.bottom && intro.bottom > image.top) bad.push('roles overlap portrait');
      for (const row of document.querySelectorAll('.hero-lead > div')) {
        if (row.querySelector('dt').getBoundingClientRect().bottom > row.querySelector('dd').getBoundingClientRect().top + 1) bad.push('role overlaps description');
      }
      if (motto.bottom > photo.bottom) bad.push('motto outside portrait spread');
      if (innerWidth >= 960 && innerHeight >= 704 && rect('.publication-tools').height + rect('header').height + 20 > innerHeight) bad.push('filters clipped');
      if (heading.right > image.left + 1 && heading.bottom > image.top && heading.top < image.bottom) bad.push('headline overlap');
      if (innerWidth >= 960 && Math.abs(rect('.publication-tools').top - rect('.publication-body').top) > 1) bad.push('index columns');
      for (const e of document.querySelectorAll('h1,h2,h3,h4,h5,.profile-grid,.profile-copy,.profile-facts,.timeline,.selected-study,.study-result,.study-citation,.study-links,.study-actions,.paper,.paper-source,.authors,.section-head,.hero-heading,.motto,.hero-lead dt,.hero-lead dd,.specialty span,.byline,.hero-index a,.type-picker,#site-nav,.search-box,.brand,.hero-links,.email,.site-footer')) {
        if (e.clientWidth && e.scrollWidth > e.clientWidth + 2) bad.push('overflow ' + (e.id || e.className || e.tagName));
      }
      for (const e of document.querySelectorAll('.language a, .menu-toggle, .hero-links a, .type-picker, .search-box, #site-nav a, .study-details summary, .study-links a, .inline-links a, .publication-tools nav a')) {
        const r = e.getBoundingClientRect();
        if (r.width && (r.height < 43.9 || r.width < 43.9)) bad.push('small target ' + e.textContent);
      }
      for (const study of document.querySelectorAll('.selected-study')) {
        const bounds = selector => study.querySelector(selector).getBoundingClientRect();
        const result = bounds('.study-result');
        if (!result.height || result.bottom > bounds('.study-actions').top + 1) bad.push('missing or obscured result');
        if (innerWidth >= 960 && bounds('.study-title').right > result.left) bad.push('study columns');
        if (innerWidth < 600 && bounds('.study-citation').bottom > result.top) bad.push('mobile study order');
        const targets = [...study.querySelectorAll('summary,.study-links a')].map(el => el.getBoundingClientRect());
        if (targets.some((a, i) => targets.slice(i + 1).some(b =>
          Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
          Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1))) bad.push('study controls overlap');
      }
      return bad;
    });
    if (failures.length) issues.push({ width, height, failures });
    if ([320,390,600,768,840,1120,1440].includes(width) && height >= 844) {
      await page.screenshot({ path: path.join(out, lang + '-' + width + '.jpg'), quality: 94 });
    }
  }
  const filters = {
    'peer-reviewed': p => p.peerReviewed, papers: p => p.type === 'journal_article',
    letters: p => ['letter','correspondence'].includes(p.type),
    corrections: p => p.type === 'correction', abstracts: p => p.type === 'conference_abstract',
    preprints: p => p.type === 'preprint'
  };
  for (const [key, match] of Object.entries(filters)) {
    const expected = totals.filter(match).map(p => p.href).sort();
    if (!expected.length) continue;
    await page.goto(url + '#' + key);
    await page.waitForFunction(key => document.querySelector('.type-picker select').value === key,
      key, { timeout: 3000 });
    const visible = await page.evaluate(() =>
      [...document.querySelectorAll('.paper:not([hidden]) h5 a')].map(a => a.getAttribute('href')).sort());
    assert.deepEqual(visible, expected, lang + ' #' + key);
  }
  // Switching language while filtering should land on the filters, not below them.
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(url + '#letters');
    await page.waitForFunction(() => document.querySelector('.language a').hash === '#letters');
    // The published server resolves directory links to index.html. A file URL does not.
    const destination = new URL(await page.locator('.language a').getAttribute('href'), page.url());
    const alternate = path.join(root, lang === 'ja' ? 'en/index.html' : 'index.html');
    destination.pathname += 'index.html';
    assert.equal(destination.href, pathToFileURL(alternate).href + '#letters');
    await page.goto(destination.href);
    await page.waitForFunction(from => document.documentElement.lang !== from &&
      document.querySelector('.type-picker select').value === 'letters', lang, { timeout: 3500 });
    const gap = await page.evaluate(async () => {
      await document.fonts.ready;
      // Sample after the fragment navigation and its next layout pass.
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))));
      return document.querySelector('.publication-index').getBoundingClientRect().top -
        document.querySelector('header').getBoundingClientRect().bottom;
    });
    assert.ok(gap >= -1 && gap < 56, lang + ' ' + width + 'px filter position ' + gap);
  }
  console.log(lang, widths.length + ' widths, ' + screens.length + ' viewports', sizes, issues);
  if (issues.length) process.exitCode = 1;
}

(async () => {
  if (!share) await mkdir(out, { recursive: true });
  assert.ok(['chromium', 'webkit', 'firefox'].includes(engine), 'Unknown PREVIEW_ENGINE');
  const browser = await playwright[engine].launch(engine === 'chromium' ? { channel: 'chrome', headless: true } : { headless: true });
  try {
    for (const lang of ['ja','en']) {
      const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', locale: lang });
      page.on('pageerror', error => { console.error(error.message); process.exitCode = 1 });
      try { await render(page, lang) } finally { await page.close() }
    }
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 });

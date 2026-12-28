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
  body { height: 630px; overflow: hidden; background: var(--pine) }
  .site-header { position: absolute; top: 78px; left: 62px }
  .header-inner { min-height: 0; width: auto; border: 0 }
  #site-nav, .language, .menu-toggle, .hero-links, .hero-lead,
  .news, .section, .site-footer, .contact-section, .scroll-progress { display: none !important }
  .brand img { width: 50px; height: 50px }
  .hero-inner { width: 1076px; margin: 0 auto; padding: 0; height: 630px; grid-template-columns: 620px 456px }
  .hero-copy { padding: 75px 20px 0 0 }
  .hero .eyebrow { font-size: 17px; margin-bottom: 24px }
  .hero-name { font-size: 94px }
  .degrees { font-size: 24px }
  .specialty { font-size: 79px }
  .byline { font-size: 27px; margin-top: 25px }
  .hero-copy::after { content: "Nagasaki University Hospital"; display: block; color: var(--mist); font-size: 23px; margin-top: 6px }
  html:lang(ja) .hero-copy::after { content: "長崎大学病院"; margin-top: 18px; font-size: 26px; letter-spacing: .07em }
  .motto { font-size: 20px }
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
  if (share) await page.addStyleTag({ content: photoStyle });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(image => image.decode()));
  });
  if (share) {
    assert.ok(await page.evaluate(() => {
      const photo = document.querySelector('.hero-photo img');
      const header = document.querySelector('.hero-heading');
      return Array.from(document.fonts).filter(face => face.family.includes('Newsreader') && face.status === 'loaded').length === 2 &&
        photo.naturalWidth === 1968 && photo.getBoundingClientRect().bottom < innerHeight &&
        header.scrollWidth <= header.clientWidth + 1 &&
        header.getBoundingClientRect().top > document.querySelector('.brand').getBoundingClientRect().bottom &&
        header.getBoundingClientRect().bottom < innerHeight - 85;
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
  const issues = [];
  const screens = widths.map(width => [width, width < 600 ? 844 : 920]);
  screens.push([320,568], [375,667], [390,730], [820,410]);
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
      if (rect('.motto').left < rect('.hero-photo img').right + 3) bad.push('caption overlap');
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
      if (rect('.motto').bottom > rect('.hero-photo img').bottom + 2) bad.push('caption overflow');
      if (innerWidth >= 960 && innerHeight >= 704 && rect('.publication-tools').height + rect('header').height + 20 > innerHeight) bad.push('filters clipped');
      if (heading.right > image.left + 1 && heading.bottom > image.top && heading.top < image.bottom) bad.push('headline overlap');
      if (innerWidth >= 960 && Math.abs(rect('.publication-tools').top - rect('.publication-body').top) > 1) bad.push('index columns');
      for (const e of document.querySelectorAll('h1,h2,h3,h4,h5,.hero-heading,.hero-lead dt,.hero-lead dd,.specialty span,.byline,.hero-index a,.type-picker,#site-nav,.search-box,.brand,.hero-links,.email,.site-footer')) {
        if (e.clientWidth && e.scrollWidth > e.clientWidth + 2) bad.push('overflow ' + (e.id || e.className || e.tagName));
      }
      for (const e of document.querySelectorAll('.language a, .menu-toggle, .hero-links a, .type-picker, .search-box, #site-nav a')) {
        const r = e.getBoundingClientRect();
        if (r.width && (r.height < 43.9 || r.width < 43.9)) bad.push('small target ' + e.textContent);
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

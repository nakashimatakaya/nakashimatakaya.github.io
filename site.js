'use strict';
(() => {
  const root = document.documentElement;
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#site-nav');
  const motionButton = document.querySelector('.motion-toggle');
  const header = document.querySelector('.site-header');
  const language = document.querySelector('.language a');
  const catalog = document.getElementById('publications');
  const index = catalog.querySelector('.publication-index');
  const menuLinks = [...navigation.querySelectorAll('a')].map(link => ({
    link,
    target: document.getElementById(link.hash.slice(1))
  }));
  const progress = document.querySelector('.scroll-progress');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const revealElements = [...document.querySelectorAll('[data-reveal]')];
  const isEnglish = root.lang === 'en';
  let observer;
  let paused = false;
  try { paused = localStorage.getItem('portfolio-motion') === 'paused'; } catch (_) {}

  function closeMenu() {
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
  }
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    navigation.classList.toggle('is-open', open);
  });
  navigation.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 70em)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });
  header.addEventListener('focusout', event => {
    if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) closeMenu();
  });
  document.querySelector('.hero-photo img').addEventListener('animationend', event => {
    if (event.animationName === 'portrait-unveil') root.classList.remove('hero-motion');
  });

  function revealAnchor() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let ancestor = target.closest('details');
    let opened = false;
    while (ancestor) {
      if (!ancestor.open) { ancestor.open = true; opened = true; }
      ancestor = ancestor.parentElement.closest('details');
    }
    target.closest('[data-reveal]')?.classList.add('is-in');
    if (opened) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'instant' }));
  }
  window.addEventListener('hashchange', revealAnchor);
  document.querySelector('.talk-index nav')?.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const year = document.getElementById(link.hash.slice(1));
    if (year) year.open = true;
  });
  revealAnchor();

  function configureMotion() {
    const enabled = !paused && !reducedMotion.matches;
    root.dataset.motion = enabled ? 'on' : 'off';
    motionButton.hidden = false;
    motionButton.setAttribute('aria-pressed', String(enabled));
    motionButton.setAttribute('aria-disabled', String(reducedMotion.matches));
    motionButton.title = reducedMotion.matches
      ? (isEnglish ? 'Motion is off in your device settings' : '端末の設定で動きを停止しています')
      : enabled ? (isEnglish ? 'Pause motion' : '動きを止める')
      : (isEnglish ? 'Enable motion' : '動きを再開する');
    motionButton.querySelector('.motion-label').textContent = reducedMotion.matches
      ? (isEnglish ? 'Motion off' : '動きは停止中') : motionButton.title;
    motionButton.querySelector('[aria-hidden]').textContent = enabled ? 'Ⅱ' : '▷';
    progress.hidden = !enabled;
    if (!enabled) root.classList.remove('hero-motion');
    observer?.disconnect();
    if (enabled && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          }
        }
      }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' });
      revealElements.forEach(element => observer.observe(element));
      root.classList.add('motion-ready');
    } else {
      revealElements.forEach(element => element.classList.add('is-in'));
      root.classList.remove('motion-ready');
    }
  }
  motionButton.addEventListener('click', () => {
    if (reducedMotion.matches) return;
    paused = !paused;
    try { localStorage.setItem('portfolio-motion', paused ? 'paused' : 'on'); } catch (_) {}
    configureMotion();
  });
  reducedMotion.addEventListener('change', configureMotion);
  // Focused content is always visible, including keyboard navigation into a section.
  document.addEventListener('focusin', event => event.target.closest('[data-reveal]')?.classList.add('is-in'));
  configureMotion();

  // The last section can be shorter than the viewport.
  let currentLink;
  function markSection(range) {
    const threshold = header.offsetHeight + Math.min(150, window.innerHeight / 5);
    let active = null;
    for (const item of menuLinks) {
      const rect = item.target.getBoundingClientRect();
      const usingFilters = item.target === catalog && index.matches(':focus-within') &&
        index.getBoundingClientRect().bottom > header.offsetHeight && rect.top < window.innerHeight;
      if (usingFilters || (rect.top <= threshold && rect.bottom > threshold)) active = item;
    }
    if (range > 0 && window.scrollY >= range - 2) active = menuLinks.at(-1);
    if (active?.link !== currentLink) {
      currentLink?.removeAttribute('aria-current');
      currentLink = active?.link;
      currentLink?.setAttribute('aria-current', 'location');
    }
    // Keep the reader's place when switching languages. Never copy search text.
    const selected = active?.target;
    const fragment = document.getElementById(location.hash.slice(1));
    const keepFragment = selected && fragment && selected.contains(fragment) &&
      (selected === fragment || (fragment.getBoundingClientRect().top < window.innerHeight &&
        fragment.getBoundingClientRect().bottom > threshold));
    const filter = selected === catalog && index.querySelector('nav a[aria-current]');
    const nextHash = filter ? filter.hash : keepFragment ? location.hash : (currentLink?.hash || '');
    if (language.hash !== nextHash) language.hash = nextHash;
  }
  let framePending = false;
  function updateProgress() {
    const range = root.scrollHeight - window.innerHeight;
    const fraction = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
    markSection(range);
    progress.style.transform = `scaleX(${fraction})`;
    framePending = false;
  }
  function queueProgress() {
    if (!framePending) { framePending = true; requestAnimationFrame(updateProgress); }
  }
  window.addEventListener('scroll', queueProgress, { passive: true });
  window.addEventListener('resize', queueProgress);
  index.addEventListener('focusin', queueProgress);
  document.querySelectorAll('details').forEach(element => element.addEventListener('toggle', queueProgress));
  if ('ResizeObserver' in window) new ResizeObserver(queueProgress).observe(document.body);
  updateProgress();


  // All citations remain available to readers without JavaScript and in print.
  const links = [...index.querySelectorAll('nav a')];
  const search = index.querySelector('input');
  const picker = index.querySelector('select');
  const options = [...picker.options];
  const reset = index.querySelector('.reset-search');
  const status = catalog.querySelector('.query-summary');
  const expand = catalog.querySelector('.more-papers');
  const sections = [...catalog.querySelectorAll('.publications')];
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const entries = [...catalog.querySelectorAll('.paper')].map(item => ({
    item, reviewed: item.hasAttribute('data-reviewed'),
    category: item.closest('.publications').id,
    words: normalize([item.closest('.publication-group').querySelector('h4').textContent,
      ...[...item.querySelectorAll('.paper-meta span, h5, .paper-source, .authors, .publication-note')].map(n => n.textContent),
      item.querySelector('a').href].join(' '))
  }));
  const pageSize = 4;
  const all = 'publications';
  const reviewedOnly = 'peer-reviewed';
  let type = all;
  let expanded = false;
  function renderPapers() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const counts = { [all]: 0, [reviewedOnly]: 0 };
    const reviewedCounts = {};
    let matched = 0;
    for (const {item, category, reviewed, words} of entries) {
      const found = terms.every(term => words.includes(term));
      counts[category] = (counts[category] || 0) + Number(found);
      counts[all] += Number(found);
      if (found && reviewed) {
        counts[reviewedOnly]++;
        reviewedCounts[category] = (reviewedCounts[category] || 0) + 1;
      }
      const selected = found && (type === all || (type === reviewedOnly ? reviewed : type === category));
      if (selected) matched++;
      item.hidden = !selected || (type === all && !expanded && !terms.length && matched > pageSize);
    }
    for (const group of catalog.querySelectorAll('.publication-group')) {
      group.hidden = !group.querySelector('.paper:not([hidden])');
    }
    for (const section of sections) {
      section.hidden = !section.querySelector('.publication-group:not([hidden])');
      section.querySelector('h3 small').textContent = (type === reviewedOnly ? reviewedCounts : counts)[section.id] || 0;
    }
    for (const link of links) {
      const key = link.hash.slice(1);
      link.querySelector('.index-count').textContent = counts[key];
      if (type === key) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const option of options) {
      option.textContent = option.dataset.label + ' (' + counts[option.value] + ')';
    }
    picker.value = type;
    reset.hidden = !search.value;
    status.textContent = '';
    if (!matched) {
      status.textContent = isEnglish ? 'No results. Try a different search or category.' : '該当する業績はありません。検索語か種類を変えてください。';
    } else if (type === reviewedOnly && !terms.length) {
      const originals = reviewedCounts.papers || 0;
      const letters = reviewedCounts.letters || 0;
      status.textContent = isEnglish
        ? originals + (originals === 1 ? ' original article' : ' original articles') + ' and ' +
          letters + (letters === 1 ? ' letter' : ' letters')
        : '査読論文' + matched + '件（原著' + originals + '件、レター' + letters + '件）';
    } else if (type === all && !terms.length && !expanded && matched > pageSize) {
      status.textContent = isEnglish ? 'Showing ' + pageSize + ' of ' + matched
        : '全' + matched + '件のうち' + pageSize + '件を表示';
    } else {
      status.textContent = isEnglish ? matched + (matched === 1 ? ' result' : ' results') : matched + '件を表示';
    }
    expand.hidden = type !== all || terms.length > 0 || matched <= pageSize;
    expand.setAttribute('aria-expanded', String(expanded));
    expand.textContent = expanded ? (isEnglish ? 'Show fewer' : '表示を減らす')
      : (isEnglish ? 'Show all ' + matched : '全' + matched + '件を見る');
    queueProgress();
  }
  index.querySelector('.search-tools').hidden = false;
  for (const link of links) link.parentElement.hidden = false;
  // Filtering from the sticky index should bring the first match back into view.
  function refreshFromIndex() {
    const above = index.getBoundingClientRect().top < header.getBoundingClientRect().bottom;
    expanded = false;
    renderPapers();
    if (above) index.scrollIntoView({ behavior: 'instant' });
  }
  search.addEventListener('input', refreshFromIndex);
  reset.addEventListener('click', () => { search.value = ''; refreshFromIndex(); search.focus({ preventScroll: true }); });
  expand.addEventListener('click', () => {
    const firstNew = entries.find(({item}) => item.hidden)?.item;
    expanded = !expanded;
    renderPapers();
    if (!expanded) { index.scrollIntoView(); search.focus({preventScroll:true}); }
    else if (firstNew && !firstNew.hidden) firstNew.querySelector('a').focus({preventScroll:true});
  });
  function chooseType(key) {
    if (location.hash !== '#' + key) history.pushState(null, '', '#' + key);
    type = key;
    refreshFromIndex();
  }
  picker.addEventListener('change', () => chooseType(picker.value));
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      chooseType(link.hash.slice(1));
    });
  }
  function selectPaperAnchor() {
    const found = links.find(link => link.hash === location.hash);
    if (!found) return;
    const key = found.hash.slice(1);
    if (type !== key) {
      type = key;
      search.value = '';
      expanded = false;
      renderPapers();
    }
    // The main section link includes its heading. A filter link starts at the controls.
    const target = key === all ? catalog : index;
    requestAnimationFrame(() => target.scrollIntoView({behavior:'instant'}));
  }
  window.addEventListener('hashchange', selectPaperAnchor);
  // WebKit may finish its own jump to a results heading after the load event.
  // Restore the filters above it once the initial page and its fonts are laid out.
  window.addEventListener('pageshow', event => {
    if (event.persisted || !links.some(link => link.hash === location.hash)) return;
    const initialHash = location.hash;
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (location.hash === initialHash) selectPaperAnchor();
    }));
  }, {once:true});
  document.querySelectorAll('a[href="#publications"], a[href="#peer-reviewed"]').forEach(link => {
    if (index.contains(link)) return;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      type = link.hash.slice(1);
      search.value = '';
      expanded = false;
      renderPapers();
    });
  });
  renderPapers();
  selectPaperAnchor();

  let closedBeforePrint = [];
  window.addEventListener('beforeprint', () => {
    closedBeforePrint = [...document.querySelectorAll('details:not([open])')];
    closedBeforePrint.forEach(element => { element.open = true; });
  });
  window.addEventListener('afterprint', () => {
    closedBeforePrint.forEach(element => { element.open = false; });
    closedBeforePrint = [];
    queueProgress();
  });
})();

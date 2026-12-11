'use strict';
(() => {
  const root = document.documentElement;
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('#site-nav');
  const motionButton = document.querySelector('.motion-toggle');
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
  window.matchMedia('(min-width: 1181px)').addEventListener('change', event => {
    if (event.matches) closeMenu();
  });
  document.querySelector('.site-header').addEventListener('focusout', event => {
    if (!event.currentTarget.contains(event.relatedTarget)) closeMenu();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) closeMenu();
  });
  root.classList.add('js-enabled');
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

  let framePending = false;
  function updateProgress() {
    const range = root.scrollHeight - window.innerHeight;
    const fraction = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
    progress.style.transform = `scaleX(${fraction})`;
    framePending = false;
  }
  function queueProgress() {
    if (!framePending) { framePending = true; requestAnimationFrame(updateProgress); }
  }
  window.addEventListener('scroll', queueProgress, { passive: true });
  window.addEventListener('resize', queueProgress);
  document.querySelectorAll('details').forEach(element => element.addEventListener('toggle', queueProgress));
  updateProgress();


  // All citations remain available to readers without JavaScript and in print.
  const catalog = document.querySelector('.catalog');
  const index = catalog.querySelector('.publication-index');
  const links = [...index.querySelectorAll('nav a')];
  const search = index.querySelector('input');
  const reset = index.querySelector('.reset-search');
  const status = index.querySelector('.query-summary');
  const expand = catalog.querySelector('.more-papers');
  const sections = [...catalog.querySelectorAll('.publications')];
  const normalize = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const entries = [...catalog.querySelectorAll('.paper')].map(item => ({
    item,
    category: item.closest('.publications').id,
    words: normalize([item.closest('.publication-group').querySelector('h4').textContent,
      ...[...item.querySelectorAll('.paper-meta span, h5, .authors, .publication-note')].map(n => n.textContent),
      item.querySelector('a').href].join(' '))
  }));
  const pageSize = 4;
  let type = 'publications';
  let expanded = false;
  function renderPapers() {
    const terms = normalize(search.value).split(' ').filter(Boolean);
    const counts = { publications: 0 };
    let matched = 0;
    for (const {item, category, words} of entries) {
      const found = terms.every(term => words.includes(term));
      counts[category] = (counts[category] || 0) + Number(found);
      counts.publications += Number(found);
      const selected = found && (type === 'publications' || type === category);
      if (selected) matched++;
      item.hidden = !selected || (!expanded && !terms.length && matched > pageSize);
    }
    for (const group of catalog.querySelectorAll('.publication-group')) {
      group.hidden = !group.querySelector('.paper:not([hidden])');
    }
    for (const section of sections) {
      section.hidden = !section.querySelector('.publication-group:not([hidden])');
      section.querySelector('h3 small').textContent = counts[section.id];
    }
    for (const link of links) {
      const key = link.hash.slice(1);
      link.querySelector('.index-count').textContent = counts[key];
      if (type === key) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    status.hidden = !terms.length;
    reset.hidden = !search.value;
    status.textContent = matched ? (isEnglish ? matched + (matched === 1 ? ' result' : ' results') : matched + '件見つかりました')
      : (isEnglish ? 'No results. Try a different search or category.' : '該当する業績はありません。検索語か種類を変えてください。');
    expand.hidden = terms.length > 0 || matched <= pageSize;
    expand.setAttribute('aria-expanded', String(expanded));
    expand.textContent = expanded ? (isEnglish ? 'Show fewer' : '表示を減らす')
      : (isEnglish ? 'Show all ' + matched : '全' + matched + '件を見る');
    queueProgress();
  }
  index.querySelector('.search-box').hidden = false;
  index.querySelector('.all-types').hidden = false;
  search.addEventListener('input', () => { expanded = false; renderPapers(); });
  reset.addEventListener('click', () => { search.value = ''; expanded = false; renderPapers(); search.focus(); });
  expand.addEventListener('click', () => {
    const firstNew = entries.find(({item, category}) => item.hidden && (type === 'publications' || category === type))?.item;
    expanded = !expanded;
    renderPapers();
    if (!expanded) { index.scrollIntoView(); search.focus({preventScroll:true}); }
    else if (firstNew && !firstNew.hidden) firstNew.querySelector('a').focus({preventScroll:true});
  });
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
      event.preventDefault();
      type = link.hash.slice(1);
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      expanded = false;
      renderPapers();
    });
  }
  function selectPaperAnchor() {
    const found = links.find(link => link.hash === location.hash);
    if (!found) return;
    if (type !== found.hash.slice(1)) {
      type = found.hash.slice(1);
      search.value = '';
      expanded = false;
      renderPapers();
    }
    if (type !== 'publications') requestAnimationFrame(() => index.scrollIntoView({behavior:'instant'}));
  }
  window.addEventListener('hashchange', selectPaperAnchor);
  // A native fragment jump can run after deferred scripts, when fonts finish loading.
  window.addEventListener('load', () => {
    if (type !== 'publications' && location.hash === '#' + type) {
      requestAnimationFrame(() => index.scrollIntoView({behavior: 'instant'}));
    }
  }, {once:true});
  document.querySelectorAll('a[href="#publications"]').forEach(link => {
    if (!index.contains(link)) link.addEventListener('click', () => {
      type = 'publications'; search.value = ''; expanded = false; renderPapers();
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

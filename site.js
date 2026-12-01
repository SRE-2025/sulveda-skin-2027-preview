'use strict';
(() => {
  const root = document.documentElement;
  root.classList.add('js-ready');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('main-nav');
  const closeMenu = () => { toggle?.setAttribute('aria-expanded', 'false'); nav?.classList.remove('open'); };
  toggle?.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('open', expanded);
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { closeMenu(); toggle.focus(); } });
  document.addEventListener('click', event => { if (toggle?.getAttribute('aria-expanded') === 'true' && !event.target.closest('.header')) closeMenu(); });
  window.matchMedia('(min-width: 801px)').addEventListener('change', closeMenu);

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = Boolean(navigator.connection?.saveData);
  try { paused = paused || localStorage.getItem('sulveda-motion-paused') === 'true'; } catch { /* Preference persistence is optional. */ }
  const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')];
  const film = document.querySelector('[data-brand-film]');
  const filmStatus = document.querySelector('[data-film-status]');
  let filmVisible = false;
  let filmHealthy = true;
  const syncFilm = () => {
    if (!film) return;
    const shouldPlay = !paused && !preference.matches && filmVisible && !document.hidden;
    if (!shouldPlay || !filmHealthy) { film.pause(); return; }
    if (!film.getAttribute('src')) film.src = film.dataset.src;
    film.muted = true;
    if (film.paused) {
      const playbackFailed = () => {
        // A pause or background-tab change can interrupt a pending play request.
        if (paused || preference.matches || !filmVisible || document.hidden) return;
        filmHealthy = false;
        film.classList.remove('is-playing');
        if (filmStatus) filmStatus.textContent = 'The product still is displayed. Motion could not play on this device.';
      };
      try { Promise.resolve(film.play()).catch(playbackFailed); }
      catch { playbackFailed(); }
    }
  };
  film?.addEventListener('playing', () => { film.classList.add('is-playing'); if (filmStatus) filmStatus.textContent = ''; });
  film?.addEventListener('error', () => {
    filmHealthy = false;
    film.classList.remove('is-playing');
    if (filmStatus) filmStatus.textContent = 'The product still is displayed. Motion is currently unavailable.';
  });
  if (film) {
    if ('IntersectionObserver' in window) {
      const filmObserver = new IntersectionObserver(entries => { filmVisible = entries[0].isIntersecting; syncFilm(); }, {threshold:.02});
      filmObserver.observe(film);
    } else { filmVisible = true; }
    document.addEventListener('visibilitychange', syncFilm);
  }
  let observer;
  const applyMotion = () => {
    const off = paused || preference.matches;
    root.classList.toggle('motion-paused', off);
    if (off) {
      observer?.disconnect();
      root.classList.remove('motion-ready');
      document.querySelectorAll('.reveal').forEach(item => item.classList.add('visible'));
    }
    motionButtons.forEach(button => {
      button.hidden = false;
      button.disabled = preference.matches;
      button.setAttribute('aria-pressed', String(off));
      button.textContent = preference.matches ? 'Motion off · system setting' : paused ? 'Play motion' : 'Pause motion';
    });
    syncFilm();
  };
  motionButtons.forEach(button => button.addEventListener('click', () => {
    paused = !paused;
    if (!paused) filmHealthy = true;
    try { localStorage.setItem('sulveda-motion-paused', String(paused)); } catch { /* Keep the control usable when storage is unavailable. */ }
    applyMotion();
  }));
  preference.addEventListener('change', applyMotion);
  applyMotion();

  const buttons = [...document.querySelectorAll('[data-concept]')];
  if (buttons.length) {
    const status = document.getElementById('selector-status');
    status.hidden = false;
    status.textContent = 'Loading product details...';
    const heading = document.getElementById('detail-name');
    const detail = document.getElementById('product-detail');
    const permalink = document.getElementById('product-permalink');
    const conceptLink = document.getElementById('full-concept-link');
    const staticFallback = document.querySelector('.product-static-fallback');
    const conceptPages = {gel:'gel.html',cream:'cream.html',patch:'patch.html',salve:'salve.html'};
    const conceptLabels = {gel:'View the clear gel',cream:'View the rich cream',patch:'View the large-area patch',salve:'View the barrier salve'};
    permalink.textContent = 'Share this product view';
    const renderProduct = (product, moveToDetails) => {
      buttons.forEach(other => other.setAttribute('aria-pressed', String(other.dataset.concept === product.id)));
      const fields = {role:'role', name:'name', description:'description', audience:'audience', phage:'phage', next:'status'};
      for (const [field, key] of Object.entries(fields)) document.getElementById('detail-' + field).textContent = product[key];
      const url = new URL(window.location.href);
      url.searchParams.set('product', product.id);
      url.hash = 'collection';
      permalink.href = url.pathname + url.search + url.hash;
      if (conceptLink) {
        conceptLink.href = conceptPages[product.id] || '#collection';
        conceptLink.textContent = conceptLabels[product.id] || 'View this product concept';
      }
      if (moveToDetails) {
        history.replaceState(null, '', url.pathname + url.search + url.hash);
        heading.focus({preventScroll:true});
        const rect = detail.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) detail.scrollIntoView({block:'start',behavior:paused || preference.matches ? 'instant' : 'smooth'});
      }
    };
    const loadProductDirections = async () => {
      let controller;
      let timer;
      try {
        let signal;
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') signal = AbortSignal.timeout(8000);
        else if (typeof AbortController === 'function') { controller = new AbortController(); signal = controller.signal; }
        // Keep a deadline even when abort APIs are absent or a response body stalls.
        const deadline = new Promise((_resolve, reject) => {
          timer = setTimeout(() => { reject(new Error('Product directions timed out')); controller?.abort(); }, 8000);
        });
        const request = Promise.resolve().then(() => fetch('data/project.json', signal ? {signal} : {})).then(response => {
          if (!response.ok) throw new Error('Product directions unavailable');
          return response.json();
        });
        return await Promise.race([request, deadline]);
      } finally { clearTimeout(timer); }
    };
    loadProductDirections().then(project => {
      if (!buttons.every(button => project.products.some(product => product.id === button.dataset.concept))) throw new Error('Incomplete product directions');
      const initial = project.products.find(product => product.id === new URLSearchParams(window.location.search).get('product')) || project.products.find(product => product.id === 'gel');
      renderProduct(initial, false);
      root.classList.add('product-selector-ready');
      status.textContent = '';
      status.hidden = true;
      buttons.forEach(button => { button.disabled = false; });
      buttons.forEach(button => button.addEventListener('click', () => {
        const product = project.products.find(item => item.id === button.dataset.concept);
        if (!product) return;
        renderProduct(product, true);
      }));
    }).catch(() => {
      root.classList.remove('product-selector-ready');
      buttons.forEach(button => { button.disabled = true; });
      status.hidden = false;
      status.textContent = 'The product selector is unavailable. Explore each concept:';
      if (!staticFallback) {
        const links = document.createElement('span'); links.className = 'product-fallback-links';
        for (const [id, href] of Object.entries(conceptPages)) {
          const link = document.createElement('a'); link.href = href;
          link.textContent = document.querySelector(`[data-concept="${id}"] .tile-name`)?.textContent.trim() || id;
          links.append(link);
        }
        status.append(links);
      }
    });
  }
  if ('IntersectionObserver' in window && !preference.matches && !paused) {
    const targets = document.querySelectorAll('.gel-story, .section-heading, .approach-heading, .approach-points, .milestones, .closing');
    observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), {threshold:.08});
    targets.forEach(target => { target.classList.add('reveal'); observer.observe(target); });
    root.classList.add('motion-ready');
  }
})();

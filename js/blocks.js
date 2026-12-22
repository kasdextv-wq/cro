/* Crofton v3 — логика новых блоков. Не пересекается с main.js. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- открытие кейса: своя модалка, штатная разметка .project-modal ---------- */
  let CASES = [];
  try {
    const el = $('#casesData');
    if (el) CASES = JSON.parse(el.textContent) || [];
  } catch (e) { CASES = []; }

  const caseModal = document.querySelector('.project-modal');
  const openCase = (idx) => {
    const p = CASES[Number(idx)];
    if (!p || !caseModal) return;
    const set = (sel, val) => { const el = caseModal.querySelector(sel); if (el) el.textContent = val || ''; };
    set('#modalCategory', p.category);
    set('#modalTitle', p.title);
    set('#modalDescription', p.description);
    set('#modalTask', p.task);
    set('#modalResult', p.result);
    // «было → стало»: было = задача, стало = результат
    const baBefore = caseModal.querySelector('[data-ba-before]');
    const baAfter = caseModal.querySelector('[data-ba-after]');
    if (baBefore) baBefore.textContent = p.task || '';
    if (baAfter) baAfter.textContent = p.result || '';
    const imgs = (p.images || []).filter(Boolean);
    const cover = document.getElementById('modalImage') || caseModal.querySelector('img');
    if (cover && imgs.length) {
      cover.classList.remove('loaded');
      cover.src = imgs[0];
      cover.alt = p.title || '';
      const show = () => cover.classList.add('loaded');
      if (cover.complete) requestAnimationFrame(show); else cover.onload = show;
    }
    set('#carouselCount', imgs.length ? '01 / ' + String(imgs.length).padStart(2, '0') : '');
    caseModal.classList.add('open');
    caseModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeCase = () => {
    if (!caseModal) return;
    caseModal.classList.remove('open');
    caseModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };
  if (caseModal) {
    caseModal.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-close], [data-close], .project-modal__backdrop, .modal-close, .project-modal__close')) closeCase();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCase(); });
  }

  /* ============ 1. Кейсы: фильтр, показать ещё, открытие ============ */
  const grid = $('#casesGrid');
  if (grid) {
    const cards = () => $$('.case-card', grid);
    const LIMIT = 9;
    let visible = LIMIT;
    let activeFilter = 'Все';

    const apply = () => {
      const all = cards();
      const matching = all.filter(c => activeFilter === 'Все' || c.dataset.category === activeFilter);
      all.forEach(c => { c.classList.remove('case-limit-hidden'); c.classList.toggle('hidden', !(activeFilter === 'Все' || c.dataset.category === activeFilter)); });
      matching.forEach((c, i) => { if (i >= visible) c.classList.add('case-limit-hidden'); });
      const btn = $('#showMoreCases');
      if (btn) btn.style.display = matching.length > visible ? 'block' : 'none';
      // анимация появления
      matching.slice(0, visible).forEach((c, i) => {
        c.style.transitionDelay = Math.min(i * 40, 240) + 'ms';
        c.classList.add('visible');
      });
    };

    // main.js уже слушает .filter и #showMoreCases — подхватываем его состояние
    document.addEventListener('click', (e) => {
      const f = e.target.closest('.filter');
      if (f) { activeFilter = f.dataset.filter || 'Все'; visible = LIMIT; setTimeout(apply, 0); }
      if (e.target.closest('#showMoreCases')) { visible += LIMIT; setTimeout(apply, 0); }
      if (e.target.closest('.show-more-cases')) { visible += LIMIT; setTimeout(apply, 0); }
    });
    apply();

    // открытие карточки — используется существующая модалка проекта
    // открываем штатную модалку проекта: кликаем по невидимому триггеру галереи
    const openCase = (card) => {
      const idx = card.dataset.project;
      let t = document.querySelector(`#legacyTriggers .project-trigger[data-project="${idx}"]`);
      if (!t) {
        // main.js перерисовывает галерею — берём триггер из неё по порядку
        const trigs = Array.from(document.querySelectorAll('.project-trigger'));
        t = trigs[Number(idx)] || trigs[0];
      }
      if (t) t.click();
    };
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.case-card');
      if (card) openCase(card);
    });
    grid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.case-card');
      if (card) { e.preventDefault(); openCase(card); }
    });
  }

  /* ============ 2. Отзывы: карточки + полный текст в модалке ============ */
  let REVIEWS = [];
  try {
    const el = $('#reviewsData');
    if (el) REVIEWS = JSON.parse(el.textContent) || [];
  } catch (e) { REVIEWS = []; }
  // штатная модалка main.js читает window.__croftonTestimonials
  if (REVIEWS.length) window.__croftonTestimonials = REVIEWS;

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const openReview = (idx) => {
    const t = REVIEWS[Number(idx)];
    const modal = document.getElementById('reviewModal');
    const content = document.getElementById('reviewModalContent');
    if (!t || !modal || !content) return;
    content.innerHTML =
      '<div class="review-head"><div>' +
        (t.workType ? '<div class="review-work">' + esc(t.workType) + '</div>' : '') +
        '<div class="review-author">' + esc(t.author) + '</div>' +
        '<div class="review-position">' + esc(t.position) + '</div>' +
      '</div>' +
      (t.avatar ? '<img class="review-avatar-large" src="' + esc(t.avatar) + '" alt="' + esc(t.author) + '">' : '') +
      '</div><div class="review-text-full">' + esc(t.text) + '</div>';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeReview = () => {
    const modal = document.getElementById('reviewModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const revGrid = $('.rev-grid');
  if (revGrid) {
    revGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.rev-card');
      if (card) openReview(card.dataset.reviewIndex);
    });
    revGrid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.rev-card');
      if (card) { e.preventDefault(); openReview(card.dataset.reviewIndex); }
    });
  }
  document.querySelectorAll('[data-review-close]').forEach(el => el.addEventListener('click', closeReview));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.querySelector('#reviewModal.open')) closeReview();
  });

  /* ============ 2b. Витрина в первом экране ============ */
  const heroShow = document.querySelector('.hero-showcase');
  if (heroShow) {
    const openFromHero = (el) => openCase(el.dataset.project || 0);
    heroShow.addEventListener('click', (e) => {
      const card = e.target.closest('.project-trigger');
      if (card) { e.preventDefault(); openFromHero(card); }
    });
    heroShow.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('.project-trigger');
      if (card) { e.preventDefault(); openFromHero(card); }
    });
  }

  /* ============ 3. Процесс: переключение этапов ============ */
  const stepsWrap = $('.process-steps');
  if (stepsWrap) {
    const steps = $$('.process-step', stepsWrap);
    const stage = $('.process-stage');
    const dataEl = $('#processStepsData');
    let data = [];
    try { if (dataEl) data = JSON.parse(dataEl.textContent); } catch (e) { data = []; }

    let current = 0, timer = null, userTouched = false;

    const render = (i) => {
      current = i;
      steps.forEach((b, k) => {
        b.classList.toggle('is-active', k === i);
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
      });
      $$('.process-stage__media img').forEach(img => img.classList.toggle('is-on', +img.dataset.stepImg === i));
      const d = data[i];
      if (d) {
        const t = $('#stageTitle'), tx = $('#stageText'), tm = $('#stageTime'), out = $('#stageOut');
        if (t) t.textContent = d.title;
        if (tx) tx.textContent = d.text;
        if (tm) tm.textContent = d.time;
        if (out) out.textContent = d.out;
      }
      const kicker = $('.process-stage__kicker');
      if (kicker) kicker.textContent =
        (data[i] && data[i].title) || $('.process-step__t', steps[i])?.textContent.trim() || '';
      // на узких экранах центрируем активный шаг в горизонтальной карусели.
      // ВАЖНО: scrollIntoView скроллит и всю страницу вверх/вниз — из-за него
      // при загрузке страница прыгала к блоку «Процесс». Скроллим только контейнер.
      if (window.innerWidth <= 900) {
        const step = steps[i];
        const wrapRect = stepsWrap.getBoundingClientRect();
        const stepRect = step.getBoundingClientRect();
        const delta = (stepRect.left + stepRect.width / 2) - (wrapRect.left + wrapRect.width / 2);
        if (Math.abs(delta) > 4) stepsWrap.scrollBy({ left: delta, behavior: 'smooth' });
      }
    };

    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };

    steps.forEach((b, i) => {
      b.addEventListener('click', () => { userTouched = true; stop(); render(i); });
      b.addEventListener('mouseenter', () => {
        if (window.innerWidth > 900) { stop(); render(i); }
      });
    });

    // автопрокрутка только пока пользователь не вмешался
    const start = () => {
      stop();
      timer = setInterval(() => {
        if (userTouched || document.hidden) return;
        render((current + 1) % steps.length);
      }, 5200);
    };

    // пауза, когда блок не виден
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((ents) => {
        ents.forEach(en => { en.isIntersecting ? start() : stop(); });
      }, { threshold: 0.35 }).observe(stage || stepsWrap);
    } else { start(); }

    render(0);
  }


  /* ============ 5. FAQ нового вида (.fq) ============ */
  const fqList = document.querySelector('.fq-list');
  if (fqList) {
    fqList.addEventListener('click', (e) => {
      const q = e.target.closest('.fq__q');
      if (!q) return;
      const item = q.closest('.fq');
      const isOpen = item.classList.contains('open');
      fqList.querySelectorAll('.fq').forEach(i => {
        i.classList.remove('open');
        i.querySelector('.fq__q')?.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  }

  /* ---------- ШАГ 3: живая витрина, счётчики, «было → стало» ---------- */
  (function heroShowcase(){
    const wrap = $('[data-hs]');
    if (!wrap) return;
    const sets = $$('[data-hs-set]', wrap);
    if (sets.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let i = 0, timer = null, paused = false;

    const tick = () => {
      if (paused || document.hidden) return;
      i = (i + 1) % sets.length;
      sets.forEach((s, k) => s.classList.toggle('is-current', k === i));
    };

    const start = () => { stop(); timer = setInterval(tick, 4200); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };

    // пауза, пока курсор над витриной или страница не видна
    wrap.addEventListener('mouseenter', () => { paused = true; });
    wrap.addEventListener('mouseleave', () => { paused = false; });
    document.addEventListener('visibilitychange', () => { document.hidden ? stop() : start(); });

    // не крутим, пока витрина вне экрана — экономим ресурсы
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach(e => e.isIntersecting ? start() : stop());
      }, { threshold: .15 }).observe(wrap);
    } else start();
  })();

  (function counters(){
    const nodes = $$('[data-count]');
    if (!nodes.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const run = (el) => {
      const target = Number(el.dataset.count) || 0;
      const suffix = el.dataset.suffix || '';
      const dur = 1100;
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: .6 });
    nodes.forEach(n => io.observe(n));
  })();

  /* «было → стало» в модалке кейса */
  (function caseBeforeAfter(){
    const modal = $('#projectModal');
    if (!modal) return;
    const info = $('.project-modal__info', modal);
    if (!info || $('.case-ba', info)) return;
    const box = document.createElement('div');
    box.className = 'case-ba';
    box.innerHTML = '<div class="case-ba__row"><span>Было</span><p data-ba-before></p></div>' +
                    '<div class="case-ba__arrow" aria-hidden="true">→</div>' +
                    '<div class="case-ba__row is-after"><span>Стало</span><p data-ba-after></p></div>';
    const meta = $('.modal-meta', info);
    if (meta) meta.after(box); else info.appendChild(box);
  })();
  /* ---------- мобильная панель призыва ---------- */
  (function mobileBar(){
    const bar = $('#mBar');
    if (!bar) return;
    const mq = window.matchMedia('(max-width: 760px)');
    const contact = $('#contact');

    const update = () => {
      if (!mq.matches) { bar.classList.remove('is-visible'); return; }
      const y = window.scrollY;
      // показываем после первого экрана и прячем, когда видна форма контактов
      let inContact = false;
      if (contact) {
        const r = contact.getBoundingClientRect();
        inContact = r.top < window.innerHeight * .78 && r.bottom > 0;
      }
      bar.classList.toggle('is-visible', y > 620 && !inContact);
    };

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();
})();

/* клики в полосе «Наши работы» → кейсы с нужным фильтром */
(() => {
  const bar = document.querySelector('.our-works__list');
  if (!bar) return;
  bar.addEventListener('click', e => {
    const a = e.target.closest('[data-filter-link]');
    if (!a) return;
    const cat = a.dataset.filterLink;
    setTimeout(() => {
      const btn = [...document.querySelectorAll('.filter')].find(b => (b.dataset.filter || '').toLowerCase() === cat.toLowerCase());
      if (btn) btn.click();
    }, 500);
  });
})();

/* витрина первого экрана строго по высоте левой колонки */
(() => {
  const fit = () => {
    const copy = document.querySelector('.hero-copy');
    const hs = document.querySelector('.hs');
    if (!copy || !hs) return;
    if (window.innerWidth < 901) { hs.style.height = ''; return; }
    const h = Math.round(copy.getBoundingClientRect().height);
    if (h > 120) hs.style.height = h + 'px';
  };
  window.addEventListener('load', fit);
  window.addEventListener('resize', fit);
  document.addEventListener('DOMContentLoaded', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  const t = setInterval(fit, 400);
  setTimeout(() => clearInterval(t), 4000);
  fit();
})();

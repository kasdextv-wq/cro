/* Crofton — блок услуг: одинаковая высота карточек и панелей, без «прыжков» */
(function () {
  var wrap = document.querySelector('.framer-pricing') || document.querySelector('#services') || document.querySelector('.svc-prices');
  if (!wrap) return;
  var panels = Array.prototype.slice.call(wrap.querySelectorAll('[data-price-panel]'));
  if (panels.length < 2) {
    // страница услуги: одна панель, выравнивать нечего — показываем её
    panels.forEach(function (p) { p.classList.add('active'); });
    window.addEventListener('load', function () { panels.forEach(function (p) { p.classList.add('active'); }); });
    return;
  }

  function clear() {
    panels.forEach(function (p) {
      p.style.removeProperty('min-height');
      Array.prototype.forEach.call(p.querySelectorAll('.fr-price-card'), function (c) {
        c.style.removeProperty('min-height');
      });
    });
  }

  // временно показываем панель, чтобы измерить её содержимое
  function withPanel(panel, width, fn) {
    var hidden = getComputedStyle(panel).display === 'none';
    if (!hidden) return fn();
    var saved = panel.getAttribute('style') || '';
    panel.style.cssText = saved + ';display:grid!important;position:absolute!important;' +
      'left:-9999px;top:0;visibility:hidden;pointer-events:none;width:' + width + 'px;' +
      'min-height:0!important;height:auto!important;grid-template-rows:none!important;align-items:start!important;';
    var result = fn();
    panel.setAttribute('style', saved);
    return result;
  }

  function measureAll() {
    clear();
    var visible = panels.filter(function (p) { return getComputedStyle(p).display !== 'none'; })[0];
    if (!visible) return null;
    var width = visible.getBoundingClientRect().width;
    var maxCard = 0, maxPanel = 0;
    panels.forEach(function (p) {
      withPanel(p, width, function () {
        // карточки — в потоке колонками, чтобы получить их собственную высоту
        p.style.setProperty('grid-auto-flow', 'column', 'important');
        p.style.setProperty('grid-auto-columns', '1fr', 'important');
        p.style.setProperty('grid-template-rows', 'auto', 'important');
        p.style.setProperty('align-items', 'start', 'important');
        Array.prototype.forEach.call(p.querySelectorAll('.fr-price-card'), function (c) {
          maxCard = Math.max(maxCard, c.getBoundingClientRect().height);
        });
        p.style.removeProperty('grid-auto-flow');
        p.style.removeProperty('grid-auto-columns');
        p.style.removeProperty('grid-template-rows');
        p.style.removeProperty('align-items');
        maxPanel = Math.max(maxPanel, p.getBoundingClientRect().height);
      });
    });
    return { card: Math.round(maxCard), panel: Math.round(maxPanel) };
  }

  function apply() {
    // повторяем замер, пока значения не стабилизируются (максимум 3 попытки)
    var prev = null;
    for (var i = 0; i < 3; i++) {
      var m = measureAll();
      if (!m || !m.card) return;
      if (prev && Math.abs(prev.card - m.card) < 1 && Math.abs(prev.panel - m.panel) < 1) {
        prev = m; break;
      }
      prev = m;
    }
    if (!prev) return;
    panels.forEach(function (p) {
      Array.prototype.forEach.call(p.querySelectorAll('.fr-price-card'), function (c) {
        c.style.setProperty('min-height', prev.card + 'px', 'important');
      });
      p.style.removeProperty('min-height');
    });
  }

  var raf = null;
  function schedule() { if (raf) return; raf = requestAnimationFrame(function () { raf = null; apply(); }); }

  window.addEventListener('load', schedule);
  window.addEventListener('resize', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  [120, 500, 1200, 2500].forEach(function (t) { setTimeout(schedule, t); });
})();

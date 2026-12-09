/* =========================================================
   Автокат — скрипты лендинга
   ========================================================= */
(function () {
  'use strict';

  /* ---------- НАСТРОЙКИ (заполнить перед запуском) ---------- */
  var CONFIG = {
    endpoint: 'send.php',          // обработчик заявок (см. send.php)
    whatsapp: '79273097102',       // номер WhatsApp без «+»
    metrikaId: 0,                  // номер счётчика Яндекс Метрики, например 98765432
    workFrom: 10,                  // начало рабочего дня (для слотов времени)
    workTo: 19                     // конец рабочего дня
  };

  var doc = document;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- Цели Яндекс Метрики ---------- */
  function goal(name, params) {
    try {
      if (CONFIG.metrikaId && typeof window.ym === 'function') {
        window.ym(CONFIG.metrikaId, 'reachGoal', name, params || {});
      }
    } catch (e) { /* no-op */ }
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('tel:') === 0) goal('click_phone');
    else if (href.indexOf('wa.me') !== -1) goal('click_whatsapp');
    else if (href.indexOf('vk.ru') !== -1) goal('click_vk');
    else if (href.indexOf('rtext=') !== -1) goal('click_route');
  });

  function waLink(text) {
    return 'https://wa.me/' + CONFIG.whatsapp + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  $$('.js-wa-hello').forEach(function (a) {
    a.href = waLink('Здравствуйте! Хочу записаться в автосервис «Автокат».');
  });

  /* ---------- Год в футере ---------- */
  var y = $('#year'); if (y) y.textContent = new Date().getFullYear();

  /* ---------- Шапка: тень при скролле ---------- */
  var header = $('#header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Бургер-меню ---------- */
  var burger = $('#burger'), nav = $('#nav');
  function closeNav() {
    nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню'); doc.body.classList.remove('is-locked');
  }
  burger.addEventListener('click', function () {
    var open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    doc.body.classList.toggle('is-locked', open);
  });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', closeNav); });
  window.addEventListener('resize', function () { if (window.innerWidth >= 1180 && nav.classList.contains('is-open')) closeNav(); });

  /* ---------- Табы прайса ---------- */
  var tabs = $$('.tab');
  function activateTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      var p = doc.getElementById(t.getAttribute('aria-controls'));
      if (p) { p.hidden = !on; p.classList.toggle('is-active', on); }
    });
    if (focus) tab.focus();
    if (tab.scrollIntoView && window.innerWidth < 768) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { activateTab(tab); });
    tab.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') n = tabs[0];
      if (e.key === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); activateTab(n, true); }
    });
  });

  /* ---------- Списки услуг для форм ---------- */
  var panels = $$('.panel');
  var serviceSelect = $('#serviceSelect');
  var calcCategory = $('#calcCategory');

  function opt(text, value) { var o = doc.createElement('option'); o.textContent = text; o.value = value == null ? text : value; return o; }

  serviceSelect.appendChild(opt('Не знаю / нужна консультация'));
  serviceSelect.appendChild(opt('Диагностика (общая)'));
  panels.forEach(function (p) {
    var cat = p.getAttribute('data-category');
    var g = doc.createElement('optgroup'); g.label = cat;
    $$('.pi__name', p).forEach(function (n) { g.appendChild(opt(n.textContent.trim())); });
    serviceSelect.appendChild(g);
    calcCategory.appendChild(opt(cat));
  });
  serviceSelect.appendChild(opt('Подбор и доставка запчастей'));
  serviceSelect.appendChild(opt('Другое'));
  calcCategory.appendChild(opt('Подбор запчастей'));
  calcCategory.appendChild(opt('Другое / не знаю'));

  function selectService(name) {
    if (!name) { serviceSelect.selectedIndex = 0; return; }
    var found = $$('option', serviceSelect).filter(function (o) { return o.value === name; })[0];
    if (!found) { found = opt(name); serviceSelect.insertBefore(found, serviceSelect.firstChild); }
    serviceSelect.value = name;
  }

  /* ---------- Дата и время ---------- */
  var dateInput = $('#dateInput'), timeSelect = $('#timeSelect');
  (function () {
    var d = new Date(); var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var iso = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    dateInput.min = iso;
    var max = new Date(d.getTime() + 60 * 864e5);
    dateInput.max = max.getFullYear() + '-' + pad(max.getMonth() + 1) + '-' + pad(max.getDate());
    timeSelect.appendChild(opt('Любое время', 'Любое'));
    for (var h = CONFIG.workFrom; h < CONFIG.workTo; h++) timeSelect.appendChild(opt(pad(h) + ':00'));
  })();

  /* ---------- Модальное окно ---------- */
  var modal = $('#modal'), modalForm = $('#modalForm');
  var supportsDialog = typeof modal.showModal === 'function';

  function openModal(opts) {
    opts = opts || {};
    resetForm(modalForm);
    selectService(opts.service || '');
    if (opts.car) modalForm.elements.car.value = opts.car;
    if (opts.comment) modalForm.elements.comment.value = opts.comment;
    modalForm.setAttribute('data-source', opts.source || 'Всплывающая форма');
    if (supportsDialog) modal.showModal(); else modal.setAttribute('open', '');
    doc.body.classList.add('is-locked');
    setTimeout(function () {
      var first = opts.focusPhone ? modalForm.elements.phone : modalForm.elements.name;
      if (first && window.innerWidth >= 768) first.focus();
    }, 50);
    goal('open_form', { source: opts.source || 'button' });
  }
  function closeModal() {
    if (supportsDialog) modal.close(); else modal.removeAttribute('open');
    doc.body.classList.remove('is-locked');
  }
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('close', function () { doc.body.classList.remove('is-locked'); });
  modal.addEventListener('click', function (e) {          // клик по подложке
    if (e.target !== modal) return;
    var r = modal.getBoundingClientRect();
    var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) closeModal();
  });

  $$('.js-open-modal').forEach(function (b) {
    b.addEventListener('click', function () { closeNav(); openModal({ source: 'Кнопка «' + b.textContent.trim() + '»' }); });
  });
  $$('.pi__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var name = $('.pi__name', b.closest('.pi')).textContent.trim();
      openModal({ service: name, source: 'Прайс: ' + name });
    });
  });

  /* ---------- Быстрый расчёт ---------- */
  var calcForm = $('#calcForm');
  function calcText() {
    var f = calcForm.elements;
    return 'Здравствуйте! Хочу узнать точную цену и наличие запчастей.\n' +
      'Авто: ' + (f.car.value.trim() || 'не указано') + '\n' +
      'Работы: ' + f.category.value + '\n' +
      'Когда: ' + f.day.value;
  }
  calcForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = calcForm.elements;
    openModal({
      service: f.category.value,
      car: f.car.value.trim(),
      comment: 'Быстрый расчёт: ' + f.category.value + '. Когда удобно: ' + f.day.value + '.',
      source: 'Быстрый расчёт',
      focusPhone: true
    });
    goal('calc_submit');
  });
  $('#calcWa').addEventListener('click', function () {
    goal('click_whatsapp', { source: 'calc' });
    window.open(waLink(calcText()), '_blank', 'noopener');
  });

  /* ---------- Маска телефона +7 (___) ___-__-__ ---------- */
  function formatPhone(value) {
    var d = value.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    else if (d[0] === '9') d = '7' + d;
    else if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length > 4) out += ')';
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out;
  }
  function phoneDigits(v) { return v.replace(/\D/g, ''); }
  $$('.js-phone').forEach(function (inp) {
    inp.addEventListener('input', function () {
      inp.value = formatPhone(inp.value);
      if (phoneDigits(inp.value).length === 11) inp.closest('.field').classList.remove('is-invalid');
    });
    inp.addEventListener('focus', function () { if (!inp.value) inp.value = '+7 ('; });
    inp.addEventListener('blur', function () { if (phoneDigits(inp.value).length <= 1) inp.value = ''; });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Backspace' && /[^\d]$/.test(inp.value) && inp.selectionStart === inp.value.length) {
        e.preventDefault();
        var d = phoneDigits(inp.value).slice(0, -1);
        inp.value = d.length > 1 ? formatPhone(d) : '+7 (';
      }
    });
  });

  /* ---------- Отправка заявок ---------- */

  var ICON_OK = '<div class="res-ico"><svg class="ico"><use href="#i-check"/></svg></div>';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function resetForm(form) {
    form.reset();
    form.classList.remove('agree-invalid');
    $$('.is-invalid', form).forEach(function (el) { el.classList.remove('is-invalid'); });
    $('.form__body', form).hidden = false;
    var r = $('.form__result', form); r.hidden = true; r.innerHTML = '';
    var btn = $('button[type="submit"]', form); btn.disabled = false;
    if (btn.dataset.text) btn.textContent = btn.dataset.text;
  }

  function validate(form) {
    var ok = true;
    var phone = form.elements.phone;
    var pf = phone.closest('.field');
    if (phoneDigits(phone.value).length !== 11) { pf.classList.add('is-invalid'); ok = false; } else pf.classList.remove('is-invalid');
    var agree = form.elements.agree;
    form.classList.toggle('agree-invalid', !agree.checked);
    if (!agree.checked) ok = false;
    var date = form.elements.date;
    if (ok && date && !date.reportValidity()) return false;
    if (!ok) { var first = $('.is-invalid input', form) || (!agree.checked ? agree : null); if (first) first.focus(); }
    return ok;
  }

  function summary(fd) {
    var lines = ['Здравствуйте! Хочу записаться в автосервис.'];
    var map = { name: 'Имя', phone: 'Телефон', car: 'Авто', service: 'Услуга', date: 'Дата', time: 'Время', comment: 'Комментарий' };
    Object.keys(map).forEach(function (k) { var v = fd.get(k); if (v) lines.push(map[k] + ': ' + v); });
    return lines.join('\n');
  }

  function showResult(form, html) {
    $('.form__body', form).hidden = true;
    var r = $('.form__result', form); r.innerHTML = html; r.hidden = false; r.tabIndex = -1; r.focus();
  }

  $$('.js-lead-form').forEach(function (form) {
    var btn = $('button[type="submit"]', form);
    btn.dataset.text = btn.textContent;
    form.elements.agree.addEventListener('change', function () { if (this.checked) form.classList.remove('agree-invalid'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate(form)) return;

      var fd = new FormData(form);
      fd.append('source', form.getAttribute('data-source') || 'Сайт');

      btn.disabled = true; btn.textContent = 'Отправляем…';

      var done = function () {
        goal('form_submit', { source: form.getAttribute('data-source') });
        showResult(form, ICON_OK +
          '<h3>Заявка принята!</h3>' +
          '<p>Мастер свяжется с вами в рабочее время, чтобы подтвердить детали.</p>' +
          (form === modalForm ? '<button class="btn btn--ghost js-close-result" type="button">Закрыть</button>' : ''));
        var c = $('.js-close-result', form); if (c) c.addEventListener('click', closeModal);
      };
      var fail = function (local) {
        btn.disabled = false; btn.textContent = btn.dataset.text;
        showResult(form,
          (local === true ? '<h3>Заявка подготовлена</h3>' : '<h3>Не удалось подтвердить отправку</h3>') +
          '<p>Откройте WhatsApp и нажмите «Отправить» в чате. Можно также вернуться к форме или позвонить.</p>' +
          '<a class="btn btn--wa btn--block" target="_blank" rel="noopener" href="' + esc(waLink(summary(fd))) + '">Отправить в WhatsApp</a>' +
          '<p style="margin-top:14px"><a class="js-tel" href="tel:+79177403575"><b>+7 (917) 740-35-75</b></a></p><button type="button" class="btn btn--ghost edit">Вернуться к форме</button>');
        $('.edit', form).onclick = function () { $('.form__result', form).hidden = true; $('.form__body', form).hidden = false; form.elements.phone.focus(); }; 
      };

      if (location.protocol === 'file:') { fail(true); return; }
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
      fetch(CONFIG.endpoint, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
        .then(function (j) { clearTimeout(timer); if (j && j.ok) done(); else fail(); })
        .catch(function () { clearTimeout(timer); fail(); });
    });
  });

  /* ---------- Слайдер отзывов ---------- */
  var track = $('#sliderTrack'), prev = $('#sliderPrev'), next = $('#sliderNext');
  function step() { var c = track.firstElementChild; return c ? c.getBoundingClientRect().width + 14 : track.clientWidth; }
  function updateNav() {
    var max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= max;
    var hide = track.scrollWidth <= track.clientWidth + 2;
    prev.parentNode.style.display = hide ? 'none' : '';
  }
  prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
  next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
  track.addEventListener('scroll', function () { window.requestAnimationFrame(updateNav); }, { passive: true });
  window.addEventListener('resize', updateNav); updateNav();

  /* ---------- Появление блоков + ленивая карта ---------- */
  var reveals = $$('.reveal');
  var mapEl = $('#map');
  function loadMap() {
    if (!mapEl || mapEl.dataset.loaded) return;
    mapEl.dataset.loaded = '1';
    var f = doc.createElement('iframe');
    f.src = mapEl.getAttribute('data-src');
    f.title = 'Автокат на Яндекс Картах — Уфа, ул. Владивостокская, 3';
    f.loading = 'lazy'; f.allowFullscreen = true;
    f.addEventListener('load', function () { var ph = $('.map__placeholder', mapEl); if (ph) ph.remove(); });
    mapEl.appendChild(f);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });

    var mo = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { loadMap(); mo.disconnect(); }
    }, { rootMargin: '400px 0px' });
    if (mapEl) mo.observe(mapEl);
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
    loadMap();
  }

  /* ---------- Cookie-уведомление ---------- */
  var cookie = $('#cookie');
  try {
    if (CONFIG.metrikaId && typeof window.ym === 'function' && !localStorage.getItem('cookieOk')) cookie.hidden = false;
    $('#cookieOk').addEventListener('click', function () { localStorage.setItem('cookieOk', '1'); cookie.hidden = true; });
  } catch (e) { /* localStorage недоступен */ }

  /* ---------- Esc закрывает меню ---------- */
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) closeNav(); });
})();

/* Phone bottom navigation bar (Material 3 navigation bar), the way Google's Android apps
   do it: Receitas, Pesquisar, Criar, Planeamento, Compras. Mealie only has the ☰ drawer.
   Shown under 600 px wide (styles in material.css); navigation stays inside the single-page
   app (pushState + popstate, which Vue Router follows), so pages don't reload. */
(function () {
  var GROUP = 'home';
  // Material Symbols paths (Apache 2.0), 24px viewBox.
  var ICONS = {
    book: 'M6 22q-.825 0-1.412-.587T4 20V4q0-.825.588-1.412T6 2h12q.825 0 1.413.588T20 4v16q0 .825-.587 1.413T18 22zm5-11 2.5-1.5L16 11V4h-5z',
    search: 'M19.6 21 13.3 14.7q-.75.6-1.725.95T9.5 16q-2.725 0-4.612-1.888T3 9.5t1.888-4.612T9.5 3t4.613 1.888T16 9.5q0 1.1-.35 2.075T14.7 13.3l6.3 6.3zM9.5 14q1.875 0 3.188-1.312T14 9.5t-1.312-3.187T9.5 5 6.313 6.313 5 9.5t1.313 3.188T9.5 14',
    add: 'M11 13H5v-2h6V5h2v6h6v2h-6v6h-2z',
    calendar: 'M5 22q-.825 0-1.412-.587T3 20V6q0-.825.588-1.412T5 4h1V2h2v2h8V2h2v2h1q.825 0 1.413.588T21 6v14q0 .825-.587 1.413T19 22zm0-2h14V10H5z',
    cart: 'M7 22q-.825 0-1.412-.587T5 20t.588-1.412T7 18t1.413.588T9 20t-.587 1.413T7 22m10 0q-.825 0-1.412-.587T15 20t.588-1.412T17 18t1.413.588T19 20t-.587 1.413T17 22M5.2 4h14.75q.575 0 .875.513t.025 1.037l-3.55 6.4q-.275.5-.737.775T15.55 13H8.1L7 15h12v2H7q-1.125 0-1.7-.987t-.05-1.963L6.6 11.6 3 4H1V2h3.25z'
  };
  var ITEMS = [
    { label: odyT('Receitas', 'Recipes'), icon: 'book', href: '/g/' + GROUP, match: /^\/g\/[^/]+\/?$|^\/g\/[^/]+\/r\/(?!create)/ },
    { label: odyT('Pesquisar', 'Search'), icon: 'search', search: true },
    { label: odyT('Criar', 'Create'), icon: 'add', sheet: true, match: /\/r\/create/ },
    { label: odyT('Planeamento', 'Planner'), icon: 'calendar', href: '/household/mealplan/planner/view', match: /^\/household\/mealplan/ },
    { label: odyT('Compras', 'Shopping'), icon: 'cart', href: '/shopping-lists', match: /^\/shopping-lists/ }
  ];

  function svg(path) {
    return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="' + path + '"/></svg>';
  }

  function go(href) {
    if (location.pathname + location.search === href) return;
    history.pushState({}, '', href);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }

  function openSearch() {
    // Mealie opens its search pop-up on "/" (outside inputs).
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', code: 'Slash', bubbles: true }));
  }

  // "Criar": a Material bottom sheet with the three ways in. Photo = Mealie's AI import
  // (/r/create/ai), which reads photos with the AI provider (Claude); camera or gallery.
  var SHEET = [
    ['/g/' + GROUP + '/r/create/url', 'M10 17H7q-2.075 0-3.537-1.463T2 12t1.463-3.537T7 7h3v2H7q-1.25 0-2.125.875T4 12t.875 2.125T7 15h3zm-2-4v-2h8v2zm6 4v-2h3q1.25 0 2.125-.875T20 12t-.875-2.125T17 9h-3V7h3q2.075 0 3.538 1.463T22 12t-1.463 3.538T17 17z',
     odyT('Link ou vídeo', 'Link or video'), odyT('TikTok, Instagram, YouTube ou um site de receitas', 'TikTok, Instagram, YouTube or a recipe site')],
    ['/g/' + GROUP + '/r/create/ai', 'M12 17.5q1.875 0 3.188-1.312T16.5 13t-1.312-3.187T12 8.5 8.813 9.813 7.5 13t1.313 3.188T12 17.5m0-2q-1.05 0-1.775-.725T9.5 13t.725-1.775T12 10.5t1.775.725T14.5 13t-.725 1.775T12 15.5M4 21q-.825 0-1.412-.587T2 19V7q0-.825.588-1.412T4 5h3.15L9 3h6l1.85 2H20q.825 0 1.413.588T22 7v12q0 .825-.587 1.413T20 21z',
     odyT('Foto da receita', 'Recipe photo'), odyT('Tira uma foto ou escolhe uma imagem: a IA lê-a', 'Take a photo or pick an image: AI reads it')],
    ['/g/' + GROUP + '/r/create/new', 'M5 19h1.425L16.2 9.225 14.775 7.8 5 17.575zm-2 2v-4.25L16.2 3.575q.3-.275.663-.425t.762-.15t.775.15t.65.45L20.425 5q.3.275.437.65T21 6.4q0 .4-.138.763t-.437.662L7.25 21zM15.475 8.525l-.7-.725L16.2 9.225z',
     odyT('Escrever à mão', 'Write it yourself'), odyT('Começa uma receita em branco', 'Start from a blank recipe')]
  ];

  function closeSheet() {
    document.querySelectorAll('.ody-sheet, .ody-sheet-scrim').forEach(function (n) { n.remove(); });
  }

  function openSheet() {
    closeSheet();
    var host = document.querySelector('.v-application') || document.body;
    var scrim = document.createElement('div');
    scrim.className = 'ody-sheet-scrim';
    scrim.addEventListener('click', closeSheet);
    var sheet = document.createElement('div');
    sheet.className = 'ody-sheet';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-label', odyT('Criar receita', 'Create recipe'));
    sheet.innerHTML = '<div class="ody-sheet__handle"></div><div class="ody-sheet__title"></div>';
    sheet.querySelector('.ody-sheet__title').textContent = odyT('Nova receita', 'New recipe');
    SHEET.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ody-sheet__item';
      b.innerHTML = '<span class="ody-sheet__icon">' + svg(o[1]) + '</span><span class="ody-sheet__text"><b></b><span></span></span>';
      b.querySelector('b').textContent = o[2];
      b.querySelector('.ody-sheet__text span').textContent = o[3];
      b.addEventListener('click', function () { closeSheet(); go(o[0]); sync(); });
      sheet.appendChild(b);
    });
    host.appendChild(scrim);
    host.appendChild(sheet);
    sheet.querySelector('button').focus();
  }
  addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  function build() {
    var nav = document.createElement('nav');
    nav.className = 'ody-bottom-nav';
    nav.setAttribute('aria-label', odyT('Navegação', 'Navigation'));
    ITEMS.forEach(function (it) {
      var a = document.createElement('a');
      a.className = 'ody-bottom-nav__item';
      a.href = it.href || '#';
      a.innerHTML = '<span class="ody-bottom-nav__pill">' + svg(ICONS[it.icon]) + '</span><span class="ody-bottom-nav__label"></span>';
      a.querySelector('.ody-bottom-nav__label').textContent = it.label;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (it.search) openSearch(); else if (it.sheet) openSheet(); else go(it.href);
        sync();
      });
      a._item = it;
      nav.appendChild(a);
    });
    // Inside .v-application so it inherits the theme tokens (light/dark) like the rest of Mealie.
    (document.querySelector('.v-application') || document.body).appendChild(nav);
    return nav;
  }

  function sync() {
    var nav = document.querySelector('.ody-bottom-nav');
    var inApp = !/^\/(login|register|forgot-password|reset-password|g\/[^/]+\/shared)/.test(location.pathname)
      && !!document.querySelector('.v-app-bar');
    if (!inApp) { if (nav) nav.hidden = true; document.body.classList.remove('ody-has-bottom-nav'); return; }
    if (nav && !document.querySelector('.v-application').contains(nav)) { nav.remove(); nav = null; }
    if (!nav) nav = build();
    nav.hidden = false;
    document.body.classList.add('ody-has-bottom-nav');
    var drawer = !!document.querySelector('.v-navigation-drawer--temporary.v-navigation-drawer--active');
    if (nav.classList.contains('is-under-drawer') !== drawer) nav.classList.toggle('is-under-drawer', drawer);
    nav.querySelectorAll('.ody-bottom-nav__item').forEach(function (a) {
      var m = a._item.match;
      var active = !!(m && m.test(location.pathname));
      // Write only on change: sync() runs every 500 ms, and a redundant setAttribute still counts
      // as a DOM mutation, which kept Mealie's recipe editor busy (Edit took ~9 s to open).
      if (a.classList.contains('is-active') === active) return;
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  setInterval(sync, 500);
  addEventListener('click', function () { setTimeout(sync, 60); setTimeout(sync, 300); }, true);  // ☰ opens/closes the drawer
  addEventListener('popstate', sync);
})();

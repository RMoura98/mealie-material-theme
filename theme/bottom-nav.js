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
    { label: 'Receitas', icon: 'book', href: '/g/' + GROUP, match: /^\/g\/[^/]+\/?$|^\/g\/[^/]+\/r\/(?!create)/ },
    { label: 'Pesquisar', icon: 'search', search: true },
    { label: 'Criar', icon: 'add', href: '/g/' + GROUP + '/r/create/url', match: /\/r\/create/ },
    { label: 'Planeamento', icon: 'calendar', href: '/household/mealplan/planner/view', match: /^\/household\/mealplan/ },
    { label: 'Compras', icon: 'cart', href: '/shopping-lists', match: /^\/shopping-lists/ }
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

  function build() {
    var nav = document.createElement('nav');
    nav.className = 'ody-bottom-nav';
    nav.setAttribute('aria-label', 'Navegação');
    ITEMS.forEach(function (it) {
      var a = document.createElement('a');
      a.className = 'ody-bottom-nav__item';
      a.href = it.href || '#';
      a.innerHTML = '<span class="ody-bottom-nav__pill">' + svg(ICONS[it.icon]) + '</span><span class="ody-bottom-nav__label"></span>';
      a.querySelector('.ody-bottom-nav__label').textContent = it.label;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        if (it.search) openSearch(); else go(it.href);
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
    nav.querySelectorAll('.ody-bottom-nav__item').forEach(function (a) {
      var m = a._item.match;
      var active = !!(m && m.test(location.pathname));
      a.classList.toggle('is-active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  setInterval(sync, 500);
  addEventListener('popstate', sync);
})();

/* Google-style top bar: the account avatar at the top right (instead of Mealie's "Logout"
   button), opening an account card with name + e-mail, the Tema picker (theme-mode.js),
   "Gerir o perfil" and "Terminar sessão" (which presses Mealie's own, now hidden, logout button).
   Also gives the collapsed side-menu rail tooltips, since it shows icons only. */
(function () {
  var me = null, loading = false;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function loadMe() {
    if (me || loading) return;
    loading = true;
    fetch('/api/users/self', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { me = j; loading = false; })
      .catch(function () { loading = false; });
  }

  function avatarNode(size) {
    var name = (me && (me.fullName || me.username)) || '?';
    var wrap = el('span', 'ody-avatar__img');
    wrap.style.width = wrap.style.height = size + 'px';
    var letter = el('span', 'ody-avatar__letter', name.trim().charAt(0).toUpperCase());
    wrap.appendChild(letter);
    if (me && me.id) {
      var img = new Image();
      img.alt = '';
      img.onload = function () { letter.remove(); wrap.appendChild(img); };
      img.src = '/api/media/users/' + me.id + '/profile.webp?cacheKey=' + encodeURIComponent(me.cacheKey || '');
    }
    return wrap;
  }

  function go(href) {
    history.pushState({}, '', href);
    dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
  }

  function closeCard() {
    var c = document.querySelector('.ody-account');
    if (c) c.remove();
    document.removeEventListener('mousedown', outside, true);
    document.removeEventListener('keydown', esc, true);
  }
  function outside(e) {
    if (!e.target.closest('.ody-account') && !e.target.closest('.ody-avatar')) closeCard();
  }
  function esc(e) { if (e.key === 'Escape') closeCard(); }

  function openCard(logoutBtn) {
    if (document.querySelector('.ody-account')) { closeCard(); return; }
    var card = el('div', 'ody-account');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', odyT('Conta', 'Account'));
    if (me && me.email) card.appendChild(el('div', 'ody-account__email', me.email));
    card.appendChild(avatarNode(72));
    card.appendChild(el('div', 'ody-account__hello', odyT('Olá, ', 'Hi, ') + ((me && (me.fullName || me.username)) || '') + '!'));

    var profile = el('button', 'ody-account__btn ody-account__btn--outline', odyT('Gerir o perfil', 'Manage your profile'));
    profile.type = 'button';
    profile.addEventListener('click', function () { closeCard(); go('/user/profile'); });
    card.appendChild(profile);

    if (window.odyBuildThemePicker) card.appendChild(window.odyBuildThemePicker());

    var out = el('button', 'ody-account__btn', odyT('Terminar sessão', 'Sign out'));
    out.type = 'button';
    out.addEventListener('click', function () { closeCard(); if (logoutBtn) logoutBtn.click(); });
    card.appendChild(out);

    document.querySelector('.v-application').appendChild(card);
    document.addEventListener('mousedown', outside, true);
    document.addEventListener('keydown', esc, true);
  }

  function tick() {
    var bar = document.querySelector('.v-app-bar .v-toolbar__content');
    if (!bar) return;
    loadMe();
    // Mealie's logout is the last button in the bar ("Logout" on desktop, an icon on phones).
    var buttons = bar.querySelectorAll(':scope > .v-btn');
    var logout = buttons.length ? buttons[buttons.length - 1] : null;
    if (logout && !logout.classList.contains('ody-avatar')) logout.classList.add('ody-logout');
    var av = bar.querySelector(':scope > .ody-avatar');
    if (!av && me) {
      av = el('button', 'ody-avatar');
      av.type = 'button';
      av.setAttribute('aria-label', odyT('Conta: ', 'Account: ') + (me.fullName || me.username || ''));
      av.title = (me.fullName || me.username || '') + (me.email ? '\n' + me.email : '');
      av.appendChild(avatarNode(32));
      av.addEventListener('click', function () { openCard(bar.querySelector('.ody-logout')); });
      bar.appendChild(av);
    }
    // Rail tooltips: the collapsed menu shows icons only.
    document.querySelectorAll('.v-navigation-drawer .v-list-item:not([title])').forEach(function (i) {
      var t = i.querySelector('.v-list-item-title');
      if (t && t.textContent.trim()) i.title = t.textContent.trim();
    });
  }
  setInterval(tick, 600);
})();

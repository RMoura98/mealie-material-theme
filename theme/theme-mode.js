/* Tema: Automático · Claro · Escuro · AMOLED, shown in the account card (topbar.js calls
   window.odyBuildThemePicker).
   Mealie keeps light/dark in localStorage "vueuse-color-scheme" (auto | light | dark, via
   @vueuse/useDark), which switches Vuetify's theme; material.css styles both. AMOLED is dark plus
   the html class "ody-amoled" (pure black surfaces), remembered in "ody-amoled". A change reloads
   the page, because Mealie only reads the scheme at start-up. */
(function () {
  var SCHEME = 'vueuse-color-scheme', AMOLED = 'ody-amoled';
  // Browsers that loaded Mealie before the Google palette cached the old theme for a week
  // (Mealie sends max-age=604800); refresh that cache entry so the next load is right.
  try { fetch('/api/app/about/theme', { cache: 'reload', credentials: 'same-origin' }); } catch (e) {}
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  function current() {
    if (get(AMOLED) === '1') return 'amoled';
    return get(SCHEME) || 'auto';
  }

  function isDark() {
    var m = current();
    return m === 'dark' || m === 'amoled' ||
      (m === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  // Before first paint as far as a deferred script allows: class + browser chrome colour.
  function applyChrome() {
    document.documentElement.classList.toggle('ody-amoled', current() === 'amoled');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', current() === 'amoled' ? '#000000' : isDark() ? '#1B1B1B' : '#F8FAFD');
  }
  applyChrome();

  var OPTIONS = [['auto', 'Auto'], ['light', odyT('Claro', 'Light')], ['dark', odyT('Escuro', 'Dark')], ['amoled', 'AMOLED']];

  function choose(mode) {
    if (mode === current()) return;
    set(AMOLED, mode === 'amoled' ? '1' : null);
    set(SCHEME, mode === 'amoled' ? 'dark' : mode);
    location.reload();
  }

  function build() {
    var box = document.createElement('div');
    box.className = 'ody-theme';
    var label = document.createElement('div');
    label.className = 'ody-theme__label';
    label.textContent = odyT('Tema', 'Theme');
    box.appendChild(label);
    var group = document.createElement('div');
    group.className = 'ody-theme__group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', odyT('Tema', 'Theme'));
    OPTIONS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'ody-theme__btn';
      b.textContent = o[1];
      b.dataset.mode = o[0];
      b.addEventListener('click', function () { choose(o[0]); });
      group.appendChild(b);
    });
    box.appendChild(group);
    return box;
  }

  window.odyBuildThemePicker = function () {
    var box = build();
    box.querySelectorAll('.ody-theme__btn').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === current()));
    });
    return box;
  };
  setInterval(applyChrome, 1000);
})();

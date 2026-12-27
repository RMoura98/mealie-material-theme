/* One-tap import from Android's share menu.
   Mealie's installed web app (PWA) registers a share target that opens
   /r/create/url?recipe_import_url=…  (or recipe_import_text=… for TikTok/Instagram, whose shares
   are "caption + link"). Mealie fills the form but waits for a tap on Create; this presses it.
   It only acts when one of those query params is present, i.e. never on a normal visit. */
(function () {
  var done = {};

  function shared() {
    var q = new URLSearchParams(location.search);
    return /\/r\/create\/url\/?$/.test(location.pathname) &&
      (q.get('recipe_import_url') || q.get('recipe_import_text')) || null;
  }

  function seen(key) {
    try { return sessionStorage.getItem('ody-share-import') === key; } catch (e) { return false; }
  }

  function tryImport() {
    var key = shared();
    // Mealie redirects /r/create/url -> /g/<group>/r/create/url, so the same share is seen
    // twice; claim it before waiting, or both watchers click and the recipe is imported twice.
    if (!key || done[key] || seen(key)) return;
    done[key] = true;
    try { sessionStorage.setItem('ody-share-import', key); } catch (e) {}
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var form = document.querySelector('form');
      var input = form && form.querySelector('input');
      var button = form && form.querySelector('button[type="submit"]:not([disabled])');
      if (input && input.value && button) {
        clearInterval(timer);
        button.click();
      } else if (tries > 60) {          // ~15 s: leave the form for a manual tap
        clearInterval(timer);
      }
    }, 250);
  }

  // Mealie is a single-page app: catch the first load and later in-app navigations.
  var push = history.pushState, replace = history.replaceState;
  history.pushState = function () { var r = push.apply(this, arguments); setTimeout(tryImport, 0); return r; };
  history.replaceState = function () { var r = replace.apply(this, arguments); setTimeout(tryImport, 0); return r; };
  addEventListener('popstate', tryImport);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', tryImport);
  else tryImport();
})();

/* Android app sign-in hand-off (theme/app-login.html): if a Google login was started from there,
   send the person back to it once they're signed in, so the app gets its key. */
(function () {
  // Logging in is an in-app navigation (no page load), so keep checking until it has happened.
  var busy = false;
  var timer = setInterval(function () {
    var pending = false;
    try { pending = localStorage.getItem('ody-app-login-pending') === '1'; } catch (e) {}
    if (!pending) { clearInterval(timer); return; }
    if (busy || /^\/(login|theme\/)/.test(location.pathname)) return;
    busy = true;
    fetch('/api/users/self', { credentials: 'same-origin' }).then(function (r) {
      if (r.ok) { clearInterval(timer); location.replace('/theme/app-login.html'); }
    }).finally(function () { busy = false; });
  }, 1000);
})();

/* Labels for the theme's own UI follow Mealie's interface language (the nuxt-i18n cookie
   "i18n_redirected", e.g. en-US / pt-PT, set by Mealie's language picker): odyT('pt', 'en'). */
(function () {
  var m = document.cookie.match(/(?:^|;\s*)i18n_redirected=([^;]+)/);
  var lang = m && /^pt/i.test(decodeURIComponent(m[1])) ? 'pt' : 'en';
  window.odyLang = lang;
  window.odyT = function (pt, en) { return lang === 'pt' ? pt : en; };
})();

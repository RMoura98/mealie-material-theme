/* Ingredient icons: a small 3D food icon next to each ingredient (Fluent Emoji 3D, MIT).
   The companion helper picks one per ingredient line and stores {referenceId: icon} in the
   recipe's extras.mealie_chef_icons; the files live in /theme/food-icons/. Ingredients are
   matched by position, in Mealie's own list and in the Original view's copy of it.
   Also: the nutrition panel says "estimated" when the helper estimated it (extras.mealie_chef_nutrition). */
(function () {
  var cache = {}, estimated = {};

  function slugFromPath() {
    var m = location.pathname.match(/^\/g\/[^/]+\/r\/([^/?#]+)\/?$/);
    return m && m[1] !== 'create' ? decodeURIComponent(m[1]) : null;
  }

  function load(slug) {
    cache[slug] = null;
    fetch('/api/recipes/' + encodeURIComponent(slug), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        estimated[slug] = !!(j && j.extras && j.extras.mealie_chef_nutrition === 'done');
        var raw = j && j.extras && j.extras.mealie_chef_icons;
        var map = raw ? JSON.parse(raw) : null;
        cache[slug] = map && !map.failed ? (j.recipeIngredient || []).map(function (i) {
          return map[i.referenceId] || '';
        }) : false;
      })
      .catch(function () { cache[slug] = false; });
  }

  function markNutrition(slug) {
    if (!estimated[slug]) return;
    document.querySelectorAll('.v-main .v-card-title').forEach(function (t) {
      if (!/^(Nutrition|Nutrição|Informação nutricional)/i.test(t.textContent.trim()) || t.querySelector('.ody-estimate')) return;
      var tag = document.createElement('span');
      tag.className = 'ody-estimate';
      tag.textContent = odyT('estimativa', 'estimated');
      tag.title = odyT('Valores aproximados, calculados a partir dos ingredientes', 'Approximate values, worked out from the ingredients');
      t.appendChild(tag);
    });
  }

  function tick() {
    var slug = slugFromPath();
    if (!slug) return;
    if (!(slug in cache)) { load(slug); return; }
    markNutrition(slug);
    var icons = cache[slug];
    if (!icons) return;
    // Each rendering of the list (Mealie's, the Original copy, hidden duplicates) by position.
    document.querySelectorAll('.v-main .v-col').forEach(function (col) {
      var items = col.querySelectorAll(':scope .ingredient-list-item');
      if (!items.length) return;
      items.forEach(function (item, n) {
        var name = icons[n];
        var content = item.querySelector('.v-list-item__content');
        if (!content || !name) return;
        var img = content.querySelector(':scope > .ody-ing-icon');
        if (img && img.dataset.icon === name) return;
        if (!img) {
          img = document.createElement('img');
          img.className = 'ody-ing-icon';
          img.alt = '';
          img.loading = 'lazy';
          content.insertBefore(img, content.firstChild);
          item.classList.add('ody-has-icon');
        }
        img.dataset.icon = name;
        img.src = '/theme/food-icons/' + name + '.png';
      });
    });
  }
  setInterval(tick, 600);
})();

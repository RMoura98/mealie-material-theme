/* "Português | Original" switch on recipe pages.
   mealie-chef stores each recipe's wording from before its Portuguese adaptation in
   extras.mealie_chef_original (JSON). In "Original" mode this hides Mealie's ingredients +
   instructions row and shows a CLONE of it with only the words swapped, so both views look
   the same (checkboxes, step cards, section bars, headings). It never edits Mealie's live
   row, which Mealie re-renders (e.g. on the servings stepper). The header title and
   description are swapped in place and re-applied if Mealie re-renders them. The choice is
   remembered per browser. Recipes without a stored original get no switch. */
(function () {
  // Default is Original (the user's choice, 2026-12-27). New key, so a "pt" saved before the
  // default changed doesn't stick; tapping Português is still remembered.
  var KEY = 'ody-recipe-lang-v2';
  var VIDEO_NOTE = 'Vídeo original';
  var mode = 'orig';
  try { mode = localStorage.getItem(KEY) || 'orig'; } catch (e) {}
  var cache = {};      // slug -> {o: original, r: recipe} | false | null (loading)

  // Browsers that loaded Mealie before the Google palette cached the old theme for a week
  // (Mealie sends max-age=604800). Refresh that cache entry so the next load is blue.
  try { fetch('/api/app/about/theme', { cache: 'reload', credentials: 'same-origin' }); } catch (e) {}

  // Recipe header (photo card): title and description, swapped in Original mode.
  var HERO = '.v-main .v-card--flat.d-flex.flex-column.justify-center.align-center > .v-card-text';

  function slugFromPath() {
    var m = location.pathname.match(/^\/g\/[^/]+\/r\/([^/?#]+)\/?$/);
    return m && m[1] !== 'create' ? decodeURIComponent(m[1]) : null;
  }

  function load(slug) {
    if (slug in cache) return;
    cache[slug] = null;
    fetch('/api/recipes/' + encodeURIComponent(slug), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var raw = j && j.extras && j.extras.mealie_chef_original;
        var o = raw ? JSON.parse(raw) : null;
        // No switch for recipes that were Portuguese to begin with: "Original" would add nothing.
        var ptSource = o && /^pt/.test(o.lang || '');
        cache[slug] = o && !o.unavailable && !ptSource ? { o: o, r: j } : false;
        tick();
      })
      .catch(function () { cache[slug] = false; });
  }

  function findRow() {
    var rows = document.querySelectorAll('.v-main .v-card-text > .v-row:not(.ody-original)');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.querySelector('form.v-form') && (r.classList.contains('ody-hidden') || r.offsetParent !== null)) return r;
    }
    return null;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function buildToggle() {
    var wrap = el('div', 'ody-lang');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', odyT('Idioma da receita', 'Recipe language'));
    [['pt', odyT('Português', 'Portuguese')], ['orig', 'Original']].forEach(function (b) {
      var btn = el('button', 'ody-lang__btn', b[1]);
      btn.type = 'button';
      btn.dataset.mode = b[0];
      btn.addEventListener('click', function () {
        mode = b[0];
        try { localStorage.setItem(KEY, mode); } catch (e) {}
        tick();
      });
      wrap.appendChild(btn);
    });
    return wrap;
  }

  // Leaf-ish elements whose whole text equals one of the Portuguese strings get the original.
  function replaceTexts(root, map) {
    var nodes = root.querySelectorAll('p, span, div, h1, h2, h3, h4, li');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.children.length > 1) continue;
      var t = n.textContent.trim();
      if (t && Object.prototype.hasOwnProperty.call(map, t)) n.textContent = map[t];
    }
  }

  function buildClone(row, data, slug) {
    var o = data.o, r = data.r;
    var c = row.cloneNode(true);
    c.classList.remove('ody-hidden');
    c.classList.add('ody-original');
    c.dataset.slug = slug;
    c.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });

    // Ingredients, by position (Mealie renders one .ingredient-list-item per ingredient).
    var ings = o.ingredients || [];
    c.querySelectorAll('.ingredient-list-item').forEach(function (item, i) {
      var ing = ings[i];
      var title = item.querySelector('.v-list-item-title');
      if (ing && title) {
        title.innerHTML = '';
        var d = el('div', 'text-subtitle-1 dense-markdown ingredient-item');
        d.appendChild(el('p', null, ing.text));
        // already "Alternative: …"; skip ones that only repeat the ingredient ("Turmeric" -> "turmeric")
        var altBody = ing.alt ? ing.alt.split(':').slice(1).join(':').trim().toLowerCase() : '';
        if (altBody && altBody !== ing.text.trim().toLowerCase()) d.appendChild(el('span', 'ody-alt', ing.alt));
        title.appendChild(d);
      }
      item.addEventListener('click', function () { item.classList.toggle('ody-done'); });
    });

    // Steps, by position: text + section bar ("Frango" -> "Chicken").
    var steps = o.instructions || [], stitles = o.step_titles || [];
    c.querySelectorAll('.list-group-item').forEach(function (g, i) {
      var md = g.querySelector('.v-card-text.markdown .markdown');
      if (md && steps[i] != null) { md.innerHTML = ''; md.appendChild(el('p', null, steps[i])); }
      var bar = g.querySelector('.section-title-text .v-toolbar-title__placeholder');
      if (bar && stitles[i]) bar.textContent = stitles[i];
      var card = g.querySelector('.v-card');
      if (card) card.addEventListener('click', function () { card.classList.toggle('ody-done'); });
    });

    // Ingredient section titles and notes: match the Portuguese text, swap in the original.
    var map = {};
    (r.recipeIngredient || []).forEach(function (ing, i) {
      if (ing.title && ings[i] && ings[i].title) map[ing.title.trim()] = ings[i].title;
    });
    var ptNotes = (r.notes || []).filter(function (n) { return n.title !== VIDEO_NOTE; });
    (o.notes || []).forEach(function (n, i) {
      var pt = ptNotes[i];
      if (!pt) return;
      if (pt.title && n.title) map[pt.title.trim()] = n.title;
      if (pt.text && n.text) map[pt.text.trim()] = n.text;
    });
    replaceTexts(c, map);
    return c;
  }

  // Swap one header element's text; the Portuguese is kept on the element to restore it.
  // Re-applied every tick, so a Mealie re-render that puts the Portuguese back is undone.
  function swapText(node, text, orig) {
    if (!node || !text) return;
    if (orig) {
      if (node.textContent.trim() !== text.trim()) {
        if (!node.hasAttribute('data-ody-pt')) node.setAttribute('data-ody-pt', node.children.length ? node.innerHTML : node.textContent.trim());
        node.textContent = text;
      }
    } else if (node.hasAttribute('data-ody-pt')) {
      var v = node.getAttribute('data-ody-pt');
      if (/<[a-z]/i.test(v)) node.innerHTML = v; else node.textContent = v;
      node.removeAttribute('data-ody-pt');
    }
  }

  function swapHero(o, orig) {
    document.querySelectorAll(HERO).forEach(function (card) {
      swapText(card.querySelector('.v-card-title'), o.name, orig);
      swapText(card.querySelector(':scope > .my-3'), o.description, orig);
    });
  }

  // "(alternativa: …)" -> <span class="ody-alt">alternativa: …</span>, balanced parentheses so
  // "(alternativa: tofu firme (vegetariano))" stays whole. Only notes are touched, and notes
  // don't change with the servings stepper, so Mealie never needs to re-render these nodes.
  var ALT = '(alternativa:';
  function wrapAlternatives() {
    document.querySelectorAll('.v-main .ingredient-list-item').forEach(function (item) {
      var walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue.indexOf(ALT) !== -1 && !(n.parentElement && n.parentElement.closest('.ody-alt'))) nodes.push(n);
      }
      nodes.forEach(function (node) {
        var t = node.nodeValue, start = t.indexOf(ALT), depth = 0, end = -1;
        for (var i = start; i < t.length; i++) {
          if (t[i] === '(') depth++;
          else if (t[i] === ')' && --depth === 0) { end = i; break; }
        }
        if (end === -1) end = t.length - 1;
        var frag = document.createDocumentFragment();
        var before = t.slice(0, start).replace(/\s+$/, '');
        if (before) frag.appendChild(document.createTextNode(before));
        var alt = t.slice(start + 1, end);
        frag.appendChild(el('span', 'ody-alt', alt.charAt(0).toUpperCase() + alt.slice(1)));
        var after = t.slice(end + 1);
        if (after.trim()) frag.appendChild(document.createTextNode(after));
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  // Recipe cards (home grid/list, search pop-up): show name + summary in the original language
  // in Original mode. Each card links to /g/<group>/r/<slug>; its recipe is fetched once.
  function swapCards() {
    document.querySelectorAll('.v-main a[href*="/r/"], .v-dialog a[href*="/r/"]').forEach(function (a) {
      var m = (a.getAttribute('href') || '').match(/\/g\/[^/]+\/r\/([^/?#]+)/);
      if (!m || m[1] === 'create') return;
      var slug = decodeURIComponent(m[1]);
      if (!(slug in cache)) { load(slug); return; }
      var data = cache[slug];
      if (!data) return;
      var pt = data.r, o = data.o, orig = mode === 'orig';
      a.querySelectorAll('*').forEach(function (n) {
        if (n.children.length) return;
        var t = n.getAttribute('data-ody-pt') != null ? n.getAttribute('data-ody-pt') : n.textContent.trim();
        if (pt.name && t === pt.name.trim()) swapText(n, o.name, orig);
        else if (pt.description && t === pt.description.trim()) swapText(n, o.description, orig);
      });
    });
  }

  function tick() {
    wrapAlternatives();
    swapCards();
    var slug = slugFromPath();
    if (!slug) return;
    if (!(slug in cache)) { load(slug); return; }
    var data = cache[slug];
    var row = findRow();
    if (!data || !row) return;

    var parent = row.parentElement;
    var toggle = parent.querySelector(':scope > .ody-lang');
    if (!toggle) { toggle = buildToggle(); parent.insertBefore(toggle, row); }
    toggle.querySelectorAll('button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });

    swapHero(data.o, mode === 'orig');
    var clone = parent.querySelector(':scope > .ody-original');
    if (clone && clone.dataset.slug !== slug) { clone.remove(); clone = null; }
    if (mode === 'orig') {
      row.classList.add('ody-hidden');
      if (!clone) parent.insertBefore(buildClone(row, data, slug), row.nextSibling);
    } else {
      row.classList.remove('ody-hidden');
      if (clone) clone.remove();
    }
  }

  // Mealie is a single-page app that renders asynchronously; a light poll keeps up with it.
  setInterval(tick, 600);
})();

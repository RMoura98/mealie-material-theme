/* Whole-recipe translation switch.
   Recipes stay in their source language. For a non-Portuguese recipe the companion helper stores a
   European Portuguese translation in extras.mealie_chef_pt (texts + per-ingredient Portuguese parts).
   A single "文A" button swaps the whole recipe: title, description, section titles, ingredients, steps
   and notes. Portuguese ingredient lines are rebuilt from Mealie's live amount on every tick, so the
   servings stepper keeps working. Mealie's own nodes are hidden, never edited (Mealie re-renders
   them); our Portuguese nodes sit right after them. The choice is remembered per browser.
   Also: alternatives as a ⇄ aside, metric amounts with a comma, "Copy in Portuguese" in the ⋮ menu. */
(function () {
  var KEY = 'ody-recipe-pt';
  var VIDEO_NOTE = 'Vídeo original';
  var TR_ICON = '<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="m603-202-34 97q-4 11-14 18t-22 7q-20 0-32.5-16.5T496-133l152-402q5-11 15-18t22-7h30q12 0 22 7t15 18l152 403q8 19-4 35.5T868-80q-13 0-22.5-7T831-106l-34-96H603ZM362-401 188-228q-11 11-27.5 11.5T132-228q-11-11-11-28t11-28l174-174q-35-35-63.5-80T190-640h84q20 39 40 68t48 58q33-33 68.5-92.5T484-720H80q-17 0-28.5-11.5T40-760q0-17 11.5-28.5T80-800h240v-40q0-17 11.5-28.5T360-880q17 0 28.5 11.5T400-840v40h240q17 0 28.5 11.5T680-760q0 17-11.5 28.5T640-720h-76q-21 72-63 148t-83 116l96 98-30 82-122-125Zm266 129h144l-72-204-72 204Z"/></svg>';
  var HERO = '.v-main .v-card--flat.d-flex.flex-column.justify-center.align-center > .v-card-text';
  var cache = {};
  var ptMode = false;
  try { ptMode = localStorage.getItem(KEY) === '1'; } catch (e) {}

  function slugFromPath() {
    var m = location.pathname.match(/^\/g\/[^/]+\/r\/([^/?#]+)\/?$/);
    return m && m[1] !== 'create' ? decodeURIComponent(m[1]) : null;
  }

  function load(slug) {
    cache[slug] = null;
    fetch('/api/recipes/' + encodeURIComponent(slug), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var raw = j && j.extras && j.extras.mealie_chef_pt;
        var t = raw ? JSON.parse(raw) : null;
        cache[slug] = t && !/^pt/.test(t.lang || '') && t.ingredients ? { t: t, r: j } : false;
      })
      .catch(function () { cache[slug] = false; });
  }

  // "(⇄ x)" / "(alternativa: x)" / "(alternative: x)" -> <span class="ody-alt">x</span> (balanced parens).
  var ALT_RE = /\((?:⇄\s*|alternativa:\s*|alternative:\s*)/i;
  function wrapAlternatives() {
    document.querySelectorAll('.v-main .ingredient-list-item').forEach(function (item) {
      var walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) {
        if (ALT_RE.test(n.nodeValue) && !(n.parentElement && n.parentElement.closest('.ody-alt, .ody-tr'))) nodes.push(n);
      }
      nodes.forEach(function (node) {
        var t = node.nodeValue, m = t.match(ALT_RE), start = m.index, depth = 0, end = -1;
        for (var i = start; i < t.length; i++) {
          if (t[i] === '(') depth++;
          else if (t[i] === ')' && --depth === 0) { end = i; break; }
        }
        if (end === -1) end = t.length;
        var alt = t.slice(start + m[0].length, end).trim();
        var frag = document.createDocumentFragment();
        var before = t.slice(0, start).replace(/\s+$/, '');
        if (before) frag.appendChild(document.createTextNode(before));
        var span = document.createElement('span');
        span.className = 'ody-alt';
        span.textContent = alt;
        frag.appendChild(span);
        var after = t.slice(end + 1);
        if (after.trim()) frag.appendChild(document.createTextNode(after));
        node.parentNode.replaceChild(frag, node);
      });
    });
  }

  // Metric amounts (units set to "no fraction" in Mealie: g, ml, oz, lb) come out as "45.8" / "9.17";
  // show them the Portuguese way: comma, 1 decimal under 100, whole numbers from 100 up.
  // Edits the text node in place so Mealie can still update it when the servings change.
  function formatAmounts() {
    document.querySelectorAll('.v-main .ingredient-list-item .d-inline > p').forEach(function (p) {
      var node = p.firstChild;
      if (!node || node.nodeType !== 3) return;
      var raw = node.nodeValue.trim();
      if (!/^\d+\.\d+$/.test(raw)) return;
      var v = parseFloat(raw);
      var out = v >= 100 ? String(Math.round(v)) : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      if (out !== raw) node.nodeValue = out;
    });
  }

  // ── Portuguese mode ─────────────────────────────────────────────────────────
  // Show text/html instead of `src`: hide src, keep one .ody-pt sibling right after it.
  function swap(src, text, html) {
    if (!src) return;
    var pt = src.nextElementSibling && src.nextElementSibling.classList.contains('ody-pt') ? src.nextElementSibling : null;
    if (!ptMode || (!text && !html)) {
      src.classList.remove('ody-pt-src');
      if (pt) pt.remove();
      return;
    }
    src.classList.add('ody-pt-src');
    if (!pt) {
      pt = document.createElement(src.tagName === 'SPAN' ? 'span' : 'div');
      // Same classes as the original (bold section titles, headline sizes…), plus our marker.
      pt.className = src.className.replace(/\body-pt-src\b/, '').trim() + ' ody-pt';
      pt.setAttribute('lang', 'pt-PT');
      src.parentNode.insertBefore(pt, src.nextSibling);
    }
    if (html != null) { if (pt.innerHTML !== html) pt.innerHTML = html; }
    else if (pt.textContent !== text) pt.textContent = text;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // "3", "1⁄4", "1 1⁄2", "45,8" -> number (only to choose singular/plural).
  function amountValue(el) {
    var t = (el.textContent || '').replace(',', '.').replace(/\s+/g, ' ').trim();
    var m = t.match(/^(\d+(?:\.\d+)?)?\s*(?:(\d+)⁄(\d+))?$/);
    if (!m) return 2;
    return (m[1] ? parseFloat(m[1]) : 0) + (m[2] ? parseFloat(m[2]) / parseFloat(m[3]) : 0);
  }

  // One ingredient line in Portuguese, from Mealie's current (scaled) amount + the stored parts.
  function ptIngredient(item, part, line) {
    var box = item.querySelector('.ingredient-item');
    if (!box) return;
    var html;
    if (part && part.q) {
      var qty = box.querySelector(':scope > .d-inline:not(.text-bold)');
      var v = qty ? amountValue(qty) : 2, plural = v > 1;
      var words = [];
      if (part.metric) {
        var unitNode = [].slice.call(box.childNodes).filter(function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0];
        words.push(esc(unitNode ? unitNode.nodeValue.trim() : ''), esc(part.food));
      } else if (part.unit) {
        words.push(esc(plural && part.unit_pl ? part.unit_pl : part.unit), 'de', esc(part.food));
      } else {
        words.push(esc(plural && part.food_pl ? part.food_pl : part.food));
      }
      var qp = qty && (qty.querySelector('p') || qty);       // amount without Mealie's <p> wrapper
      // Note on its own small line, as Mealie shows it in the original.
      html = (qp ? qp.innerHTML : '') + ' ' + words.filter(Boolean).join(' ') +
        (part.note ? '<span class="ody-note">' + esc(part.note) + '</span>' : '');
    } else {
      html = esc(line || '');
    }
    if (part && part.alt) html += '<span class="ody-alt">' + esc(part.alt) + '</span>';
    swap(box, null, html);
  }

  function applyPt(t, r) {
    document.querySelectorAll(HERO).forEach(function (card) {
      swap(card.querySelector('.v-card-title'), t.name);
      swap(card.querySelector(':scope > .my-3'), t.description);
    });
    var titles = {};
    (r.recipeIngredient || []).forEach(function (ing, i) {
      if (ing.title && t.ingredient_titles && t.ingredient_titles[i]) titles[ing.title.trim()] = t.ingredient_titles[i];
    });
    document.querySelectorAll('.v-main .v-col').forEach(function (col) {
      col.querySelectorAll(':scope .ingredient-list-item').forEach(function (item, i) {
        ptIngredient(item, (t.parts || [])[i], (t.ingredients || [])[i]);
      });
      col.querySelectorAll('*').forEach(function (el) {
        if (el.children.length || el.closest('.ingredient-list-item, .ody-pt, .list-group-item')) return;
        var tr = titles[(el.textContent || '').trim()];
        if (tr) swap(el, tr);
      });
    });
    document.querySelectorAll('.v-main section').forEach(function (sec) {
      sec.querySelectorAll('.list-group-item').forEach(function (g, i) {
        swap(g.querySelector('.v-card-text.markdown .markdown'), (t.instructions || [])[i]);
        swap(g.querySelector('.section-title-text .v-toolbar-title__placeholder'), (t.step_titles || [])[i]);
      });
    });
    var notes = (r.notes || []).filter(function (n) { return n.title !== VIDEO_NOTE; });
    (t.notes || []).forEach(function (tn, i) {
      var src = notes[i];
      if (!src) return;
      document.querySelectorAll('.v-main h3, .v-main h4, .v-main .v-card-title, .v-main p, .v-main .markdown').forEach(function (el) {
        if (el.classList.contains('ody-pt') || el.closest('.ody-pt, .list-group-item, .ingredient-list-item')) return;
        var txt = (el.textContent || '').trim();
        if (src.text && tn.text && txt === src.text.trim()) swap(el, tn.text);
        else if (src.title && tn.title && txt === src.title.trim() && el.children.length === 0) swap(el, tn.title);
      });
    });
  }

  function clearPt() {
    document.querySelectorAll('.ody-pt').forEach(function (n) { n.remove(); });
    document.querySelectorAll('.ody-pt-src').forEach(function (n) { n.classList.remove('ody-pt-src'); });
  }

  function findRow() {
    var rows = document.querySelectorAll('.v-main .v-card-text > .v-row');
    for (var i = 0; i < rows.length; i++) if (rows[i].querySelector('form.v-form') && rows[i].offsetParent !== null) return rows[i];
    return null;
  }

  // The switch: one button above the ingredients/steps.
  function ensureSwitch() {
    var row = findRow();
    if (!row) return;
    var btn = row.parentElement.querySelector(':scope > .ody-pt-switch');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ody-pt-switch';
      btn.addEventListener('click', function () {
        ptMode = !ptMode;
        try { localStorage.setItem(KEY, ptMode ? '1' : '0'); } catch (e) {}
        if (!ptMode) clearPt();
        tick();
      });
      row.parentElement.insertBefore(btn, row);
    }
    var label = ptMode ? odyT('Ver original', 'Show original') : odyT('Ver em português', 'Show in Portuguese');
    if (btn.dataset.label !== label) {
      btn.dataset.label = label;
      btn.innerHTML = TR_ICON + '<span></span>';
      btn.querySelector('span').textContent = label;
    }
    btn.setAttribute('aria-pressed', String(ptMode));
  }

  // ⋮ menu on a recipe: "Copy in Portuguese" under Duplicate. Mealie duplicates the recipe; the copy
  // gets the stored translation, and the companion helper (which sees it as a new, Portuguese-source
  // recipe) then structures its ingredients so it scales. Photo, video, tags and times carry over.
  function addCopyItem(slug, data) {
    document.querySelectorAll('.v-overlay--active .v-list').forEach(function (list) {
      if (list.querySelector('.ody-copy-pt')) return;
      var dup = [].slice.call(list.querySelectorAll('.v-list-item')).filter(function (i) {
        return /^(Duplicate|Duplicar)$/i.test((i.querySelector('.v-list-item-title') || i).textContent.trim());
      })[0];
      if (!dup) return;
      var item = dup.cloneNode(true);           // same look; the clone carries none of Vue's handlers
      item.classList.add('ody-copy-pt');
      item.querySelector('.v-list-item-title').textContent = odyT('Cópia em português', 'Copy in Portuguese');
      var svg = item.querySelector('svg');
      if (svg) { svg.setAttribute('viewBox', '0 -960 960 960'); svg.innerHTML = TR_ICON.replace(/^<svg[^>]*>|<\/svg>$/g, ''); }
      item.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        copyInPortuguese(slug, data, item);
      });
      dup.parentNode.insertBefore(item, dup.nextSibling);
    });
  }

  function copyInPortuguese(slug, data, item) {
    var t = data.t;
    var title = item.querySelector('.v-list-item-title');
    title.textContent = odyT('A criar cópia…', 'Creating copy…');
    item.style.pointerEvents = 'none';
    var api = function (method, path, body) {
      return fetch('/api' + path, { method: method, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    };
    api('POST', '/recipes/' + encodeURIComponent(slug) + '/duplicate', { name: t.name || data.r.name })
      .then(function (copy) {
        var ings = (copy.recipeIngredient || []).map(function (ing, i) {
          var line = (t.ingredients || [])[i] || ing.display || '';
          return Object.assign({}, ing, { quantity: 0, unit: null, food: null, note: line, originalText: line,
            title: (t.ingredient_titles || [])[i] || ing.title || '' });
        });
        var steps = (copy.recipeInstructions || []).map(function (st, i) {
          return Object.assign({}, st, { text: (t.instructions || [])[i] || st.text,
            title: (t.step_titles || [])[i] != null ? t.step_titles[i] : st.title });
        });
        var video = (copy.notes || []).filter(function (n) { return n.title === VIDEO_NOTE; });
        var rest = (copy.notes || []).filter(function (n) { return n.title !== VIDEO_NOTE; });
        var notes = video.concat(rest.map(function (n, i) {
          var tn = (t.notes || [])[i] || {};
          return Object.assign({}, n, { title: tn.title || n.title, text: tn.text || n.text });
        }));
        var extras = Object.assign({}, copy.extras || {});
        // Let the helper treat it as new (Portuguese source); keep photo/video/tags/times as they are.
        ['mealie_chef', 'mealie_chef_v2', 'mealie_chef_pt', 'mealie_chef_icons', 'mealie_chef_original']
          .forEach(function (k) { delete extras[k]; });
        extras.mealie_chef_pt_copy_of = slug;
        return api('PATCH', '/recipes/' + encodeURIComponent(copy.slug), {
          description: t.description || copy.description, recipeIngredient: ings,
          recipeInstructions: steps, notes: notes, extras: extras });
      })
      .then(function (done) {
        history.pushState({}, '', location.pathname.replace(/\/r\/[^/]+\/?$/, '/r/' + done.slug));
        dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      })
      .catch(function (e) {
        title.textContent = odyT('Não foi possível criar a cópia', 'Could not create the copy') + ' (' + e.message + ')';
        item.style.pointerEvents = '';
      });
  }

  // A fresh "Copy in Portuguese" has text-only ingredients until the helper structures them (~1 min),
  // so Mealie shows no −/+ yet. Say so, and reload when it's ready.
  var pendingCopy = {};
  function watchCopy(slug) {
    if (pendingCopy[slug]) return;
    pendingCopy[slug] = 'checking';
    fetch('/api/recipes/' + encodeURIComponent(slug), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var ex = (j && j.extras) || {};
        if (!ex.mealie_chef_pt_copy_of || ex.mealie_chef === 'done') { pendingCopy[slug] = 'ready'; return; }
        pendingCopy[slug] = 'waiting';
        var bar = document.createElement('div');
        bar.className = 'ody-banner';
        bar.textContent = odyT('A preparar a cópia em português… (≈1 min)', 'Preparing the Portuguese copy… (≈1 min)');
        (document.querySelector('.v-application') || document.body).appendChild(bar);
        var poll = setInterval(function () {
          if (slugFromPath() !== slug) { clearInterval(poll); bar.remove(); return; }
          fetch('/api/recipes/' + encodeURIComponent(slug), { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (k) { if (k && k.extras && k.extras.mealie_chef === 'done') { clearInterval(poll); location.reload(); } });
        }, 5000);
      })
      .catch(function () { pendingCopy[slug] = 'ready'; });
  }

  // ⎘ (copy ingredients) in Portuguese mode copies what's on screen, in the same shape as Mealie's own
  // copy of the original: "amount unit food note (⇄ alternative)", section titles as "[Title]".
  function copyText(n) {
    var c = n.cloneNode(true);
    c.querySelectorAll('sup').forEach(function (x) { x.textContent = ' ' + x.textContent; });
    c.querySelectorAll('.ody-note').forEach(function (x) { x.textContent = ' ' + x.textContent; });
    c.querySelectorAll('.ody-alt').forEach(function (x) { x.textContent = ' (⇄ ' + x.textContent + ')'; });
    return c.textContent.replace(/\u2044/g, '/').replace(/\s+/g, ' ').trim();
  }
  document.addEventListener('click', function (e) {
    if (!ptMode) return;
    var btn = e.target.closest && e.target.closest('.v-main .v-btn--icon');
    if (!btn || !btn.parentElement || !btn.parentElement.querySelector('h2')) return;
    var col = btn.closest('.v-col');
    var lines = [];
    if (col) [].slice.call(col.querySelectorAll('.ody-pt')).forEach(function (n) {
      var txt = copyText(n);
      if (!txt) return;
      if (n.closest('.ingredient-list-item')) lines.push(txt);
      else lines.push((lines.length ? '\n' : '') + '[' + txt + ']');
    });
    if (!lines.length) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var text = lines.join('\n');
    var done = function () {
      var bar = document.createElement('div');
      bar.className = 'ody-banner';
      bar.textContent = odyT('Ingredientes copiados', 'Ingredients copied');
      (document.querySelector('.v-application') || document.body).appendChild(bar);
      setTimeout(function () { bar.remove(); }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
           try { document.execCommand('copy'); } catch (x) {} ta.remove(); done(); }
  }, true);

  function tick() {
    wrapAlternatives();
    formatAmounts();
    var slug = slugFromPath();
    if (!slug) return;
    watchCopy(slug);
    if (!(slug in cache)) { load(slug); return; }
    var data = cache[slug];
    if (!data) return;
    addCopyItem(slug, data);
    ensureSwitch();
    if (ptMode) applyPt(data.t, data.r);
  }
  setInterval(tick, 500);
})();

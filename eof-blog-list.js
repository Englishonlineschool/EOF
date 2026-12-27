/* Blog page: topics, search, a few posts at a time, and the penguin's word of the moment.
   Every post stays in the page itself, so Google and visitors without scripts still see them all. */
(function () {
  var PER = 6, $ = function (i) { return document.getElementById(i); }, rows = [].slice.call(document.querySelectorAll('#blList .bl-row')); if (!rows.length) return;
  var cat = '', word = '', page = 1, cats = {}, chips = $('blChips'), pages = $('blPages');
  function count() { cats = {}; rows.forEach(function (r) { cats[r.dataset.cat] = (cats[r.dataset.cat] || 0) + 1; r._t = r._t || r.innerText.toLowerCase(); }); }
  count();
  var mk = function (t, on, f, attr) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute(attr, attr === 'aria-current' ? (on ? 'page' : 'false') : String(on)); b.onclick = f; return b; };
  function draw(top) {
    var hit = rows.filter(function (r) { return (!cat || r.dataset.cat === cat) && word.split(/\s+/).every(function (w) { return r._t.indexOf(w) >= 0; }); }), n = Math.max(1, Math.ceil(hit.length / PER)); page = Math.min(page, n);
    var show = hit.slice((page - 1) * PER, page * PER), lead = page === 1 && !cat && !word;
    rows.forEach(function (r) { r.hidden = show.indexOf(r) < 0; r.classList.toggle('bl-top', lead && r === show[0]); });
    chips.innerHTML = ''; chips.append(mk('All posts', !cat, function () { cat = ''; page = 1; draw(); }, 'aria-pressed'));
    Object.keys(cats).forEach(function (c) { chips.append(mk(c, cat === c, function () { cat = c; page = 1; draw(); }, 'aria-pressed')); });
    pages.innerHTML = ''; pages.hidden = n < 2; var go = function (p) { return function () { page = p; draw(true); }; };
    if (page > 1) pages.append(mk('Newer', false, go(page - 1), 'data-x'));
    for (var i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - page) < 2) { var b = mk(String(i), i === page, go(i), 'aria-current'); b.setAttribute('aria-label', 'Page ' + i); pages.append(b); } else if (Math.abs(i - page) === 2) pages.append('…');
    if (page < n) pages.append(mk('Older', false, go(page + 1), 'data-x'));
    $('blNone').hidden = hit.length > 0; $('blNone').textContent = hit.length ? '' : 'No posts match that yet. Try another word or topic.';
    if (top) { var y = $('blMain').getBoundingClientRect().top + scrollY - 150; scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  }
  $('blFind').addEventListener('input', function () { word = this.value.trim().toLowerCase(); page = 1; draw(); });
  $('blTools').hidden = false; draw();
  // Articles made from the best shared posts (blogArticles, published by the admin): added to the list by date.
  fetch('https://firestore.googleapis.com/v1/projects/eof-student-portal/databases/(default)/documents:runQuery?key=AIzaSyDYEfw4z9W3gPMUw4VArdRAY--OnAFvNIg', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'blogArticles' }], orderBy: [{ field: { fieldPath: 'at' }, direction: 'DESCENDING' }], limit: 200 } }) })
    .then(function (r) { return r.ok ? r.json() : []; }).then(function (l) {
      var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, box = $('blList'), n = 0;
      l.forEach(function (x) {
        if (!x.document) return; var f = x.document.fields, g = function (k) { return f[k] && f[k].stringValue || ''; }, id = x.document.name.split('/').pop(), at = new Date(f.at.timestampValue), text = g('text').replace(/\s+/g, ' ');
        var a = el('a', 'blog-card bl-row'), c = el('div', 'bl-cover ' + ['c-blue', 'c-pale', 'c-navy', 'c-pale2'][text.length % 4]), b = el('div', 'bl-body'), m = el('div', 'blog-card-meta');
        a.href = 'eof-blog-article.html?id=' + id; a.dataset.cat = g('topic'); a.dataset.at = at.toISOString(); c.setAttribute('aria-hidden', 'true'); c.append(el('b', '', 'Written by'), el('b', 'ser', g('name')));
        m.append(el('span', 'bl-cat', g('topic')), el('span', '', at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · by ' + g('name'))); b.append(m, el('h3', '', g('title')), el('p', '', text.length > 150 ? text.slice(0, 150).replace(/\s\S*$/, '') + '…' : text)); a.append(c, b);
        box.insertBefore(a, [].slice.call(box.children).filter(function (r) { return r.dataset.at && new Date(r.dataset.at) < at; })[0] || null); n++;
      });
      if (n) { rows = [].slice.call(box.querySelectorAll('.bl-row')); count(); draw(); document.dispatchEvent(new Event('eof-rows')); }
    }).catch(function () { });
  var W = [['a piece of cake', 'something very easy'], ['serendipity', 'finding something good by chance'], ['break the ice', 'start a friendly conversation'], ['to chill out', 'to relax'], ['once in a blue moon', 'very rarely'], ['cosy', 'warm and comfortable'], ['hit the books', 'study hard'], ['a chatterbox', 'someone who talks a lot']], b = $('blBub'), at = 0;
  if (b && !matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(function () { if (document.hidden) return; b.classList.add('out'); setTimeout(function () { at = (at + 1) % W.length; b.children[0].textContent = W[at][0]; b.children[1].textContent = W[at][1]; b.classList.remove('out'); }, 380); }, 5000);
  // The floating penguin steps aside while the title band (it has its own penguin) or a box he would cover is on screen.
  var m = document.querySelector('.mascot-float'), seen = new Set(); if (m && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); }); m.style.visibility = seen.size ? 'hidden' : ''; }); ['.bl-mast', '#writeForUs', '#eofSub'].forEach(function (q) { var x = document.querySelector(q); if (x) io.observe(x); }); }
})();

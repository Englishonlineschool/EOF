/* Likes, comments, shared posts and the Word of the Week on the blog.
   Likes: everyone. Writing: people with an EOF account (students, teachers, admin).
   Visitors only use small background requests; the login code loads only on devices that have logged in before,
   and the admin's tools (eof-blog-admin.js) only for the admin.
   Comments under articles and Word of the Week sentences (aid "word-…") appear at once.
   Posts on the blog page (aid "community") wait in blogPending until the admin approves them.
   Data: articleLikes/{post}.n, blogComments|blogPending/{id} {aid, name, role, uid, sid, text, at}, blogReports/{comment_uid}, blogWord/current. */
(function () {
  var main = document.getElementById('eofTalk'); if (!main) return;
  var ROOT = 'projects/eof-student-portal/databases/(default)/documents', API = 'https://firestore.googleapis.com/v1/' + ROOT, KEY = 'AIzaSyDYEfw4z9W3gPMUw4VArdRAY--OnAFvNIg';
  var me = null, P = null, tools = null, talks = [];
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var button = function (c, x, f) { var b = el('button', c, x); b.type = 'button'; b.onclick = f; return b; };
  // a button that asks for a second press, so nothing is deleted by accident
  var twice = function (c, x, again, f) { var b = button(c, x, function () { if (b.textContent === x) { b.textContent = again; setTimeout(function () { if (b.textContent === again) b.textContent = x; }, 4000); return; } f(b); }); return b; };
  var ago = function (d) { return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); };
  var when = function (x) { return x && x.toDate ? x.toDate() : new Date(x || Date.now()); };
  var css = el('style'); css.textContent = '.eofTalk{margin-top:44px;padding-top:28px;border-top:1px solid var(--line);font-size:16px;color:var(--text)}.eofTalk h2{font-family:Fraunces,serif;font-size:25px;color:var(--accent-dark);margin:0 0 6px}.eofTalk .tk-sub{margin:0 0 18px;line-height:1.6}.tk-like{display:inline-flex;align-items:center;gap:9px;background:#fff;border:1.5px solid #C5CFE3;border-radius:999px;padding:10px 20px;font:600 15px Poppins,sans-serif;color:var(--accent);cursor:pointer;margin-bottom:30px}.tk-like:hover{border-color:var(--accent)}.tk-like svg{color:#8A94AD}.tk-like[aria-pressed=true]{border-color:#D23327}.tk-like[aria-pressed=true] svg{color:#D23327}.tk-form{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:26px}.tk-form label{display:block;font-weight:600;color:var(--accent);margin-bottom:8px;font-size:15px}.tk-form textarea{width:100%;box-sizing:border-box;min-height:96px;border:1.5px solid #C5CFE3;border-radius:10px;padding:12px 14px;font:400 16px/1.55 Poppins,sans-serif;color:var(--text);resize:vertical}.tk-form textarea:focus,.tk-like:focus-visible,.tk-btn:focus-visible{outline:3px solid #9DB2E8;outline-offset:2px}.tk-row{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px;font-size:14px}.tk-btn{background:#D23327;color:#fff;border:0;border-radius:999px;padding:11px 24px;font:600 15px Poppins,sans-serif;cursor:pointer;text-decoration:none;display:inline-block}.tk-btn:disabled{opacity:.55;cursor:default}.tk-login{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin-bottom:26px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.tk-c{background:#fff;border:1px solid var(--line);border-radius:14px;padding:15px 18px;margin-bottom:12px}.tk-c.team{border-left:4px solid #D23327}.tk-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;font-size:14px;margin-bottom:4px}.tk-h b{font-weight:600;color:var(--accent-dark);font-size:15px}.tk-role{color:#B92C21;font-weight:600}.tk-c p{margin:0;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}.tk-ends{margin-left:auto;display:flex;gap:14px}.tk-del{background:none;border:0;padding:4px 0;color:#5A6278;font:400 14px Poppins,sans-serif;text-decoration:underline;cursor:pointer}.tk-msg{min-height:20px;font-size:14px;margin:8px 0 0}.tk-msg.bad{color:#B3261E}.eofTalk h2+div{margin-top:14px}.eofTalk .tk-wait{background:#E3EAF9;border-radius:16px;padding:16px 16px 6px;margin-bottom:20px}.eofTalk .tk-wait h3{font:600 15.5px Poppins,sans-serif;color:var(--accent-dark);margin:0 0 12px}.tk-acts{justify-content:flex-start!important}.tk-acts .tk-btn{padding:9px 20px;font-size:14px}.tk-note{margin:8px 0 0;font-size:14px;color:#525B70}.tk-more{background:#fff;border:1.5px solid #8FA0C4;border-radius:999px;padding:10px 20px;font:600 14px Poppins,sans-serif;color:var(--accent);cursor:pointer}.eofTalk{scroll-margin-top:150px}.eofTalk.board{margin:0 0 54px;padding:0;border:0;max-width:820px}.tk-word{background:linear-gradient(125deg,#182C6B,#2A4699 55%,#3458C4);color:#fff;border-radius:18px;padding:22px 22px 20px;margin-bottom:16px}.tk-word small{display:inline-block;background:#D23327;border-radius:8px;padding:3px 11px;font:600 13.5px Poppins,sans-serif;margin-bottom:12px}.tk-word b{display:block;font:600 31px/1.15 Fraunces,serif;overflow-wrap:anywhere}.tk-word p{margin:8px 0 0;line-height:1.55}.tk-word i{display:block;margin-top:8px;color:#DCE4F5;line-height:1.55}.eofTalk.word{margin:0 0 46px;padding:0;border:0}.tk-cut{display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden}.tk-link{background:none;border:0;padding:6px 0 0;font:600 14px Poppins,sans-serif;color:var(--accent);text-decoration:underline;cursor:pointer}.eofTalk [hidden]{display:none!important}';
  document.head.appendChild(css);

  function person(c) { var t = el('div', 'tk-h'); t.append(el('b', '', c.name)); if (c.role !== 'student') t.append(el('span', 'tk-role', c.role === 'teacher' ? 'EOF teacher' : 'EOF team')); t.append(el('span', '', ago(c.at))); return t; }
  function words(c) { var w = el('div'), p = el('p', '', c.text); w.append(p); if (c.text.length > 420) { p.className = 'tk-cut'; var b = button('tk-link', 'Read more', function () { var cut = p.classList.toggle('tk-cut'); b.textContent = cut ? 'Read more' : 'Show less'; }); w.append(b); } return w; }

  function Talk(box, aid, kind) {   // kind: article | board | word
    var T = { aid: aid, list: [], wait: [], box: box }, board = kind === 'board', word = kind === 'word', MAX = board ? 3000 : word ? 300 : 1000, all = false, liked = false, likes = 0;
    try { liked = localStorage.getItem('eofLike:' + aid) === '1'; } catch (e) { }
    box.classList.add('eofTalk'); if (board) box.classList.add('board');
    var btn = el('button', 'tk-like'), form = el('div'), items = el('div'); btn.type = 'button'; items.setAttribute('aria-live', 'polite');
    if (kind === 'article') box.append(btn, el('h2', '', 'Comments')); if (board) box.append(el('h2', '', 'Share something'), el('p', 'tk-sub', 'Ask a question, tell a story, or teach us a new word.')); box.append(form, items);
    var drawLike = function () { btn.setAttribute('aria-pressed', liked); btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.7-10-9.2C.3 8.600 1.900 4.500 5.700 4.100 8.200 3.800 10.500 5 12 7.200 13.500 5 15.800 3.800 18.300 4.100c3.800.4 5.400 4.500 3.700 7.700C19.500 16.300 12 21 12 21z"/></svg>'; btn.append(el('span', '', (liked ? 'Liked' : 'Like') + (likes > 0 ? ' · ' + likes.toLocaleString('en-GB') : ''))); };
    var post = function (n) { return fetch(API + ':commit?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ transform: { document: ROOT + '/articleLikes/' + aid, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: String(n) } }] } }] }) }).then(function (r) { if (!r.ok) throw r.status; }); };
    btn.onclick = function () { btn.disabled = true; var on = !liked; post(on ? 1 : -1).then(function () { liked = on; likes = Math.max(0, likes + (on ? 1 : -1)); try { on ? localStorage.setItem('eofLike:' + aid, '1') : localStorage.removeItem('eofLike:' + aid); } catch (e) { } }).catch(function () { }).then(function () { btn.disabled = false; drawLike(); }); };

    var ends = function (c) {
      var g = el('span', 'tk-ends');
      if (me.role === 'admin' || me.uid === c.uid) { var x = twice('tk-del', 'Delete', 'Press again to delete', function (b) { b.disabled = true; P.deleteDoc(P.doc(P.db, 'blogComments', c.id)).then(function () { T.remove(c.id); if (tools) tools.gone(c.id); }).catch(function () { b.disabled = false; b.textContent = 'Could not delete'; }); }); x.setAttribute('aria-label', 'Delete comment by ' + c.name); g.append(x); }
      else {
        var done = false; try { done = localStorage.getItem('eofRep:' + c.id) === '1'; } catch (e) { }
        if (done) g.append(el('span', '', 'Reported')); else { var r = twice('tk-del', 'Report', 'Press again to report', function (b) { b.disabled = true; P.setDoc(P.doc(P.db, 'blogReports', c.id + '_' + me.uid), { cid: c.id, aid: aid, name: me.name, role: me.role, uid: me.uid, sid: me.sid, at: P.serverTimestamp() }).then(function () { try { localStorage.setItem('eofRep:' + c.id, '1'); } catch (e) { } b.replaceWith(el('span', '', 'Reported. Thank you.')); }).catch(function (e) { console.warn(e); b.disabled = false; b.textContent = 'Could not report'; }); }); r.setAttribute('aria-label', 'Report comment by ' + c.name); g.append(r); }
      }
      return g;
    };
    T.draw = function () {
      items.innerHTML = '';
      if (T.wait.length && me && me.role !== 'admin') { var w = el('div', 'tk-wait'); w.append(el('h3', '', 'Waiting for approval')); T.wait.forEach(function (c) { var d = el('div', 'tk-c'); d.append(person(c), words(c)); w.append(d); }); items.append(w); }
      T.list.sort(function (a, b) { return kind === 'article' ? a.at - b.at : b.at - a.at; });
      if (!T.list.length) items.append(el('p', '', T.bad ? 'This could not be loaded. Please refresh the page.' : !T.ready ? 'Loading…' : board ? 'Nothing here yet. Be the first to share something.' : word ? 'No sentences yet. Be the first!' : 'No comments yet.'));
      var few = board ? 4 : word ? 3 : 1e9, show = all ? T.list : T.list.slice(0, few);
      show.forEach(function (c) {
        var d = el('div', 'tk-c' + (c.role === 'student' ? '' : ' team')), t = person(c); if (me) t.append(ends(c)); d.append(t, words(c));
        if (board && tools && c.role !== 'admin') tools.offer(c, d);
        items.append(d);
      });
      if (show.length < T.list.length) items.append(button('tk-more', 'Show all ' + T.list.length + (word ? ' sentences' : ' posts'), function () { all = true; T.draw(); }));
    };
    T.remove = function (id) { T.list = T.list.filter(function (y) { return y.id !== id; }); T.draw(); };
    T.form = function () {
      form.innerHTML = '';
      if (!me) { var l = el('div', 'tk-login'), a = el('a', 'tk-btn', 'Log in'), q = location.search.match(/[?&]id=([a-z0-9-]+)/); l.append(el('span', '', 'Log in to your EOF account to ' + (board ? 'share something.' : word ? 'write your sentence.' : 'comment.')), a); a.href = 'eof-login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + (q ? '?id=' + q[1] : '')); form.append(l); return; }
      var held = board && me.role !== 'admin', id = 'tkText' + (word ? 'W' : ''), f = el('form', 'tk-form'), lab = el('label', '', board ? 'What would you like to share?' : word ? 'Use it in your own sentence' : 'Add a comment'), ta = el('textarea'), row = el('div', 'tk-row'), b = el('button', 'tk-btn', board ? 'Share' : word ? 'Send' : 'Comment'), m = el('p', 'tk-msg');
      ta.id = id; lab.htmlFor = id; ta.maxLength = MAX; if (word) ta.style.minHeight = '64px'; b.type = 'submit'; m.setAttribute('role', 'status'); row.append(el('span', '', 'Posting as ' + me.name), b); f.append(lab, ta); if (held) f.append(el('p', 'tk-note', 'Our team reads every post before it appears here.')); f.append(row, m); form.append(f);
      f.onsubmit = function (e) {
        e.preventDefault(); var text = ta.value.trim(); m.className = 'tk-msg'; if (!text) { m.className = 'tk-msg bad'; m.textContent = 'Please write something first.'; ta.focus(); return; }
        b.disabled = true; m.textContent = 'Sending…'; var ref = P.doc(P.collection(P.db, held ? 'blogPending' : 'blogComments')), c = { aid: aid, name: me.name, role: me.role, uid: me.uid, sid: me.sid, text: text, at: P.serverTimestamp() };
        P.setDoc(ref, c).then(function () { (held ? T.wait : T.list).push(Object.assign({}, c, { id: ref.id, at: new Date() })); ta.value = ''; m.textContent = held ? 'Thank you! Your post will appear once our team has approved it.' : kind === 'article' ? 'Your comment is posted.' : word ? 'Your sentence is posted. Well done!' : 'Shared. Thank you!'; T.draw(); }).catch(function (x) { console.warn(x); m.className = 'tk-msg bad'; m.textContent = 'This could not be posted. Please check your connection and try again.'; }).then(function () { b.disabled = false; });
      };
    };
    if (kind === 'article') { fetch(API + '/articleLikes/' + aid + '?key=' + KEY).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { likes = d && d.fields && +d.fields.n.integerValue || 0; drawLike(); }).catch(function () { }); drawLike(); }
    fetch(API + ':runQuery?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'blogComments' }], where: { fieldFilter: { field: { fieldPath: 'aid' }, op: 'EQUAL', value: { stringValue: aid } } }, limit: 300 } }) })
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (r) { var mine = T.list; T.ready = true; T.list = r.filter(function (x) { return x.document; }).map(function (x) { var f = x.document.fields, s = function (k) { return f[k] && f[k].stringValue || ''; }; return { id: x.document.name.split('/').pop(), aid: aid, name: s('name'), role: s('role'), uid: s('uid'), sid: s('sid') || null, text: s('text'), at: new Date(f.at.timestampValue) }; }); mine.forEach(function (c) { if (!T.list.some(function (y) { return y.id === c.id; })) T.list.push(c); }); T.draw(); })
      .catch(function () { T.bad = true; T.draw(); });
    T.mine = function () { P.getDocs(P.query(P.collection(P.db, 'blogPending'), P.where('uid', '==', me.uid))).then(function (q) { T.wait = q.docs.map(function (d) { var x = d.data(); return Object.assign({}, x, { id: d.id, at: when(x.at) }); }).filter(function (c) { return c.aid === aid; }); T.draw(); }).catch(function (e) { console.warn('pending', e); }); };
    T.form(); talks.push(T); return T;
  }

  var board = main.dataset.aid === 'community', wbox = document.getElementById('eofWord');
  function showWord(w) {   // {id, word, meaning, example}
    if (!wbox) return; talks = talks.filter(function (t) { return t.box !== wbox; }); wbox.innerHTML = ''; wbox.className = 'word'; wbox.hidden = !w; if (!w) return;
    var c = el('div', 'tk-word'); c.append(el('small', '', 'Word of the Week'), el('b', '', w.word), el('p', '', w.meaning)); if (w.example) c.append(el('i', '', w.example)); wbox.append(c);
    Talk(wbox, w.id, 'word');
  }
  Talk(main, main.dataset.aid, board ? 'board' : 'article');
  if (wbox) fetch(API + '/blogWord/current?key=' + KEY).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (!d || !d.fields) return; var g = function (k) { return d.fields[k] && d.fields[k].stringValue || ''; }; if (g('word')) showWord({ id: g('id'), word: g('word'), meaning: g('meaning'), example: g('example') }); }).catch(function () { });

  var known = false; try { known = !!localStorage.getItem('eofPortal'); } catch (e) { }
  if (known) import('./eof-portal.js?v=8').then(async function (M) {
    var u = await M.currentUser(); if (!u) return; var x = null, get = function (c, id) { return M.getDoc(M.doc(M.db, c, id)).then(function (d) { return d.exists() ? d.data() : null; }).catch(function () { return null; }); };
    if (await M.isAdmin(u)) x = { role: 'admin', name: 'English Online Forum', sid: null };
    else { var t = await get('teachers', u.uid); if (t && t.active === true) x = { role: 'teacher', name: t.name, sid: null };
      else { var q = await M.getDocs(M.query(M.collection(M.db, 'students'), M.where('authUid', '==', u.uid), M.where('portalBlocked', '==', false), M.limit(1))).catch(function () { return { empty: true }; }); if (!q.empty) { var n = q.docs[0].data().name.trim().split(/\s+/); x = { role: 'student', name: n[0] + (n[1] ? ' ' + n[n.length - 1][0] + '.' : ''), sid: q.docs[0].id }; } } }
    if (!x) return; x.uid = u.uid; P = M; me = x;
    if (me.role === 'admin') tools = (await import('./eof-blog-admin.js?v=4')).start({ P: M, el: el, button: button, twice: twice, person: person, words: words, when: when, talks: function () { return talks; }, showWord: showWord });
    talks.forEach(function (t) { t.form(); t.draw(); if (me.role !== 'admin' && t.aid === 'community') t.mine(); });
  }).catch(function (e) { console.warn('comments', e); });
})();

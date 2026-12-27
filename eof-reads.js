/* Article reads. A read = the article was on screen for 10 seconds; counted once a day per browser, and never for the admin.
   Only a number is stored (articleReads/{article}.n): nothing about the reader. Only the admin can see it. */
(function () {
  var KEY = 'AIzaSyDYEfw4z9W3gPMUw4VArdRAY--OnAFvNIg', ROOT = 'projects/eof-student-portal/databases/(default)/documents';
  var slug = function (u) { var a = String(u).match(/eof-blog-article\.html\?(?:.*&)?id=([a-z0-9-]+)/); if (a) return 's-' + a[1]; var m = String(u).match(/eof-blog-([a-z0-9-]+)\.html/); return m && m[1]; };
  var me = slug(location.pathname + location.search);
  function count() {
    if (!me) return;
    var k = 'eofRead:' + me, today = new Date().toISOString().slice(0, 10), left = 10, t;
    try { if (localStorage.getItem(k) === today) return; } catch (e) { }
    t = setInterval(function () {
      if (document.visibilityState !== 'visible' || --left > 0) return;
      clearInterval(t);
      try { localStorage.setItem(k, today); } catch (e) { }
      fetch('https://firestore.googleapis.com/v1/' + ROOT + ':commit?key=' + KEY, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: [{ transform: { document: ROOT + '/articleReads/' + me, fieldTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }] } }] }) }).catch(function () { });
    }, 1000);
  }
  var known = false; try { known = !!localStorage.getItem('eofPortal'); } catch (e) { }
  if (!known) { count(); return; }          // never logged in on this device: an ordinary reader
  import('./eof-portal.js?v=8').then(async function (P) {
    var u = await P.currentUser();
    if (!u || !await P.isAdmin(u)) { count(); return; }
    var n = {}; (await P.getDocs(P.collection(P.db, 'articleReads'))).docs.forEach(function (d) { n[d.id] = d.data().n || 0; });
    var line = function (s) { var x = n[s] || 0, e = document.createElement('span'); e.className = 'admin-reads'; e.style.cssText = 'flex:0 0 100%;display:block;font-size:12.5px'; e.textContent = 'Total reads: ' + x.toLocaleString('en-GB') + ' (only you see this)'; return e; };
    var meta = me && document.querySelector('.post-meta'); if (meta) meta.appendChild(line(me));
    var all = function () { document.querySelectorAll('.blog-card').forEach(function (c) { if (c.querySelector('.admin-reads')) return; var s = slug(c.getAttribute('href')), m = c.querySelector('.blog-card-meta'); if (s && m) m.appendChild(line(s)); }); }; all(); document.addEventListener('eof-rows', all);
  }).catch(function (e) { console.warn('reads', e); });
})();

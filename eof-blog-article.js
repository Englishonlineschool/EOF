/* One article written by a student or teacher (blogArticles/{id}), opened as eof-blog-article.html?id=… */
(function () {
  var id = (location.search.match(/[?&]id=([a-z0-9-]{3,60})(?:&|$)/) || [])[1], $ = function (i) { return document.getElementById(i); }, talk = $('eofTalk');
  var el = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  var none = function (t, x) { $('arTitle').textContent = t; $('arBody').innerHTML = ''; $('arBody').append(el('p', '', x)); talk.remove(); };
  var show = window.eofShowArticle = function (a) {
    document.title = a.title + ' | English Online Forum Blog'; $('arTopic').textContent = a.topic; $('arTitle').textContent = a.title; var m = $('arMeta'), r = m.querySelector('.admin-reads'); m.innerHTML = '';
    m.append(el('span', '', 'Written by ' + a.name + (a.role === 'teacher' ? ', EOF teacher' : ', EOF student')), el('span', '', a.at.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })), el('span', '', Math.max(1, Math.round(a.text.split(/\s+/).length / 200)) + ' min read')); if (r) m.append(r);
    $('arBody').innerHTML = ''; a.text.split(/\n\s*\n/).forEach(function (p) { if (p.trim()) { var e = el('p', '', p.trim()); e.style.whiteSpace = 'pre-line'; $('arBody').append(e); } });
  };
  if (!id) { none('Article not found', 'Please choose an article from the blog page.'); return; }
  fetch('https://firestore.googleapis.com/v1/projects/eof-student-portal/databases/(default)/documents/blogArticles/' + id + '?key=AIzaSyDYEfw4z9W3gPMUw4VArdRAY--OnAFvNIg').then(function (r) { if (r.status === 404) return null; if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    if (!d) { none('Article not found', 'This article is no longer on our blog.'); return; }
    var g = function (k) { return d.fields[k] && d.fields[k].stringValue || ''; }; window.EOF_ARTICLE = { id: id, title: g('title'), topic: g('topic'), name: g('name'), role: g('role'), text: g('text'), at: new Date(d.fields.at.timestampValue) }; show(window.EOF_ARTICLE);
    talk.dataset.aid = 's-' + id; ['eof-reads.js?v=4', 'eof-comments.js?v=6', 'eof-subscribe.js?v=2'].forEach(function (x) { var s = document.createElement('script'); s.src = x; s.async = false; document.body.append(s); });
  }).catch(function () { none('This article could not be loaded', 'Please check your connection and refresh the page.'); });
})();

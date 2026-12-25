// EOF placement feedback PDF (A4). EOFFeedbackPdf.build(data) -> jsPDF document. Empty fields print as blank lines, so it also works as a blank template.
window.EOFFeedbackPdf = (function(){
  const C = { navy:[22,38,77], blue:[58,87,171], red:[213,52,42], text:[35,43,61], grey:[100,108,130], line:[213,219,232], soft:[244,246,250], white:[255,255,255] };
  const SITE = 'www.englishonlineforum.com', MAIL = 'englishonlineforum@gmail.com', TEL = '+996 995-648-111';
  let ready;
  const b64 = buf => { let s = ''; const b = new Uint8Array(buf); for(let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };
  function load(){
    return ready ||= Promise.all(['poppins-400', 'poppins-500', 'poppins-700', 'fraunces-600'].map(f => fetch('assets/fonts/' + f + '.ttf').then(r => { if(!r.ok) throw new Error(f); return r.arrayBuffer(); }).then(b64))
      .concat(new Promise((res, rej) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 360; c.getContext('2d').drawImage(i, 0, 0, 360, 360); res(c.toDataURL('image/png')); }; i.onerror = rej; i.src = 'assets/img/eof-logo.png'; })))
      .catch(e => { ready = null; throw e; });
  }
  const KNOWN = /^[\u0020-\u017F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\n]*$/;   // Latin and Turkish; other scripts are drawn as pictures
  async function build(d){
    const [r, m, b, f, logo] = await load(), doc = new window.jspdf.jsPDF({ unit:'mm', format:'a4', compress:true });
    [['R', r], ['M', m], ['B', b], ['F', f]].forEach(([n, x]) => { doc.addFileToVFS(n + '.ttf', x); doc.addFont(n + '.ttf', n, 'normal'); });
    const W = 210, X = 18, TW = W - 36, END = 270; let y = 0;
    const ink = c => doc.setTextColor(...c), fill = c => doc.setFillColor(...c), font = (n, s) => { doc.setFont(n, 'normal'); doc.setFontSize(s); };
    const PT = .3528, LH = 1.42;
    // Text in any script. Returns the height used.
    function text(s, x, yy, w, fam, size, col, align){
      s = String(s); font(fam, size); ink(col);
      if(KNOWN.test(s)){ const l = doc.splitTextToSize(s, w); doc.text(l, align === 'center' ? x + w / 2 : x, yy + size * PT * .95, { lineHeightFactor:LH, align:align || 'left' }); return l.length * size * PT * LH; }
      const k = 12, c = document.createElement('canvas'), g = c.getContext('2d'), fs = (fam === 'F' || fam === 'B' ? '600 ' : '') + size * PT * k + 'px Arial, sans-serif'; g.font = fs;
      const lines = []; s.split('\n').forEach(p => { let cur = ''; p.split(' ').forEach(q => { const n = cur ? cur + ' ' + q : q; if(g.measureText(n).width > w * k && cur){ lines.push(cur); cur = q; } else cur = n; }); lines.push(cur); });
      const h = lines.length * size * PT * LH; c.width = w * k; c.height = Math.ceil(h * k); g.font = fs; g.fillStyle = 'rgb(' + col.join() + ')'; g.textAlign = align || 'left';
      lines.forEach((t, i) => g.fillText(t, align === 'center' ? c.width / 2 : 0, (i * LH + .95) * size * PT * k)); doc.addImage(c.toDataURL('image/png'), 'PNG', x, yy, w, h); return h;
    }
    const height = (s, w, fam, size) => { font(fam, size); return doc.splitTextToSize(String(s), w).length * size * PT * LH; };
    const blank = (x, yy, w) => { doc.setDrawColor(...C.line); doc.setLineWidth(.35); doc.line(x, yy, x + w, yy); };
    const newPage = () => { doc.addPage(); fill(C.navy); doc.rect(0, 0, W, 16, 'F'); fill(C.red); doc.rect(0, 16, W, 1, 'F'); text('English Online Forum', X, 5.6, 80, 'B', 10, C.white); if(d.name){ font('R', 9); text(d.name, W - X - Math.min(80, KNOWN.test(d.name) ? doc.getTextWidth(d.name) : 50), 5.8, 82, 'R', 9, C.white); } y = 26; };
    const need = h => { if(y + h > END) newPage(); };
    const h2 = (t, keep) => { need((keep || 14) + 8); text(t, X, y, TW, 'B', 12, C.navy); y += 7.6; };
    doc.setProperties({ title:'EOF placement feedback' + (d.name ? ' – ' + d.name : ''), author:'English Online Forum' });

    /* header */
    fill(C.navy); doc.rect(0, 0, W, 46, 'F'); doc.saveGraphicsState(); doc.rect(0, 0, W, 46, null); doc.clip(); doc.discardPath(); doc.setGState(new doc.GState({ opacity:.2 })); fill(C.blue); doc.circle(190, 6, 38, 'F'); doc.circle(150, 54, 20, 'F'); doc.restoreGraphicsState();
    fill(C.red); doc.rect(0, 46, W, 1.4, 'F'); fill(C.white); doc.circle(31, 23, 13.5, 'F'); doc.addImage(logo, 'PNG', 18.8, 10.8, 24.4, 24.4);
    text('English Online Forum', 51, 12, 120, 'B', 18, C.white); text('Language is Freedom', 51, 21.4, 120, 'R', 10, [245,170,162]); text(SITE, 51, 28.6, 120, 'R', 8.5, [214,221,240]);
    y = 56; text('Placement test feedback', X, y, TW, 'M', 11, C.red); y += 6.5;
    if(d.name) y += text(d.name, X, y, 128, 'F', 24, C.navy) + 1; else { text('Student’s name', X, y + 1, 100, 'R', 9, C.grey); blank(X, y + 12, 122); y += 15; }
    /* level badge */
    fill(C.navy); doc.roundedRect(W - X - 36, 54, 36, 27, 3, 3, 'F'); text('Estimated level', W - X - 36, 57, 36, 'R', 8, [214,221,240], 'center');
    if(d.level) text(d.level, W - X - 36, 62.5, 36, 'B', d.level.length > 2 ? 20 : 28, C.white, 'center'); else { doc.setDrawColor(...C.blue); doc.line(W - X - 28, 75, W - X - 8, 75); }
    const info = [['Test', d.test], ['Date', d.date], ['Grade', d.grade]].filter(i => i[0] !== 'Grade' || i[1]);
    let ix = X; info.forEach(([k, v]) => { const w = k === 'Test' ? 70 : k === 'Date' ? 38 : 20; text(k, ix, y, w, 'R', 8, C.grey); if(v) text(v, ix, y + 3.8, w, 'M', 9.5, C.navy); else blank(ix, y + 9, w - 8); ix += w; });
    y = Math.max(y + 15, 88);

    /* skills */
    h2('Performance by skill', 40);
    [['uoe', 'Grammar and vocabulary'], ['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', 'Speaking']].forEach(([k, n]) => {
      const s = (d.skills || {})[k] || {}, has = s.pct !== '' && s.pct != null; text(n, X, y, 50, 'M', 9.5, C.text);
      if(s.level){ fill(C.navy); doc.roundedRect(X + 52, y - .6, 15, 5.6, 1.4, 1.4, 'F'); text(s.level, X + 52, y + .3, 15, 'B', 8, C.white, 'center'); }
      if(!s.level && !has && (k === 'writing' || k === 'speaking') && d.level) text('Not part of the online test', X + 52, y, 90, 'R', 9, C.grey);
      else { fill([232,236,244]); doc.roundedRect(X + 72, y + .8, 86, 3, 1.5, 1.5, 'F'); if(has){ fill(C.blue); doc.roundedRect(X + 72, y + .8, Math.max(3, 86 * Math.min(100, +s.pct) / 100), 3, 1.5, 1.5, 'F'); text(String(s.pct), W - X - 12, y, 12, 'B', 9.5, C.navy); } }
      y += 7.6;
    }); y += 4;

    /* strengths and areas to improve, side by side */
    const half = (TW - 8) / 2, list = (a, x, yy, w, col, draw) => { let h = 0; (a.length ? a : ['', '', '']).forEach(t => { if(!t){ if(draw) blank(x, yy + h + 5, w); h += 7.5; return; } if(draw){ fill(col); doc.circle(x + 1.2, yy + h + 2.1, 1, 'F'); text(t, x + 5, yy + h, w - 5, 'R', 9.5, C.text); } h += height(t, w - 5, 'R', 9.5) + 1.6; }); return h; };
    const S = d.strengths || [], I = d.improve || [], hh = Math.max(list(S, 0, 0, half - 10), list(I, 0, 0, half - 10)) + 15; need(hh);
    [[S, 'Strengths', C.blue, X], [I, 'Areas to improve', C.red, X + half + 8]].forEach(([a, t, c, x]) => { fill(C.soft); doc.roundedRect(x, y, half, hh, 3, 3, 'F'); text(t, x + 5, y + 4, half - 10, 'B', 11, C.navy); list(a, x + 5, y + 12, half - 10, c, true); }); y += hh + 7;

    /* grammar topics */
    h2('Grammar topics to work on'); const G = d.grammar || [];
    if(G.length){ let x = X; G.forEach(t => { font('M', 9); const w = Math.min(TW, doc.getTextWidth(t) + 8); if(x + w > X + TW){ x = X; y += 9; } if(y + 8 > END){ newPage(); x = X; } fill([228,233,246]); doc.roundedRect(x, y, w, 7, 3.5, 3.5, 'F'); text(t, x + 4, y + 1.5, w, 'M', 9, C.navy); x += w + 2.5; }); y += 13; }
    else { [0, 1].forEach(i => blank(X, y + 5 + i * 8, TW)); y += 20; }

    /* recommendations */
    const rec = d.rec || {}, rows = [['vocab', 'Vocabulary'], ['reading', 'Reading'], ['listening', 'Listening'], ['writing', 'Writing'], ['speaking', 'Speaking']];
    h2('How to improve each skill', 20);
    rows.forEach(([k, n]) => { const v = rec[k], h = v ? height(v, TW - 36, 'R', 9.5) + 3.4 : 8.5; need(h); text(n, X, y, 34, 'B', 9.5, C.navy); if(v) text(v, X + 36, y, TW - 36, 'R', 9.5, C.text); else blank(X + 36, y + 5, TW - 36); y += h; }); y += 4;

    /* priorities */
    const P = (d.priorities || []).filter(Boolean); h2('Learning priorities', 24);
    (P.length ? P : ['', '', '']).forEach((t, i) => { const h = t ? Math.max(8.5, height(t, TW - 12, 'M', 10) + 3) : 9; need(h); fill(C.red); doc.circle(X + 3, y + 2.4, 3, 'F'); text(String(i + 1), X, y + .5, 6, 'B', 9, C.white, 'center'); if(t) text(t, X + 10, y + .1, TW - 12, 'M', 10, C.text); else blank(X + 10, y + 5, TW - 10); y += h; }); y += 4;

    /* next steps and note */
    h2('Recommended next steps', 18); const N = d.next || []; if(N.length) N.forEach(t => { const h = height(t, TW - 6, 'R', 9.5) + 1.6; need(h); fill(C.navy); doc.circle(X + 1.2, y + 2.1, 1, 'F'); text(t, X + 5, y, TW - 6, 'R', 9.5, C.text); y += h; }); else { list([], X, y, TW, C.navy, true); y += 22; } y += 5;
    if(d.note || !d.level){ const h = d.note ? height(d.note, TW - 12, 'R', 9.5) + 17 : 30; need(h); fill(C.soft); doc.roundedRect(X, y, TW, h, 3, 3, 'F'); text('A note from EOF', X + 6, y + 4, TW - 12, 'B', 11, C.navy); if(d.note) text(d.note, X + 6, y + 11.5, TW - 12, 'R', 9.5, C.text); else [0, 1].forEach(i => blank(X + 6, y + 17 + i * 7.5, TW - 12)); y += h + 5; }
    if(d.by){ need(8); text('Prepared by ' + d.by, X, y, TW, 'M', 9.5, C.navy); y += 8; }

    const n = doc.getNumberOfPages();
    for(let p = 1; p <= n; p++){ doc.setPage(p); text('Estimated placement level, linked to the CEFR. It is not an official CEFR certificate or qualification.', X, 275.5, TW, 'R', 7.8, C.grey, 'center'); fill(C.navy); doc.rect(0, 282, W, 15, 'F'); text(SITE + '   •   ' + MAIL + '   •   ' + TEL, X, 287.6, TW - 20, 'M', 8.4, C.white); text(p + ' / ' + n, W - X - 10, 287.6, 10, 'R', 8.4, C.white); }
    return doc;
  }
  const fileName = d => 'EOF-Feedback' + (d.name ? '-' + d.name.normalize('NFKD').replace(/ı/g, 'i').replace(/[^A-Za-z0-9 -]/g, '').trim().replace(/\s+/g, '-') : '-Template') + '.pdf';
  return { build, fileName };
})();

/* ============================================================
   English Online Forum \u2014 Instant branded result PDF
   Builds an A4 result certificate in the browser (jsPDF) and
   lets the student send it to the school on WhatsApp.
   ============================================================ */
(function(){
  'use strict';

  var BRAND = {
    navy:[22,38,77], navyDark:[13,24,54], blue:[58,87,171], red:[224,57,44],
    text:[35,43,61], grey:[138,144,162], line:[226,230,239], soft:[244,246,250],
    whatsapp:'996995648111', phoneDisplay:'+996 995-648-111',
    email:'englishonlineforum@gmail.com', site:'www.englishonlineforum.com', url:'https://www.englishonlineforum.com'
  };
  var LEVELS = ['A1','A2','B1','B2','C1'];
  var LEVEL_FULL = { A1:'Beginner', A2:'Elementary', B1:'Intermediate', B2:'Upper-Intermediate', C1:'Advanced', C2:'Proficient' };

  var CAN_DO = {
    A1: ['Understand familiar words and very simple sentences, for example on signs, notices and short messages.',
         'Follow very slow, clear speech with long pauses.',
         'Use basic words and phrases about yourself, your family and everyday objects.',
         'Introduce yourself and answer simple personal questions.'],
    A2: ['Understand short, simple texts on familiar topics, such as personal messages, adverts and timetables.',
         'Catch the main point of short, clear announcements and messages.',
         'Describe your background, daily routine and immediate needs in simple terms.',
         'Handle simple, routine exchanges, for example when shopping or travelling.'],
    B1: ['Understand the main points of clear texts about work, study and free time.',
         'Follow the main points of clear, standard speech on familiar subjects.',
         'Deal with most situations that arise while travelling in an English-speaking area.',
         'Describe experiences, events and plans, and briefly give reasons for your opinions.'],
    B2: ['Understand articles and reports in which writers argue for a particular point of view.',
         'Follow extended talks and discussions, including fairly complex arguments on familiar topics.',
         'Interact with a degree of fluency and spontaneity that makes conversation with native speakers comfortable.',
         'Explain a viewpoint on a topical issue, giving the advantages and disadvantages of different options.'],
    C1: ['Understand long, demanding texts and recognise implicit meaning and the writer\u2019s attitude.',
         'Follow extended speech even when it is not clearly structured and ideas are only implied.',
         'Express yourself fluently and spontaneously without much obvious searching for words.',
         'Use English flexibly and effectively for social, academic and professional purposes.'],
    C2: ['Understand virtually everything you read, including abstract, complex or literary texts.',
         'Follow any kind of spoken English, including irony and implied meaning, at natural speed.',
         'Bring together information from different sources and rebuild the arguments clearly.',
         'Tell apart fine shades of meaning, even in complex situations.']
  };
  var TIPS = {
    uoe: 'Grammar & vocabulary: review the key structures of your level and learn new words in phrases (collocations), not as single words.',
    reading: 'Reading: read a short article every day, first for the main idea and then again for detail, and note useful expressions.',
    listening: 'Listening: listen to podcasts or videos at your level for 15 minutes a day, first without subtitles and then with them.'
  };

  /* ---------- PDF library (loaded while the student takes the test) ---------- */
  function loadScript(src){
    return new Promise(function(res, rej){
      var s = document.createElement('script'); s.src = src; s.async = true;
      s.onload = function(){ window.jspdf ? res() : rej(new Error('jsPDF missing')); };
      s.onerror = function(){ rej(new Error('load failed: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadLib(){
    return window.jspdf ? Promise.resolve() :
      loadScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js')
        .catch(function(){ return loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'); });
  }
  var libReady = loadLib();
  libReady.catch(function(){});
  function libNow(){ return libReady.catch(function(){ libReady = loadLib(); return libReady; }); }   // retry after a failed download

  // Brand fonts (Poppins + Fraunces) as TTF for the PDF. If they can't load, the PDF falls back to built-in fonts.
  var FONT_BASE = 'https://cdn.jsdelivr.net/fontsource/fonts/';
  var FONT_FILES = { popR:'poppins@latest/latin-400-normal.ttf', popM:'poppins@latest/latin-500-normal.ttf', popB:'poppins@latest/latin-700-normal.ttf', fraSB:'fraunces@latest/latin-600-normal.ttf' };
  function toB64(buf){ var b = new Uint8Array(buf), s = '', CH = 0x8000; for(var i=0;i<b.length;i+=CH){ s += String.fromCharCode.apply(null, b.subarray(i, i+CH)); } return btoa(s); }
  var fontsReady = Promise.all(Object.keys(FONT_FILES).map(function(k){
    return fetch(FONT_BASE + FONT_FILES[k]).then(function(r){ if(!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function(buf){ return [k, toB64(buf)]; });
  })).then(function(list){ var F = {}; list.forEach(function(e){ F[e[0]] = e[1]; }); return F; })
    .catch(function(){ return null; });

  /* ---------- helpers ---------- */
  function mix(a,b,t){ return [0,1,2].map(function(i){ return Math.round(a[i]+(b[i]-a[i])*t); }); }
  function ringColor(t){ // matches the site badge: blue -> navy (60%) -> red
    return t < 0.6 ? mix(BRAND.blue, BRAND.navy, t/0.6) : mix(BRAND.navy, BRAND.red, (t-0.6)/0.4);
  }
  function fmtDate(d){
    var m = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    return d.getDate() + ' ' + m[d.getMonth()] + ' ' + d.getFullYear();
  }
  function resultId(r, d){
    var p = r.idPrefix || (r.isDemo ? 'DEM' : 'FPT');
    var ymd = String(d.getFullYear()).slice(2) + ('0'+(d.getMonth()+1)).slice(-2) + ('0'+d.getDate()).slice(-2);
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for(var i=0;i<4;i++){ s += chars[Math.floor(Math.random()*chars.length)]; }
    return 'EOF-' + p + '-' + ymd + '-' + s;
  }
  var TR = {'\u0430':'a','\u0431':'b','\u0432':'v','\u0433':'g','\u0434':'d','\u0435':'e','\u0451':'e','\u0436':'zh','\u0437':'z','\u0438':'i','\u0439':'y','\u043a':'k','\u043b':'l','\u043c':'m','\u043d':'n','\u04a3':'ng','\u043e':'o','\u04e9':'o','\u043f':'p','\u0440':'r','\u0441':'s','\u0442':'t','\u0443':'u','\u04af':'u','\u0444':'f','\u0445':'kh','\u0446':'ts','\u0447':'ch','\u0448':'sh','\u0449':'sch','\u044a':'','\u044b':'y','\u044c':'','\u044d':'e','\u044e':'yu','\u044f':'ya','\u0456':'i','\u0131':'i','\u0457':'yi','\u0454':'ye','\u049b':'k','\u0493':'g','\u04b1':'u','\u04d9':'a','\u04bb':'h'};
  function translit(s){ return String(s||'').split('').map(function(ch){ var lo = ch.toLowerCase(), t = TR[lo]; if(t === undefined) return ch; return ch === lo ? t : t.charAt(0).toUpperCase() + t.slice(1); }).join(''); }
  function safeFile(s){ s = translit(s); return (s||'Student').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9\s-]/g,'').trim().replace(/\s+/g,'-').slice(0,40) || 'Student'; }
  function fitsFont(s){ return /^[\u0020-\u007E\u00A0-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014]*$/.test(s); }
  function isMobile(){ return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)); }

  function loadLogo(){
    return new Promise(function(resolve){
      var src = document.querySelector('.result-ticket-brand img, .brand-block img');
      if(!src){ resolve(null); return; }
      var img = new Image();
      img.onload = function(){
        try{
          var c = document.createElement('canvas'); c.width = c.height = 360;
          c.getContext('2d').drawImage(img, 0, 0, 360, 360);
          resolve(c.toDataURL('image/png'));
        }catch(e){ resolve(null); }
      };
      img.onerror = function(){ resolve(null); };
      img.src = src.currentSrc || src.src;
    });
  }

  // Names in scripts the embedded font can't draw (e.g. Cyrillic, Arabic) are rendered by the browser instead.
  function nameAsImage(name){
    var c = document.createElement('canvas'), ctx = c.getContext('2d');
    var font = "600 160px Fraunces, 'Times New Roman', Georgia, serif";
    ctx.font = font;
    var w = Math.ceil(ctx.measureText(name).width) + 40;
    c.width = w; c.height = 220;
    ctx.font = font; ctx.fillStyle = 'rgb(22,38,77)'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(name, 20, 165);
    return { data: c.toDataURL('image/png'), ratio: w / 220 };
  }

  /* ---------- PDF drawing ---------- */
  function build(r, logo, fonts){
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit:'mm', format:'a4', compress:true });
    var F = fonts, MAP = null;
    if(F){
      doc.addFileToVFS('pop-r.ttf', F.popR); doc.addFont('pop-r.ttf','Poppins','normal');
      doc.addFileToVFS('pop-m.ttf', F.popM); doc.addFont('pop-m.ttf','PoppinsMed','normal');
      doc.addFileToVFS('pop-b.ttf', F.popB); doc.addFont('pop-b.ttf','Poppins','bold');
      doc.addFileToVFS('fra-sb.ttf', F.fraSB); doc.addFont('fra-sb.ttf','Fraunces','normal');
    } else {
      MAP = { 'Poppins|normal':['helvetica','normal'], 'Poppins|bold':['helvetica','bold'], 'PoppinsMed|normal':['helvetica','normal'], 'Fraunces|normal':['times','bold'] };
    }

    var W = 210, H = 297, CX = W/2, now = r.issuedOn ? new Date(r.issuedOn) : new Date(), id = r.resultId || resultId(r, now);
    var V3 = (r.version || 0) >= 3, RES = V3 ? 'ESTIMATED LEVEL' : 'OFFICIAL RESULT';   // older results keep their original wording
    var LV = r.levels || LEVELS, LN = r.levelNames || LEVEL_FULL, S = r.school || null;
    // Names the embedded font can't draw (e.g. Cyrillic) are drawn as an image on the certificate line;
    // in running text we use a Latin transliteration, or "this student" for other scripts.
    var rawName = String(r.name || 'Student').trim(), rawFirst = rawName.split(/\s+/)[0];
    var textName = fitsFont(rawName) ? rawName : (fitsFont(translit(rawName)) ? translit(rawName) : '');
    var first = textName ? textName.split(/\s+/)[0] : 'this student';
    var First = first.charAt(0).toUpperCase() + first.slice(1);
    var dy = S ? 5 : 0;   // schools: room for the grade line under the name
    var fill = function(c){ doc.setFillColor(c[0],c[1],c[2]); };
    var ink = function(c){ doc.setTextColor(c[0],c[1],c[2]); };
    var pen = function(c){ doc.setDrawColor(c[0],c[1],c[2]); };
    var font = function(fam, st, size){ var m = MAP && MAP[fam + '|' + (st||'normal')]; if(m){ fam = m[0]; st = m[1]; } doc.setFont(fam, st||'normal'); doc.setFontSize(size); };
    var alpha = function(a){ doc.setGState(new doc.GState({opacity:a})); };
    var spaced = function(txt, x, y, sp, align){ doc.setCharSpace(sp); doc.text(txt, x, y, {align:align||'left'}); doc.setCharSpace(0); };

    doc.setProperties({ title: 'English Online Forum \u2014 ' + r.testLabel + ' Result \u2014 ' + r.name, author:'English Online Forum', subject:'Placement test result', creator: BRAND.site });

    /* Header band */
    fill(BRAND.navy); doc.rect(0, 0, W, 58, 'F');
    doc.saveGraphicsState(); doc.rect(0, 0, W, 58, null); doc.clip(); doc.discardPath();
    alpha(0.18); fill(BRAND.blue); doc.circle(188, 8, 44, 'F'); doc.circle(146, 66, 24, 'F'); alpha(1);
    alpha(0.12); fill(BRAND.red); doc.circle(212, 56, 20, 'F'); alpha(1);
    doc.restoreGraphicsState();
    fill(BRAND.red); doc.rect(0, 58, W, 1.6, 'F');

    fill([255,255,255]); doc.circle(34, 29, 17, 'F');
    if(logo){ doc.addImage(logo, 'PNG', 18.5, 13.5, 31, 31); }
    ink([255,255,255]); font('Poppins','bold',21); doc.text('English Online Forum', 58, 28);
    ink([245,170,162]); font('Poppins','normal',10.5); doc.text('Language is Freedom', 58, 35.5);
    ink([200,208,228]); font('Poppins','normal',8.2);
    doc.text(BRAND.site + '   \u2022   ' + BRAND.phoneDisplay, 58, 44);
    doc.link(58, 41, doc.getTextWidth(BRAND.site), 4, {url: BRAND.url});

    /* Title block */
    ink(BRAND.red); font('Poppins','bold',8.6);
    var eyebrow = r.isDemo ? 'GENERAL ENGLISH DEMO TEST \u2022 INDICATIVE RESULT' : 'GENERAL ENGLISH PLACEMENT TEST \u2022 ' + RES;
    if(S){ eyebrow = (S.band === 'School' ? (r.isDemo ? 'SCHOOL PLACEMENT TEST \u2022 DEMO' : 'SCHOOL PLACEMENT TEST') : (r.isDemo ? 'SCHOOLS DEMO TEST \u2022 ' : 'PLACEMENT TEST FOR SCHOOLS \u2022 ') + S.band.toUpperCase()) + (r.isDemo ? ' \u2022 INDICATIVE RESULT' : ' \u2022 ' + RES); }
    spaced(eyebrow, CX, 74, 0.9, 'center');
    ink(BRAND.grey); font('Poppins','normal',10); doc.text('This result is presented to', CX, 82.5, {align:'center'});

    var name = r.name || 'Student';
    if(fitsFont(name)){
      ink(BRAND.navy); var size = 30; font('Fraunces','normal',size);
      while(doc.getTextWidth(name) > 170 && size > 16){ size -= 1; doc.setFontSize(size); }
      doc.text(name, CX, 97, {align:'center'});
    } else {
      var im = nameAsImage(name), h = 12, w = Math.min(170, h*im.ratio); h = w/im.ratio;
      doc.addImage(im.data, 'PNG', CX - w/2, 99 - h, w, h);
    }
    fill(BRAND.red); doc.roundedRect(CX-12, 102, 24, 1.2, 0.6, 0.6, 'F');
    if(S){ ink(BRAND.grey); font('PoppinsMed','normal',9); doc.text((S.grade ? 'Grade ' + S.grade + '   \u2022   ' : '') + (S.band === 'School' ? 'Grades ' + S.grades : S.band + ' (Grades ' + S.grades + ')'), CX, 108.6, {align:'center'}); }

    /* Score ring \u2014 same gradient as the website badge */
    var cy = 132 + dy, R = 23, T = 5.2, seg = 180, start = -40*Math.PI/180;
    for(var i=0;i<seg;i++){
      var a0 = start + (i/seg)*2*Math.PI, a1 = start + ((i+1.6)/seg)*2*Math.PI;
      var p = function(a, rad){ return [CX + rad*Math.sin(a), cy - rad*Math.cos(a)]; };
      var o0=p(a0,R), o1=p(a1,R), n1=p(a1,R-T), n0=p(a0,R-T), c = ringColor(i/seg);
      fill(c); pen(c); doc.setLineWidth(0.05);
      doc.lines([[o1[0]-o0[0],o1[1]-o0[1]],[n1[0]-o1[0],n1[1]-o1[1]],[n0[0]-n1[0],n0[1]-n1[1]]], o0[0], o0[1], [1,1], 'FD', true);
    }
    fill([255,255,255]); doc.circle(CX, cy, R-T, 'F');
    ink(BRAND.navy); font('Poppins','bold',19); doc.text(r.pct + '/100', CX, cy+0.5, {align:'center'});
    ink(BRAND.red); font('Poppins','bold',11); doc.text(r.level, CX, cy+6.6, {align:'center'});
    font('PoppinsMed','normal',7.4); doc.text(LN[r.level] || '', CX, cy+10.6, {align:'center'});

    /* Level description */
    ink(BRAND.text); font('Poppins','normal',10.2);
    var descTxt = r.pdfDesc || r.desc || '';
    if(S && rawFirst !== first){ descTxt = descTxt.split(rawFirst).join(First); }
    var desc = doc.splitTextToSize(descTxt, 150);
    doc.text(desc, CX, 164 + dy, {align:'center', lineHeightFactor:1.55});
    var yAfter = 164 + dy + desc.length*5.6;

    /* CEFR scale */
    var y0 = Math.max(yAfter + 4, 181 + dy), gap = 2.5, total = 160, pillW = (total - gap*(LV.length-1))/LV.length, x0 = CX - total/2;
    ink(BRAND.navy); font('Poppins','bold',8.2); spaced('CEFR LEVEL', x0, y0, 0.7);
    LV.forEach(function(L, k){
      var x = x0 + k*(pillW+gap), y = y0 + 3.5, on = (L === r.level), past = LV.indexOf(L) < LV.indexOf(r.level);
      fill(on ? BRAND.red : (past ? [214,221,240] : BRAND.soft)); doc.roundedRect(x, y, pillW, 11, 2.2, 2.2, 'F');
      ink(on ? [255,255,255] : (past ? BRAND.navy : BRAND.grey));
      font('Poppins','bold',11); doc.text(L, x+pillW/2, y+5.6, {align:'center'});
      font('Poppins','normal',6.4); doc.text(LN[L], x+pillW/2, y+9.1, {align:'center'});
    });

    /* Skill breakdown: CEFR level per skill + score bar */
    var ys = y0 + 24.5;
    ink(BRAND.navy); font('Poppins','bold',8.2); spaced('SKILL BREAKDOWN', x0, ys, 0.7);
    (r.skills||[]).forEach(function(s, k){
      var y = ys + 6 + k*7.6, bx = x0 + 58, bw = total - 58 - 16;
      ink(BRAND.text); font('PoppinsMed','normal',9.2); doc.text(s.label, x0, y+2.4);
      fill(BRAND.navy); doc.roundedRect(x0+44, y-1.1, 11, 5, 1.2, 1.2, 'F');
      ink([255,255,255]); font('Poppins','bold',7.6); doc.text(s.level || '', x0+49.5, y+2.3, {align:'center'});
      fill(BRAND.line); doc.roundedRect(bx, y, bw, 3, 1.5, 1.5, 'F');
      var fw = Math.max(3, bw * Math.min(100, s.pct)/100);
      fill(mix(BRAND.blue, BRAND.navy, 0.55*k/Math.max(1, r.skills.length-1))); doc.roundedRect(bx, y, fw, 3, 1.5, 1.5, 'F');
      ink(BRAND.navy); font('Poppins','bold',9.2); doc.text(String(s.pct), x0 + total, y+2.6, {align:'right'});
    });

    /* Next step box */
    var bh = S ? 24 : 20;
    var yb = Math.min(ys + 9 + (r.skills||[]).length*7.6 + 3, S ? 245 : 249);
    fill(BRAND.soft); doc.roundedRect(x0, yb, total, bh, 3, 3, 'F');
    fill(BRAND.red); doc.roundedRect(x0, yb, 1.6, bh, 0.8, 0.8, 'F');
    ink(BRAND.navy); font('Poppins','bold',10.5);
    if(S){
      doc.text(r.isDemo ? 'Next step: take the full ' + (S.test || 'Placement Test for Schools') : 'Next step: book a place in a ' + S.group, x0+7, yb+7.4);
      ink(BRAND.text); font('Poppins','normal',8.8);
      if(r.isDemo){
        doc.text('This demo gives an indicative level only. The full ' + S.band + ' test (' + S.fullMinutes + ' minutes) gives', x0+7, yb+12.6);
        doc.text((V3 ? 'a full CEFR placement level and a detailed report for parents.' : 'an official CEFR result and a detailed report for parents.'), x0+7, yb+16.8);
      } else {
        doc.text('Send this PDF to us on WhatsApp (' + BRAND.phoneDisplay + ') and our team will match', x0+7, yb+12.6);
        doc.text(first + ' with the right group, teacher and timetable. Full details on page 2.', x0+7, yb+16.8);
      }
      ink(BRAND.grey); font('PoppinsMed','normal',8.2);
      doc.text('Cambridge English reference: ' + S.cambridge, x0+7, yb+21.2);
    } else {
    doc.text(r.isDemo ? 'Next step: take the ' + (V3 ? '70' : '60') + '-minute General English Placement Test' : 'Next step: book your ' + r.level + ' class', x0+7, yb+7.4);
    ink(BRAND.text); font('Poppins','normal',8.8);
    if(r.isDemo){
      doc.text('This demo gives an indicative level only. The full General English test gives your', x0+7, yb+12.6);
      doc.text((V3 ? 'full CEFR placement level and a detailed skills report.' : 'official CEFR result and a detailed skills report.'), x0+7, yb+16.8);
    } else {
      doc.text('Send this PDF to us on WhatsApp (' + BRAND.phoneDisplay + ') and our team will', x0+7, yb+12.6);
      doc.text('match you with the right teacher and timetable. Full details on page 2.', x0+7, yb+16.8);
    }
    }

    /* Footer */
    ink(BRAND.grey); font('Poppins','normal',8);
    doc.text(r.isDemo ? 'DEMO RESULT \u2014 indicative only. This is not an official placement or a certificate of English proficiency.'
                      : V3 ? 'Estimated EOF placement level, linked to the CEFR. It is not an official CEFR certificate or qualification.'
                      : (S ? 'Official EOF placement result for schools, aligned to the CEFR. It is not a certificate of English proficiency.'
                           : 'Official EOF placement result, aligned to the CEFR. It is not a certificate of English proficiency.'), CX, 273.8, {align:'center'});
    function footer(){
      fill(BRAND.navy); doc.rect(0, 278, W, 19, 'F');
      ink([255,255,255]); font('PoppinsMed','normal',9.2);
      doc.text(BRAND.site + '   \u2022   ' + BRAND.email + '   \u2022   ' + BRAND.phoneDisplay, 14, 288.6);
      doc.link(14, 285.2, doc.getTextWidth(BRAND.site), 4.4, {url: BRAND.url});
      ink([200,208,228]); font('Poppins','normal',7.4);
      doc.text(fmtDate(now), W-14, 286, {align:'right'});
      doc.text('ID ' + id, W-14, 290.5, {align:'right'});
    }
    footer();

    /* DEMO watermark and stamp */
    if(r.isDemo){
      alpha(0.07); ink(BRAND.red); font('Poppins','bold',120);
      doc.text('DEMO', CX, 200, {align:'center', angle:30}); alpha(1);
      fill(BRAND.red); doc.roundedRect(W-48, 12, 34, 11, 2.5, 2.5, 'F');
      ink([255,255,255]); font('Poppins','bold',10); spaced('DEMO', W-31, 19.6, 1.2, 'center');
    }

    /* ---------- Page 2: detailed report (Full test only) ---------- */
    if(!r.isDemo){
      doc.addPage();
      fill(BRAND.navy); doc.rect(0, 0, W, 30, 'F'); fill(BRAND.red); doc.rect(0, 30, W, 1.2, 'F');
      fill([255,255,255]); doc.circle(24, 15, 9.5, 'F'); if(logo){ doc.addImage(logo, 'PNG', 15.5, 6.5, 17, 17); }
      ink([255,255,255]); font('Poppins','bold',14); doc.text('Detailed Placement Report', 40, 14);
      ink([200,208,228]); font('Poppins','normal',8.6); doc.text((textName || '') + (S && S.grade ? '   \u2022   Grade ' + S.grade : '') + '   \u2022   ' + r.level + ' ' + (LN[r.level]||'') + '   \u2022   ' + r.pct + '/100', 40, 21);

      var X = 18, TW = W - 36, y = 44;
      function h2(t){ ink(BRAND.red); font('Poppins','bold',8.4); spaced(t.toUpperCase(), X, y, 0.8); y += 5; }

      /* results table */
      h2('Results by skill');
      var cols = [X, X+70, X+100, X+130];
      fill(BRAND.soft); doc.roundedRect(X, y, TW, 8, 1.5, 1.5, 'F');
      ink(BRAND.grey); font('Poppins','bold',7.6);
      ['Skill','CEFR level','EOF score','Correct answers'].forEach(function(t,i){ doc.text(t, cols[i]+3, y+5.3); });
      y += 8;
      var rows = (r.skills||[]).concat([{ label:'Overall', level:r.level, pct:r.pct, correct:r.correct, total:r.total, overall:true }]);
      rows.forEach(function(s){
        if(s.overall){ fill([232,237,250]); doc.rect(X, y, TW, 9, 'F'); }
        ink(BRAND.navy); font(s.overall ? 'Poppins' : 'PoppinsMed', s.overall ? 'bold' : 'normal', 9.4);
        doc.text(s.label, cols[0]+3, y+6);
        fill(s.overall ? BRAND.red : BRAND.navy); doc.roundedRect(cols[1]+3, y+1.8, 13, 5.4, 1.3, 1.3, 'F');
        ink([255,255,255]); font('Poppins','bold',8); doc.text(s.level, cols[1]+9.5, y+5.6, {align:'center'});
        ink(BRAND.navy); font('Poppins','bold',9.4); doc.text(s.pct + ' / 100', cols[2]+3, y+6);
        ink(BRAND.text); font('Poppins','normal',9.4); doc.text(s.correct!=null ? s.correct + ' of ' + (s.total!=null ? s.total : '') : '\u2014', cols[3]+3, y+6);
        pen(BRAND.line); doc.setLineWidth(0.3); doc.line(X, y+9, X+TW, y+9);
        y += 9;
      });
      y += 8;

      /* can-do statements */
      h2((S ? 'What ' + first + ' can do at ' : 'What you can do at ') + r.level + ' (' + (LN[r.level]||'') + ')');
      ((S ? S.canDo : CAN_DO[r.level])||[]).forEach(function(t){
        fill(BRAND.red); doc.circle(X+1.6, y+1.6, 1, 'F');
        ink(BRAND.text); font('Poppins','normal',9.4);
        var lines = doc.splitTextToSize(t, TW-8); doc.text(lines, X+6, y+2.8, {lineHeightFactor:1.45}); y += lines.length*4.9 + 2;
      });
      y += 5;

      /* study focus */
      h2('Your study focus');
      var sorted = (r.skills||[]).slice().sort(function(a,b){ return a.pct - b.pct; });
      var weak = sorted[0], strong = sorted[sorted.length-1];
      var focus = [];
      if(S){
        if(strong && weak && strong.pct - weak.pct >= 8){
          focus.push(First + '\u2019s strongest area is ' + strong.label.toLowerCase() + ' (' + strong.level + '). The priority should be ' + weak.label.toLowerCase() + ' (' + weak.level + ').');
        } else {
          focus.push(First + '\u2019s skills are well balanced, so ' + first + ' is ready to move on across all areas of a ' + r.level + ' course.');
        }
        if(weak && S.tips) focus.push(S.tips[weak.key] || '');
        focus.push(V3 ? 'Speaking and writing are not part of this online test, so this level describes grammar, vocabulary, reading and listening.' : 'Speaking and writing are not part of this online test. The teacher will check them in the first lesson and confirm the group.');
      } else {
      if(strong && weak && strong.pct - weak.pct >= 8){
        focus.push('Your strongest area is ' + strong.label.toLowerCase() + ' (' + strong.level + '). Your priority should be ' + weak.label.toLowerCase() + ' (' + weak.level + ').');
      } else {
        focus.push('Your skills are well balanced, so you are ready to move on across all areas of your ' + r.level + ' course.');
      }
      if(weak) focus.push(TIPS[weak.key] || '');
      focus.push(V3 ? 'Speaking and writing are not part of this online test, so this level describes your grammar, vocabulary, reading and listening.' : 'Speaking and writing are not part of this online test. Your teacher will check them in your first lesson and confirm your class.');
      }
      focus.forEach(function(t){
        if(!t) return;
        fill(BRAND.navy); doc.circle(X+1.6, y+1.6, 1, 'F');
        ink(BRAND.text); font('Poppins','normal',9.4);
        var lines = doc.splitTextToSize(t, TW-8); doc.text(lines, X+6, y+2.8, {lineHeightFactor:1.45}); y += lines.length*4.9 + 2;
      });
      y += 5;

      /* score bands */
      h2('How to read your score');
      var BANDS = (S && S.bands) || r.bands || [['A1','0\u201319'],['A2','20\u201339'],['B1','40\u201359'],['B2','60\u201379'],['C1','80\u2013100']];
      var bw2 = TW/BANDS.length;
      BANDS.forEach(function(bd, k){
        var bx = X + k*bw2, on = bd[0] === r.level;
        fill(on ? BRAND.red : BRAND.soft); doc.roundedRect(bx+1, y, bw2-2, 15, 2, 2, 'F');
        ink(on ? [255,255,255] : BRAND.navy); font('Poppins','bold',10); doc.text(bd[0] + '  ' + bd[1], bx + bw2/2, y+6.3, {align:'center'});
        ink(on ? [255,255,255] : BRAND.grey); font('Poppins','normal',7); doc.text(LN[bd[0]] || '', bx + bw2/2, y+11.2, {align:'center'});
      });
      y += 22;

      /* test details */
      h2('Test details');
      var det = [
        ['Test', S ? S.testDesc : 'General English Placement Test (' + (r.testMinutes || 60) + ' minutes): grammar, reading, listening'],
        ['Date', fmtDate(now)],
        ['Time taken', (r.minutes||'\u2014') + (r.minutes === 1 ? ' minute' : ' minutes') + (r.timedOut ? ' (time limit reached)' : '')],
        ['Questions answered', (r.answered!=null ? r.answered : '\u2014') + ' of ' + (r.total!=null ? r.total : '\u2014')],
        ['Result ID', id]
      ];
      if(S && S.parent){ det.splice(2, 0, ['Parent', S.parent]); }
      det.forEach(function(d){
        ink(BRAND.grey); font('Poppins','normal',8.6); doc.text(d[0], X, y+3);
        ink(BRAND.navy); font('PoppinsMed','normal',8.6); doc.text(d[1], X+42, y+3);
        y += 6;
      });
      y += 3;
      ink(BRAND.grey); font('Poppins','normal',7.4);
      doc.text(doc.splitTextToSize(V3 ? 'How this test is scored: every question is linked to a CEFR level, and a statistical model that corrects for lucky guesses analyses all your answers together. To be placed at a level, a student must also answer more than half of the questions at that level correctly. Unanswered questions count as wrong.' : 'How this test is scored: every question is linked to a CEFR level, and your answers are analysed together with a statistical model that corrects for lucky guesses. Your level reflects the pattern of all your answers, not just your total number of correct answers.', TW), X, y+2, {lineHeightFactor:1.45});
      footer();
    }

    var pre = S ? ((S.band === 'School' ? 'EOF-School-Placement' : 'EOF-Schools-' + S.band) + (r.isDemo ? '-DEMO-Result-' : '-Result-')) : (r.isDemo ? 'EOF-DEMO-Result-' : 'EOF-Result-');
    return { doc:doc, id:id, fileName: pre + safeFile(name) + '-' + r.level + '.pdf' };
  }

  /* ---------- Results page UI ---------- */
  var state = { blob:null, file:null, fileName:'', result:null, ready:null };

  function waText(r, attached){
    var lines = (r.skills||[]).map(function(s){ return s.label + ': ' + s.pct + '%'; }).join('\n');
    var LN = r.levelNames || LEVEL_FULL, S = r.school;
    var t = S
      ? 'Hi English Online Forum! ' + r.name + ' has just taken the ' + r.testLabel + ' on your website.\n\nStudent: ' + r.name + (S.grade ? ' (Grade ' + S.grade + ')' : '') + (S.parent ? '\nParent: ' + S.parent : '') + '\nResult: ' + r.level + ' ' + (LN[r.level]||'') + ' (' + r.pct + '%)\n' + lines
      : 'Hi English Online Forum! I just took the ' + r.testLabel + ' on your website.\n\nName: ' + r.name + '\nResult: ' + r.level + ' ' + (LEVEL_FULL[r.level]||'') + ' (' + r.pct + '%)\n' + lines;
    if(r.contact){ t += '\nContact: ' + r.contact; }
    if(S){ t += attached ? '\n\nThe result PDF is attached. We would like to book a class.' : '\n\nWe would like to book a class.'; }
    else { t += attached ? '\n\nMy result PDF is attached. I would like to book my class.' : '\n\nI would like to book my class.'; }
    return t;
  }

  function download(){
    if(!state.blob) return;
    var a = document.createElement('a'); a.href = URL.createObjectURL(state.blob); a.download = state.fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }

  function setHint(html){ var h = document.getElementById('eofPdfHint'); if(h){ h.innerHTML = html; } }

  function send(e){
    if(e){ e.preventDefault(); }
    var r = state.result; if(!r) return;
    if(!state.blob && state.ready){ state.ready.then(function(){ if(state.blob){ send(); } }); return; }
    var waUrl = 'https://wa.me/' + BRAND.whatsapp + '?text=';
    var canShareFile = state.file && navigator.canShare && navigator.canShare({ files:[state.file] });
    if(canShareFile && isMobile()){
      navigator.share({ files:[state.file], title: r.school ? 'English Online Forum \u2014 ' + r.testLabel + ' result' : 'My English Online Forum result', text: waText(r, true) })
        .then(function(){ setHint('<i class="fa-solid fa-circle-check"></i> Sent! Our team will reply on WhatsApp to book your class.'); })
        .catch(function(err){ if(err && err.name === 'AbortError') return; download(); window.open(waUrl + encodeURIComponent(waText(r,true)), '_blank'); });
      return;
    }
    // Computers (and phones without file sharing): save the PDF, then open the school's WhatsApp chat.
    download();
    window.open(waUrl + encodeURIComponent(waText(r, true)), '_blank');
    setHint('<i class="fa-solid fa-circle-info"></i> Your PDF has been downloaded. In the WhatsApp chat that just opened, tap the <b>paperclip</b>, choose <b>' + state.fileName + '</b> and press send.');
  }

  function mountUI(r){
    var host = document.getElementById('eofPdfPrompt');
    if(!host) return;
    host.hidden = false;
    document.getElementById('eofPdfName').textContent = 'Preparing your result PDF\u2026';
    document.getElementById('eofPdfMeta').textContent = r.testLabel + ' \u2022 ' + r.level + ' ' + ((r.levelNames || LEVEL_FULL)[r.level]||'') + (r.isDemo ? ' \u2022 demo' : '');
    setHint(isMobile()
      ? '<i class="fa-brands fa-whatsapp"></i> Tap <b>Send PDF on WhatsApp</b>, choose WhatsApp, then pick <b>English Online Forum</b> (' + BRAND.phoneDisplay + ').'
      : '<i class="fa-solid fa-circle-info"></i> We\u2019ll download your PDF and open our WhatsApp chat so you can attach it.');
    var sendBtn = document.getElementById('eofPdfSend'), dlBtn = document.getElementById('eofPdfDownload');
    sendBtn.onclick = send;
    dlBtn.onclick = function(e){   // opens the PDF in a new tab; the student chooses there whether to download it
      e.preventDefault();
      window.EOFPdfView.open(state.ready.then(function(){ if(!state.blob) throw new Error('no PDF'); return { blob:state.blob, fileName:state.fileName }; })).catch(function(){});
    };
    sendBtn.href = 'https://wa.me/' + BRAND.whatsapp + '?text=' + encodeURIComponent(waText(r, false));
  }

  /* ---------- Save every result so the school can open the PDF later ----------
     - placementTests/{id}: every finished test (logged in or not) — the admin's "Placement tests" tab.
     - students/{sid}/results: if a student is logged in on this device, also saved to her account.
     The full result object is stored, so the admin rebuilds exactly the same PDF (same date and Result ID). */
  function clean(r){
    var keep = ['name','contact','testType','testLabel','isDemo','level','pct','theta','desc','pdfDesc','skills','answered','total','correct','minutes','timedOut','school','levels','levelNames','bands','version','items','testMinutes','idPrefix','resultId','issuedOn'];
    var o = {}; keep.forEach(function(k){ if(r[k] !== undefined && r[k] !== null) o[k] = r[k]; });
    o.name = String(o.name || 'Student').slice(0, 120); if(o.contact) o.contact = String(o.contact).slice(0, 200);
    return JSON.parse(JSON.stringify(o));
  }
  function saveToPortal(r){
    import('/eof-portal.js?v=8').then(async function(m){
      var u = await m.currentUser();
      if(u && await m.isAdmin(u)) return;                      // the school testing its own test
      var pdf = clean(r), sid = null, date = m.isoDate();
      if(!u){ var th = document.getElementById('eofPdfHint'); if(th){ th.insertAdjacentHTML('beforeend', '<br><i class="fa-solid fa-circle-info"></i> Already an EOF student? <a href="eof-login.html">Log in</a> before your next test and your result PDF is kept in your account.'); } }
      if(u){
        var q = await m.getDocs(m.query(m.collection(m.db, 'students'), m.where('authUid', '==', u.uid), m.where('portalBlocked', '==', false), m.limit(1))).catch(function(){ return { empty:true }; });
        if(!q.empty){
          var ref = q.docs[0].ref, skills = {}; sid = ref.id;
          (r.skills||[]).forEach(function(s){ if(s.key){ skills[s.key] = s.pct; } });
          var title = r.isDemo ? 'Demo test (indicative)' : (r.testLabel || 'Online placement test');
          await m.setDoc(m.doc(m.collection(m.db, 'students', ref.id, 'results')), {
            type:'Placement test', title:title, date:date, scale:'percent', max:null, overall:r.pct, skills:skills,
            level:r.level, outcome:'', comment:'', source:'online-test',
            details:{ answered:r.answered, total:r.total, correct:r.correct, minutes:r.minutes, isDemo:!!r.isDemo },
            pdf:pdf, createdAt:m.serverTimestamp(), createdBy:u.email || ''
          });
          await m.updateDoc(ref, { lastResult:{ type:'Placement test', title:title, date:date, overall:r.pct, scale:'percent', max:null, level:r.level } });
          var h = document.getElementById('eofPdfHint');
          if(h){ h.insertAdjacentHTML('beforeend', '<br><i class="fa-solid fa-circle-check"></i> Saved to your <a href="eof-account.html">student account</a>.'); }
        }
      }
      await m.setDoc(m.doc(m.db, 'placementTests', r.resultId), {
        r:pdf, date:date, studentId:sid, authUid:u ? u.uid : null, email:u ? (u.email || null) : null, createdAt:m.serverTimestamp()
      }).catch(function(err){ console.warn('EOF result copy skipped', err && err.code); });
    }).catch(function(err){ console.warn('EOF portal save skipped', err); });
  }

  /* ---------- Email the admin: every finished test, with its PDF ----------
     Sent to a Google Apps Script web app on englishonlineforum@gmail.com (_tools/placement-notify/Code.gs),
     which emails the details with the PDF attached. Skipped when the admin is testing; sent once per Result ID. */
  var NOTIFY_URL = 'https://script.google.com/macros/s/AKfycbx_0FOpjdYaT3ohduaCmy0klXW4DIefOXdj4g1yH7Yt9PnsxFk8TGGjc7o91aU_MBc84g/exec';
  function notifyAdmin(r, blob, fileName){
    if(!NOTIFY_URL || !blob) return;
    var key = 'eofNotified:' + r.resultId;
    try{ if(localStorage.getItem(key)) return; }catch(e){}
    var who = import('/eof-portal.js?v=8').then(async function(m){
      var u = await m.currentUser(); if(!u) return { email:null };
      return (await m.isAdmin(u)) ? null : { email:u.email || 'student account' };
    }).catch(function(){ return { email:null }; });
    var b64 = new Promise(function(res, rej){ var fr = new FileReader(); fr.onload = function(){ res(String(fr.result).split(',')[1]); }; fr.onerror = rej; fr.readAsDataURL(blob); });
    Promise.all([who, b64]).then(function(v){
      if(!v[0]) return;                                        // the admin testing the test
      var c = clean(r), body = JSON.stringify({
        resultId:r.resultId, name:c.name, contact:c.contact || '', testLabel:r.testLabel, isDemo:!!r.isDemo, level:r.level, pct:r.pct,
        skills:(r.skills||[]).map(function(s){ return { label:s.label, level:s.level, pct:s.pct, correct:s.correct, total:s.total }; }),
        answered:r.answered, total:r.total, correct:r.correct, minutes:r.minutes, timedOut:!!r.timedOut,
        school:r.school ? { grade:r.school.grade, parent:r.school.parent } : null, loggedIn:v[0].email, page:location.pathname,
        fileName:fileName, pdf:v[1]
      });
      return fetch(NOTIFY_URL, { method:'POST', mode:'no-cors', body:body }).then(function(){ try{ localStorage.setItem(key, '1'); }catch(e){} });
    }).catch(function(err){ console.warn('EOF admin email skipped', err); });
  }

  /* ---------- Staff: rebuild a saved result's PDF ---------- */
  var LEVEL_DESC = {
    A1: 'You can understand and use familiar everyday expressions and very basic phrases. Our Beginner (A1) course will give you a strong foundation.',
    A2: 'You can understand frequently used expressions and handle simple, routine exchanges. Our Elementary (A2) course will build your confidence and vocabulary.',
    B1: 'You can deal with most everyday situations and understand the main points of clear, standard English. Our Intermediate (B1) course will sharpen your fluency and accuracy.',
    B2: 'You can understand the main ideas of complex texts and interact with a good degree of fluency. Our Upper-Intermediate (B2) course will refine your precision and range.',
    C1: 'You can understand demanding, longer texts, recognise implicit meaning and express yourself fluently and flexibly. Our Advanced (C1) course will polish nuance and style.'
  };
  var SKILL_NAMES = [['uoe','Grammar & Vocabulary'],['reading','Reading'],['listening','Listening']];
  function pctLevel(p){ return p >= 80 ? 'C1' : p >= 60 ? 'B2' : p >= 40 ? 'B1' : p >= 20 ? 'A2' : 'A1'; }   // same cut-offs as the test (θ −1.5/−0.5/0.5/1.5)
  // Older results saved before 28 Oct 2026 kept only the scores: rebuild the PDF from them.
  function fromSaved(res, studentName){
    if(res && res.pdf) return res.pdf;
    var d = res.details || {}, skills = SKILL_NAMES.filter(function(k){ return res.skills && res.skills[k[0]] != null; })
      .map(function(k){ var p = res.skills[k[0]]; return { key:k[0], label:k[1], level:pctLevel(p), pct:p }; });
    return { name:studentName || 'Student', testLabel:(res.title && !/^Demo test/.test(res.title)) ? res.title : 'General English Placement Test', isDemo:!!d.isDemo,
      level:res.level, pct:res.overall, skills:skills, answered:d.answered, total:d.total, correct:d.correct, minutes:d.minutes,
      desc:LEVEL_DESC[res.level] || '', issuedOn:res.date ? res.date + 'T12:00:00' : null, rebuilt:true };
  }
  function logoFrom(src){
    return new Promise(function(resolve){
      if(!src){ resolve(null); return; }
      var img = new Image();
      img.onload = function(){ try{ var c = document.createElement('canvas'); c.width = c.height = 360; c.getContext('2d').drawImage(img, 0, 0, 360, 360); resolve(c.toDataURL('image/png')); }catch(e){ resolve(null); } };
      img.onerror = function(){ resolve(null); };
      img.src = src;
    });
  }
  // Builds the PDF and returns { blob, fileName }; the page opens it in a new tab (eof-pdf-view.js).
  function savedPdf(r, logoSrc){
    return Promise.all([libNow(), fontsReady, logoFrom(logoSrc || 'favicon-192.png')]).then(function(v){
      var out = build(r, v[2], v[1]), blob = out.doc.output('blob');
      return { blob:blob, fileName:out.fileName };
    });
  }

  window.EOFResultPDF = {
    build: build, fontsReady: fontsReady, libReady: libReady, fromSaved: fromSaved, savedPdf: savedPdf,
    // Called by the exam page as soon as results are calculated.
    onResult: function(r){
      var issued = new Date();
      r.issuedOn = r.issuedOn || issued.toISOString(); r.resultId = r.resultId || resultId(r, issued);   // same date + ID on every copy of this PDF
      state.result = r;
      mountUI(r);
      saveToPortal(r);
      state.ready = Promise.all([libReady, loadLogo(), fontsReady]).then(function(v){ var logo = v[1];
        var out = build(r, logo, v[2]);
        state.blob = out.doc.output('blob');
        state.fileName = out.fileName;
        try{ state.file = new File([state.blob], out.fileName, { type:'application/pdf' }); }catch(e){ state.file = null; }
        var n = document.getElementById('eofPdfName'); if(n){ n.textContent = out.fileName; }
        var sz = document.getElementById('eofPdfSize'); if(sz){ sz.textContent = Math.max(1, Math.round(state.blob.size/1024)) + ' KB'; }
        var p = document.getElementById('eofPdfPrompt'); if(p){ p.classList.add('ready'); }
        notifyAdmin(r, state.blob, out.fileName);
        if(window.EOFSurvey) window.EOFSurvey.offer(r);          // optional student questionnaire, once the PDF is ready
        return out;
      }).catch(function(err){
        console.error('EOF PDF', err);
        var n = document.getElementById('eofPdfName'); if(n){ n.textContent = 'PDF unavailable \u2014 send your result as a message instead'; }
        state.blob = null;
        document.getElementById('eofPdfSend').onclick = null; // falls back to the plain wa.me text link
      });
      return state.ready;
    }
  };
})();

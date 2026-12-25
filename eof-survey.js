// After a placement test: when the result PDF is ready, offer the optional student questionnaire (eof-questionnaire.html) in a pop-up.
// The student's details travel in sessionStorage, never in the page address. Called from eof-result-pdf.js.
(function(){
  'use strict';
  var T = {
    en:{ h:'Your result PDF is ready', p:'Would you like to answer a few short questions? It takes about three minutes and helps us write feedback that fits you. It’s your choice, and it won’t change your result.', yes:'Answer the questions', no:'Not now', later:'Answer the short questionnaire', back:'Back to my result', frame:'Student questionnaire' },
    tr:{ h:'Sonuç PDF’iniz hazır', p:'Birkaç kısa soruyu yanıtlamak ister misiniz? Yaklaşık üç dakika sürer ve size uygun bir geri bildirim hazırlamamıza yardımcı olur. Katılım isteğe bağlıdır ve sonucunuzu değiştirmez.', yes:'Soruları yanıtla', no:'Şimdi değil', later:'Kısa anketi yanıtla', back:'Sonucuma dön', frame:'Öğrenci anketi' },
    ru:{ h:'Ваш результат в PDF готов', p:'Хотите ответить на несколько коротких вопросов? Это займёт около трёх минут и поможет нам подготовить отзыв именно для вас. Это по желанию и не повлияет на ваш результат.', yes:'Ответить на вопросы', no:'Не сейчас', later:'Ответить на короткие вопросы', back:'Вернуться к результату', frame:'Анкета ученика' }
  };
  function lang(){ var l = 'en'; try { l = localStorage.getItem('eof_lang') || window.EOF_LANG || 'en'; } catch (e) {} return T[l] ? l : 'en'; }
  var CSS = '.eofs{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(13,24,54,.62)}' +
    '.eofs-box{width:100%;max-width:480px;max-height:100%;overflow:auto;background:#fff;border-radius:20px;padding:32px 30px 28px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.35);font-family:Poppins,Arial,sans-serif;color:#232b3d}' +
    '.eofs-box img{display:block;width:76px;height:76px;margin:0 auto}.eofs-box h2{font:600 27px/1.2 Fraunces,Georgia,serif;color:#16264d;margin:14px 0 10px}.eofs-box p{font-size:15.5px;line-height:1.6;margin:0 0 22px}' +
    '.eofs button{font:600 15.5px Poppins,Arial,sans-serif;border-radius:999px;min-height:48px;padding:12px 26px;cursor:pointer;border:0}.eofs button:focus-visible,.eofs-later:focus-visible{outline:3px solid #8fa5e0;outline-offset:2px}' +
    '.eofs-yes{background:#d5342a;color:#fff}.eofs-yes:hover{background:#b92b22}.eofs-no{background:#eef1f8;color:#16264d}.eofs-act{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}' +
    '.eofs-full{padding:0;align-items:stretch;flex-direction:column;background:#f4f6fa}.eofs-bar{background:#16264d;padding:8px 14px;text-align:right}.eofs-bar button{background:#fff;color:#16264d;min-height:44px;padding:8px 20px}.eofs-full iframe{flex:1;width:100%;border:0}' +
    '.eofs-later{display:inline-block;margin:16px auto 0;font:600 15px Poppins,Arial,sans-serif;color:#3a57ab;background:none;border:0;text-decoration:underline;cursor:pointer;min-height:44px}@media(max-width:480px){.eofs-act button{width:100%}}';
  var box = null, prev = null, L = null, finished = false;
  function close(){ if(box){ box.remove(); box = null; } document.documentElement.style.overflow = ''; if(prev && prev.focus) prev.focus({ preventScroll:true }); if(!finished) later(); }
  function shell(cls){ if(box) box.remove(); box = document.createElement('div'); box.className = 'eofs ' + (cls || ''); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.appendChild(box); document.documentElement.style.overflow = 'hidden'; return box; }
  function trap(e){ if(!box) return; if(e.key === 'Escape'){ close(); return; } if(e.key !== 'Tab') return; var f = box.querySelectorAll('button,iframe'); if(!f.length) return; var a = f[0], z = f[f.length-1]; if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); } }
  function later(){   // the student can still change her mind on the results page
    if(document.querySelector('.eofs-later')) return; var host = document.getElementById('eofPdfPrompt'); if(!host) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'eofs-later'; b.textContent = L.later; b.onclick = function(){ prev = b; start(); }; host.insertAdjacentElement('afterend', b);
  }
  function start(){
    var s = shell('eofs-full'); s.setAttribute('aria-label', L.frame);
    s.innerHTML = '<div class="eofs-bar"><button type="button"></button></div><iframe></iframe>';
    var b = s.querySelector('button'), f = s.querySelector('iframe'); b.textContent = L.back; b.onclick = close; f.title = L.frame; f.src = 'eof-questionnaire.html'; f.focus();
  }
  window.EOFSurvey = {
    offer: function(r){
      L = T[lang()];
      try { sessionStorage.setItem('eofSurvey', JSON.stringify({ name:r.name === 'Student' ? '' : r.name, contact:r.contact || '', testLabel:r.testLabel, level:r.level, pct:r.pct, grade:r.school ? r.school.grade : '', resultId:r.resultId })); } catch (e) { return; }
      if(!document.getElementById('eofs-css')){ var c = document.createElement('style'); c.id = 'eofs-css'; c.textContent = CSS; document.head.appendChild(c); }
      document.addEventListener('keydown', trap);
      window.addEventListener('message', function(e){ if(e.origin === location.origin && e.data === 'eof-survey-done'){ finished = true; try { sessionStorage.removeItem('eofSurvey'); } catch (x) {} var l = document.querySelector('.eofs-later'); if(l) l.remove(); } });
      setTimeout(function(){   // a moment to see the result first
        prev = document.activeElement; var s = shell(); s.setAttribute('aria-labelledby', 'eofs-h');
        s.innerHTML = '<div class="eofs-box"><img src="assets/img/eof-logo.png" alt=""><h2 id="eofs-h"></h2><p></p><div class="eofs-act"><button type="button" class="eofs-yes"></button><button type="button" class="eofs-no"></button></div></div>';
        s.querySelector('h2').textContent = L.h; s.querySelector('p').textContent = L.p; var y = s.querySelector('.eofs-yes'), n = s.querySelector('.eofs-no'); y.textContent = L.yes; n.textContent = L.no; y.onclick = start; n.onclick = close; y.focus({ preventScroll:true });
      }, 1800);
    }
  };
})();

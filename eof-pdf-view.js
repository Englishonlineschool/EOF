// Opens a result PDF in a new tab (eof-pdf-view.html) instead of downloading it. The reader decides whether to download.
// Call EOFPdfView.open(job) directly in a click handler; job is a promise of { blob, fileName }.
(function(){
  'use strict';
  function download(f){
    var a = document.createElement('a'); a.href = URL.createObjectURL(f.blob); a.download = f.fileName;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
  }
  window.EOFPdfView = {
    open: function(job){
      job = Promise.resolve(job);
      var w = window.open('eof-pdf-view.html', '_blank');
      if(!w) return job.then(function(f){ download(f); return { opened:false, fileName:f.fileName }; });   // new tabs blocked by the browser or app
      window.addEventListener('message', function(e){
        if(e.source !== w || e.origin !== location.origin || e.data !== 'eof-pdf-ready') return;
        job.then(function(f){ w.postMessage({ pdf:f.blob, name:f.fileName }, location.origin); },
                 function(){ w.postMessage({ error:true }, location.origin); });
      });
      return job.then(function(f){ return { opened:true, fileName:f.fileName }; });
    }
  };
})();

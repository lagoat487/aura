(function(root){
  'use strict';
  function supported(canvas){return Boolean(canvas?.captureStream&&typeof MediaRecorder==='function');}
  async function download(canvas,frames,render){
    if(!supported(canvas)||frames.length<2)throw Error('Este navegador no puede exportar la jugada.');
    const stream=canvas.captureStream(30),candidates=['video/mp4','video/webm;codecs=vp8','video/webm'];
    const type=candidates.find(mime=>MediaRecorder.isTypeSupported(mime));
    const parts=[];
    let recorder,timeout=0;
    try{
      recorder=new MediaRecorder(stream,type?{mimeType:type,videoBitsPerSecond:2500000}:{});
      const recording=new Promise((resolve,reject)=>{
        recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
        recorder.onerror=()=>reject(Error('No se pudo grabar la jugada.'));
        recorder.onstop=()=>resolve(new Blob(parts,{type:recorder.mimeType||type||'video/webm'}));
        timeout=setTimeout(()=>reject(Error('La grabación tardó demasiado.')),6500);
      });
      recorder.start();
      const duration=3200;
      await Promise.race([recording,new Promise((resolve,reject)=>{
        const start=performance.now();
        function tick(now){
          if(recorder.state!=='recording')return resolve();
          try{
            const index=Math.min(1,(now-start)/duration)*(frames.length-1),from=Math.max(0,Math.floor(index));
            render(frames[from],frames[Math.min(frames.length-1,from+1)],index-from,now);
          }catch(error){return reject(error);}
          if(now-start>=duration)resolve();else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      })]);
      if(recorder.state==='recording')recorder.stop();
      const blob=await recording;
      if(!blob.size)throw Error('No se pudo crear el vídeo.');
      const href=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=href;a.download='AURA-jugada.'+(blob.type.includes('mp4')?'mp4':'webm');
      document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(href),2000);
      return 'Vídeo guardado.';
    }finally{
      clearTimeout(timeout);
      if(recorder?.state==='recording')recorder.stop();
      stream.getTracks().forEach(track=>track.stop());
    }
  }
  root.AuraMatchClip={supported,download};
})(globalThis);

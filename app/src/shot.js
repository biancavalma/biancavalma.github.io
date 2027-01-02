/* Reads the words in a screenshot, on the phone itself: the picture is never sent anywhere.
   The reader (Tesseract, Apache 2.0) is about 6 MB and is loaded only the first time someone picks a screenshot. */
var W=null;
function worker(){if(!W)W=import('tesseract.js').then(function(m){var T=m.default||m,b=location.origin+'/ocr';
    return T.createWorker('eng',1,{workerPath:b+'/worker.min.js',corePath:b,langPath:b,workerBlobURL:false})});
  W.catch(function(){W=null});return W}
/* a sharper, black on white copy: dark screenshots and pale text read much better */
function prep(file){return new Promise(function(ok,no){var u=URL.createObjectURL(file),im=new Image();im.onerror=function(){URL.revokeObjectURL(u);no(new Error('picture'))};
  im.onload=function(){URL.revokeObjectURL(u);var w=im.naturalWidth,h=im.naturalHeight,k=Math.min(2,1400/w);if(h*k>4200)k=4200/h;var c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);
    var x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';x.drawImage(im,0,0,c.width,c.height);
    var d=x.getImageData(0,0,c.width,c.height),p=d.data,s=0,i,g;for(i=0;i<p.length;i+=40)s+=p[i]*.3+p[i+1]*.59+p[i+2]*.11;var dark=s/(p.length/40)<110;
    for(i=0;i<p.length;i+=4){g=p[i]*.3+p[i+1]*.59+p[i+2]*.11;if(dark)g=255-g;g=(g-128)*1.25+128;p[i]=p[i+1]=p[i+2]=g<0?0:g>255?255:g}
    x.putImageData(d,0,0);ok(c)};im.src=u})}
/* a ticket in PDF has its words inside; a scanned one is turned into a picture and read like a screenshot */
async function readPdf(file){
  const [lib, w] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.min.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  lib.GlobalWorkerOptions.workerSrc = w.default;
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  let out = '';
  for (let i = 1; i <= Math.min(3, doc.numPages); i++) { const c = await (await doc.getPage(i)).getTextContent(); out += c.items.map((x) => (x.str || '') + (x.hasEOL ? '\n' : ' ')).join('') + '\n'; }
  if (out.replace(/\s/g, '').length > 40) return out;
  out = '';
  for (let i = 1; i <= Math.min(2, doc.numPages); i++) {
    const pg = await doc.getPage(i), v = pg.getViewport({ scale: 2 }), c = document.createElement('canvas');
    c.width = v.width; c.height = v.height; await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v }).promise;
    const b = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    out += String((await (await worker()).recognize(await prep(b))).data.text || '') + '\n';
  }
  return out;
}
export function readShot(file){if(/pdf/i.test(file.type)||/\.pdf$/i.test(file.name||''))return readPdf(file);return Promise.all([worker(),prep(file)]).then(function(r){return r[0].recognize(r[1])}).then(function(r){return String(r.data.text||'')})}
/* start loading as soon as the page opens, so the wait after picking is short */
export function warmShot(){worker().catch(function(){})}

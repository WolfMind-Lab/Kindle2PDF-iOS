const input=document.getElementById('fileInput'), convertBtn=document.getElementById('convertBtn'), statusEl=document.getElementById('status');
let selectedFile=null,pdfBlob=null,pdfName='libro.pdf',convertible=false;
const kindle=['azw','azw3','kfx','mobi'],supported=['epub','txt','html','htm'];
const extOf=n=>(n.split('.').pop()||'').toLowerCase(), pretty=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('dropzone').addEventListener('dragover',e=>e.preventDefault());
document.getElementById('dropzone').addEventListener('drop',e=>{e.preventDefault();if(e.dataTransfer.files[0])selectFile(e.dataTransfer.files[0]);});
input.addEventListener('change',e=>{if(e.target.files[0])selectFile(e.target.files[0]);});
function row(k,v){return `<div class="analysis-row"><span>${k}</span><strong>${esc(v)}</strong></div>`}
async function inspect(file,ext){
 let sig='Non determinata',note='',ok=false;
 if(ext==='epub'){sig='Contenitore EPUB';note='Il file EPUB sarà controllato e i capitoli XHTML accessibili potranno essere convertiti. La resa grafica può differire dall'originale.';ok=true;}
 else if(['txt','html','htm'].includes(ext)){sig='Documento testuale';note='Il testo accessibile può essere convertito in PDF.';ok=true;}
 else if(ext==='pdf'){sig='PDF già pronto';note='Il file è già in formato PDF: non è necessaria una conversione.';ok=true;}
 else if(kindle.includes(ext)){
  const head=new Uint8Array(await file.slice(0,32).arrayBuffer());
  const ascii=String.fromCharCode(...head.slice(0,16));
  sig=ext.toUpperCase()+' (estensione dichiarata)';
  note='Formato Kindle riconosciuto dall’estensione. L’estensione e l’intestazione non permettono di certificare la presenza o assenza di DRM. Questa versione non decifra, non rimuove protezioni e non converte file Kindle protetti. Per i file senza DRM serve un motore di parsing compatibile dedicato; non è incluso in questa versione.';
  if(ascii.includes('BOOKMOBI'))sig+=' · intestazione MOBI rilevata';
 } else {note='Formato non supportato da questa versione.';}
 return {sig,note,ok};
}
async function selectFile(file){
 selectedFile=file;pdfBlob=null;document.getElementById('result').classList.add('hidden');
 const ext=extOf(file.name);document.getElementById('fileInfo').classList.remove('hidden');
 document.getElementById('fileInfo').innerHTML=`<b>${esc(file.name)}</b><br><span>${ext.toUpperCase()} · ${pretty(file.size)}</span>`;
 document.getElementById('analysis').classList.remove('hidden');statusEl.textContent='Analisi del file in corso…';convertBtn.disabled=true;
 const r=await inspect(file,ext);
 document.getElementById('analysisRows').innerHTML=[row('Formato',r.sig),row('Dimensione',pretty(file.size)),row('Compatibilità',r.ok?'Convertibile in questa versione':kindle.includes(ext)?'Analisi disponibile · conversione non implementata':'Non supportato')].join('');
 document.getElementById('diagnostic').textContent=r.note;convertible=r.ok;convertBtn.disabled=!r.ok;
 statusEl.textContent=r.ok?'Documento pronto.':kindle.includes(ext)?'File Kindle rilevato: diagnostica completata, conversione non disponibile.':'Formato non supportato.';
}
convertBtn.addEventListener('click',async()=>{
 if(!selectedFile)return;convertBtn.disabled=true;statusEl.textContent='Preparazione del PDF…';
 try{
  const ext=extOf(selectedFile.name);if(ext==='pdf'){pdfBlob=selectedFile;}
  else{
   let chapters=[];
   if(ext==='txt')chapters=[{text:await selectedFile.text()}];
   else if(['html','htm'].includes(ext))chapters=[{text:htmlText(await selectedFile.text())}];
   else if(ext==='epub')chapters=await epubText(selectedFile);
   if(!chapters.some(c=>c.text.trim()))throw Error('Non è stato trovato testo convertibile.');
   pdfBlob=makePDF(chapters,selectedFile.name);
  }
  pdfName=selectedFile.name.replace(/\.[^.]+$/,'')+'.pdf';document.getElementById('resultName').textContent=pdfName;document.getElementById('result').classList.remove('hidden');statusEl.textContent='PDF generato sul dispositivo.';
 }catch(e){statusEl.textContent=e.message||'Errore di conversione.';}
 finally{convertBtn.disabled=!convertible;}
});
function htmlText(html){const d=new DOMParser().parseFromString(html,'text/html');d.querySelectorAll('script,style,noscript,svg').forEach(x=>x.remove());return(d.body.innerText||d.body.textContent||'').replace(/\n{3,}/g,'\n\n').trim();}
async function epubText(file){
 if(!window.JSZip)throw Error('Libreria EPUB non caricata: verifica la connessione.');
 const z=await JSZip.loadAsync(file),c=z.file('META-INF/container.xml');if(!c)throw Error('EPUB non valido: container.xml mancante.');
 const cx=new DOMParser().parseFromString(await c.async('text'),'application/xml'),op=cx.getElementsByTagName('rootfile')[0]?.getAttribute('full-path');
 if(!op||!z.file(op))throw Error('Impossibile leggere il pacchetto EPUB.');
 const x=new DOMParser().parseFromString(await z.file(op).async('text'),'application/xml'),base=op.includes('/')?op.slice(0,op.lastIndexOf('/')+1):'',manifest={};
 [...x.getElementsByTagName('item')].forEach(i=>manifest[i.getAttribute('id')]=i.getAttribute('href'));
 const out=[];for(const ref of [...x.getElementsByTagName('itemref')]){const href=manifest[ref.getAttribute('idref')];if(!href)continue;const path=(base+decodeURIComponent(href.split('#')[0])).split('/').reduce((a,p)=>{if(p==='..')a.pop();else if(p&&p!=='.')a.push(p);return a},[]).join('/');const f=z.file(path);if(f){const t=htmlText(await f.async('text'));if(t)out.push({text:t});}}
 return out;
}
function makePDF(chapters,name){
 if(!window.jspdf)throw Error('Libreria PDF non caricata.');
 const {jsPDF}=window.jspdf,fmt=document.getElementById('pageSize').value,doc=new jsPDF({unit:'mm',format:fmt});
 const w=doc.internal.pageSize.getWidth(),h=doc.internal.pageSize.getHeight(),m=18,fs=+document.getElementById('fontSize').value;let y=m;
 if(document.getElementById('includeTitle').checked){doc.setFont('helvetica','bold');doc.setFontSize(18);const t=doc.splitTextToSize(name.replace(/\.[^.]+$/,''),w-2*m);doc.text(t,m,y);y+=t.length*9+8;}
 doc.setFont('helvetica','normal');doc.setFontSize(fs);
 for(const ch of chapters)for(const p of ch.text.split(/\n+/).map(s=>s.trim()).filter(Boolean)){const lines=doc.splitTextToSize(p,w-2*m),lh=fs*.48+1.8;if(y+lines.length*lh>h-m){doc.addPage();y=m;}doc.text(lines,m,y);y+=lines.length*lh+3;}
 return doc.output('blob');
}
document.getElementById('downloadBtn').addEventListener('click',()=>{if(!pdfBlob)return;const u=URL.createObjectURL(pdfBlob),a=document.createElement('a');a.href=u;a.download=pdfName;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000);});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

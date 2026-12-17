const input=document.getElementById('fileInput');
const drop=document.getElementById('dropzone');
const convertBtn=document.getElementById('convertBtn');
const statusEl=document.getElementById('status');
let selectedFile=null, pdfBlob=null, pdfName='documento.pdf';

const supported=['epub','txt','html','htm'];
const kindle=['azw','azw3','kfx','mobi'];
const extOf=n=>(n.split('.').pop()||'').toLowerCase();
const prettyBytes=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;

input.addEventListener('change',e=>{if(e.target.files[0]) selectFile(e.target.files[0]);});
['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor='#635bff';}));
['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.style.borderColor='';}));
drop.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(f)selectFile(f);});

function selectFile(file){
  selectedFile=file;pdfBlob=null;document.getElementById('result').classList.add('hidden');
  const ext=extOf(file.name);
  document.getElementById('fileInfo').classList.remove('hidden');
  document.getElementById('fileInfo').innerHTML=`<strong>${escapeHTML(file.name)}</strong><br><span style="color:#737b8c">${ext.toUpperCase()} · ${prettyBytes(file.size)}</span>`;
  document.getElementById('analysis').classList.remove('hidden');
  const isKindle=kindle.includes(ext);
  const supportedNow=supported.includes(ext);
  document.getElementById('analysisRows').innerHTML=[
    row('Formato',ext.toUpperCase()||'Sconosciuto'),
    row('Dimensione',prettyBytes(file.size)),
    row('Conversione',supportedNow?'Disponibile':isKindle?'Non disponibile per questo formato':'Formato non supportato')
  ].join('');
  document.getElementById('drmNotice').textContent=isKindle
    ? 'Il file ha un’estensione Kindle. L’estensione non consente di stabilire con certezza se sia protetto da DRM. Questa app non rimuove protezioni né estrae chiavi; i file Kindle non sono convertibili in questa versione.'
    : ext==='epub'
      ? 'EPUB è un formato aperto basato su ZIP e contenuti XHTML. La conversione estrae il testo dei capitoli; impaginazione complessa e immagini incorporate potrebbero non essere riprodotte integralmente.'
      : 'La verifica del DRM non è una certificazione tecnica. Converti soltanto documenti che hai il diritto di trasformare.';
  convertBtn.disabled=!supportedNow;
  statusEl.textContent=supportedNow?'Documento pronto per la conversione.':isKindle?'Questo formato Kindle non è supportato dalla versione web.':'Seleziona un file EPUB, TXT o HTML.';
}
function row(k,v){return `<div class="analysis-row"><span>${k}</span><strong>${escapeHTML(v)}</strong></div>`}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

convertBtn.addEventListener('click',async()=>{
  if(!selectedFile)return;
  convertBtn.disabled=true;convertBtn.textContent='Preparazione…';statusEl.textContent='Lettura del documento…';
  try{
    const ext=extOf(selectedFile.name);
    let chapters=[];
    if(ext==='txt') chapters=[{title:selectedFile.name.replace(/\.[^.]+$/,''),text:await selectedFile.text()}];
    else if(ext==='html'||ext==='htm'){
      const html=await selectedFile.text();chapters=[{title:selectedFile.name.replace(/\.[^.]+$/,''),text:htmlToText(html)}];
    }else if(ext==='epub'){
      if(!window.JSZip)throw new Error('Libreria EPUB non caricata. Controlla la connessione e ricarica la pagina.');
      chapters=await readEPUB(selectedFile);
    }else throw new Error('Formato non supportato.');
    if(!chapters.length||!chapters.some(c=>c.text.trim()))throw new Error('Non è stato trovato testo convertibile.');
    statusEl.textContent='Creazione del PDF…';
    pdfBlob=makePDF(chapters,selectedFile.name);
    pdfName=selectedFile.name.replace(/\.[^.]+$/,'')+'.pdf';
    document.getElementById('resultName').textContent=pdfName;
    document.getElementById('result').classList.remove('hidden');
    statusEl.textContent='Conversione completata sul dispositivo.';
  }catch(err){statusEl.textContent=err.message||'Errore durante la conversione.';}
  finally{convertBtn.disabled=!supported.includes(extOf(selectedFile.name));convertBtn.innerHTML='<span>⇩</span> Converti in PDF';}
});

function htmlToText(html){
  const doc=new DOMParser().parseFromString(html,'text/html');
  doc.querySelectorAll('script,style,noscript,svg').forEach(n=>n.remove());
  doc.querySelectorAll('h1,h2,h3,h4,p,div,br,li,blockquote').forEach(n=>{if(n.tagName==='BR')n.replaceWith('\n');else n.append('\n');});
  return (doc.body.innerText||doc.body.textContent||'').replace(/\n{3,}/g,'\n\n').trim();
}
async function readEPUB(file){
  const zip=await JSZip.loadAsync(file);
  const container=zip.file('META-INF/container.xml');
  if(!container)throw new Error('File EPUB non valido: container.xml mancante.');
  const cxml=new DOMParser().parseFromString(await container.async('text'),'application/xml');
  const opfPath=cxml.getElementsByTagName('rootfile')[0]?.getAttribute('full-path');
  if(!opfPath||!zip.file(opfPath))throw new Error('Impossibile individuare il pacchetto EPUB.');
  const opf=DOMParser().parseFromString(await zip.file(opfPath).async('text'),'application/xml');
  const base=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')+1):'';
  const manifest={};
  [...opf.getElementsByTagName('item')].forEach(i=>manifest[i.getAttribute('id')]=i.getAttribute('href'));
  const spine=[...opf.getElementsByTagName('itemref')];
  const title=opf.getElementsByTagName('dc:title')[0]?.textContent?.trim()||file.name;
  const chapters=[];
  for(const item of spine){
    const href=manifest[item.getAttribute('idref')];if(!href)continue;
    const path=normalizePath(base+decodeURIComponent(href.split('#')[0]));
    const entry=zip.file(path);if(!entry)continue;
    const html=await entry.async('text');
    const text=htmlToText(html);
    if(text)chapters.push({title, text});
  }
  return chapters;
}
function normalizePath(p){const a=[];p.split('/').forEach(x=>{if(x==='..')a.pop();else if(x!=='.'&&x)a.push(x)});return a.join('/');}

function makePDF(chapters,sourceName){
  if(!window.jspdf)throw new Error('Libreria PDF non caricata. Controlla la connessione.');
  const {jsPDF}=window.jspdf;
  const sizes={a4:'a4',a5:'a5',letter:'letter'};
  const doc=new jsPDF({unit:'mm',format:sizes[document.getElementById('pageSize').value]||'a4'});
  const margin=18,pageW=doc.internal.pageSize.getWidth(),pageH=doc.internal.pageSize.getHeight();
  const fontSize=Number(document.getElementById('fontSize').value);
  let y=margin, first=true;
  const title=sourceName.replace(/\.[^.]+$/,'');
  if(document.getElementById('includeTitle').checked){
    doc.setFont('helvetica','bold');doc.setFontSize(19);
    const lines=doc.splitTextToSize(title,pageW-margin*2);doc.text(lines,margin,y);y+=lines.length*9+8;
  }
  for(const chapter of chapters){
    const paras=chapter.text.replace(/\r/g,'').split(/\n+/).map(x=>x.trim()).filter(Boolean);
    if(!paras.length)continue;
    doc.setFont('helvetica','normal');doc.setFontSize(fontSize);
    for(const para of paras){
      const lines=doc.splitTextToSize(para,pageW-margin*2);
      const lineH=fontSize*0.48+1.8;
      if(y+lines.length*lineH>pageH-margin){doc.addPage();y=margin;}
      doc.text(lines,margin,y);y+=lines.length*lineH+3;
    }
    y+=4;
  }
  return doc.output('blob');
}
document.getElementById('downloadBtn').addEventListener('click',()=>{
  if(!pdfBlob)return;
  const url=URL.createObjectURL(pdfBlob);const a=document.createElement('a');a.href=url;a.download=pdfName;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

# Kindle2PDF Web

Versione web/PWA per GitHub Pages, progettata per Safari su iPhone.

## Pubblicazione su GitHub Pages
1. Estrai questo archivio.
2. Carica **il contenuto** della cartella nella root del repository `Kindle2PDF-iOS` (non la cartella contenitore).
3. Sovrascrivi/aggiungi `index.html`, `app.js`, `style.css`, `manifest.webmanifest`, `icon.svg` e `sw.js`.
4. In GitHub: Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
5. Apri `https://wolfmind-lab.github.io/Kindle2PDF-iOS/` in Safari.

## Installazione su iPhone
Apri il sito in Safari → Condividi → Aggiungi alla schermata Home.

## Formati in questa versione
- EPUB: estrae i capitoli XHTML e il testo; immagini, layout avanzato e stili complessi non sono conservati in modo fedele.
- TXT, HTML: conversione del testo in PDF.
- AZW, AZW3, KFX, MOBI: riconosciuti e segnalati ma non convertiti.
- DRM: nessuna rimozione, estrazione di chiavi o aggiramento delle protezioni.

## Note
La libreria JSZip e jsPDF viene caricata da CDN, quindi la conversione richiede una connessione internet al primo caricamento. I file selezionati restano nel browser e non vengono caricati su un server.

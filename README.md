# Kindle2PDF iOS

App iOS nativa in SwiftUI per importare documenti, analizzarne il formato e convertire localmente i formati compatibili in PDF.

## Stato MVP
- Importazione tramite il selettore File di iOS.
- Analisi di estensione, dimensione e compatibilità.
- Conversione locale di TXT, RTF, HTML e immagini in PDF.
- Importazione/esportazione PDF.
- Condivisione del PDF tramite il foglio di condivisione iOS.
- Diagnostica informativa per AZW, AZW3, KFX e MOBI: non determina con certezza la presenza di DRM e non rimuove protezioni.
- EPUB e formati Kindle non sono ancora convertiti in questa prima build.

## Requisiti
- Mac con Xcode 16 o successivo.
- iOS 17 o successivo.
- Nessun server o account esterno richiesto.

## Apertura
Apri `Kindle2PDF.xcodeproj` con Xcode, seleziona un simulatore o un iPhone collegato, imposta un Bundle Identifier univoco nella sezione Signing & Capabilities e premi Run.

## Struttura
- `Kindle2PDF/ContentView.swift`: interfaccia SwiftUI.
- `Kindle2PDF/ConverterViewModel.swift`: stato e importazione.
- `Kindle2PDF/DocumentAnalyzer.swift`: analisi del formato e diagnostica.
- `Kindle2PDF/PDFConverter.swift`: conversione locale in PDF.
- `Kindle2PDF/ShareSheet.swift`: esportazione/condivisione.
- `Kindle2PDFTests/`: test iniziali.

## Limiti tecnici e DRM
Il formato e l'estensione non bastano a dimostrare se un ebook sia protetto. L'app non rimuove DRM, non estrae chiavi e non aggira controlli di accesso. Per i libri Kindle protetti, usa le opzioni ufficiali di esportazione o accessibilità offerte dall'editore/piattaforma. Il progetto può essere esteso con parser per formati aperti e test su documenti per cui si dispone dei diritti di conversione.

## Privacy
L'elaborazione avviene sul dispositivo. I documenti non vengono caricati su servizi remoti.

import Foundation

enum DocumentAnalyzer {
    static func analyze(_ file: ImportedDocument) -> AnalysisReport {
        let ext = file.fileExtension
        let supported = ["pdf", "txt", "rtf", "html", "htm", "png", "jpg", "jpeg", "heic"]
        let kindle = ["azw", "azw3", "kfx", "mobi"]

        let support = supported.contains(ext) ? "Supportato" :
            (ext == "epub" ? "EPUB: supporto da implementare" :
             (kindle.contains(ext) ? "Formato Kindle: conversione diretta non implementata" : "Non supportato"))

        let note: String
        if kindle.contains(ext) {
            note = "L'estensione Kindle non permette da sola di stabilire se un file sia protetto da DRM. Questa app non rimuove protezioni né estrae chiavi: registra soltanto formato e compatibilità."
        } else if ext == "epub" {
            note = "EPUB è un contenitore ZIP con contenuti HTML e risorse. Il parser EPUB dedicato sarà aggiunto in una fase successiva."
        } else {
            note = "L'estensione e i metadati non costituiscono una verifica certa della presenza o assenza di DRM."
        }

        return AnalysisReport(
            format: ext.isEmpty ? "Sconosciuto" : ext.uppercased(),
            fileSize: ByteCountFormatter.string(fromByteCount: file.size, countStyle: .file),
            conversionSupport: support,
            protectionNote: note
        )
    }
}

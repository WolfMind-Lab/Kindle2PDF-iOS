import Foundation
import SwiftUI

struct ImportedDocument {
    let url: URL
    let name: String
    let fileExtension: String
    let size: Int64
}

struct AnalysisReport {
    let format: String
    let fileSize: String
    let conversionSupport: String
    let protectionNote: String
}

@MainActor
final class ConverterViewModel: ObservableObject {
    @Published var selectedFile: ImportedDocument?
    @Published var analysis: AnalysisReport?
    @Published var outputURL: URL?
    @Published var message: String?
    @Published var isError = false
    @Published var isWorking = false

    func importFile(_ url: URL) {
        let granted = url.startAccessingSecurityScopedResource()
        defer { if granted { url.stopAccessingSecurityScopedResource() } }

        do {
            let values = try url.resourceValues(forKeys: [.fileSizeKey])
            selectedFile = ImportedDocument(
                url: url,
                name: url.lastPathComponent,
                fileExtension: url.pathExtension.lowercased(),
                size: Int64(values.fileSize ?? 0)
            )
            analysis = nil
            outputURL = nil
            message = nil
        } catch {
            setError("Non riesco a leggere le informazioni del file.")
        }
    }

    func analyzeAndConvert() {
        guard let file = selectedFile else { return }
        isWorking = true
        message = nil
        isError = false

        Task {
            defer { isWorking = false }
            do {
                let report = DocumentAnalyzer.analyze(file)
                analysis = report
                let url = try await PDFConverter.convert(file)
                outputURL = url
                message = "PDF creato correttamente."
            } catch {
                message = error.localizedDescription
                isError = true
            }
        }
    }

    func setError(_ text: String) {
        message = text
        isError = true
    }
}

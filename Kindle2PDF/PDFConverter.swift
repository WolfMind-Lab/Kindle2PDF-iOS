import Foundation
import PDFKit
import CoreText
import UIKit

enum ConversionError: LocalizedError {
    case unsupportedFormat(String)
    case unreadableFile
    case emptyDocument

    var errorDescription: String? {
        switch self {
        case .unsupportedFormat(let ext):
            return "Il formato .\(ext) non è ancora convertibile in questa versione. Sono supportati PDF, TXT, RTF, HTML e immagini."
        case .unreadableFile:
            return "Non è stato possibile leggere il documento selezionato."
        case .emptyDocument:
            return "Il documento non contiene testo o immagini convertibili."
        }
    }
}

enum PDFConverter {
    static func convert(_ file: ImportedDocument) async throws -> URL {
        let granted = file.url.startAccessingSecurityScopedResource()
        defer { if granted { file.url.stopAccessingSecurityScopedResource() } }

        let ext = file.fileExtension
        let data = try Data(contentsOf: file.url)
        let output = FileManager.default.temporaryDirectory
            .appendingPathComponent(file.url.deletingPathExtension().lastPathComponent + "-converted.pdf")

        if ext == "pdf" {
            try data.write(to: output, options: .atomic)
            return output
        }

        let pageRect = CGRect(x: 0, y: 0, width: 595, height: 842)
        let renderer = UIGraphicsPDFRenderer(bounds: pageRect)
        let pdfData: Data

        if ["txt", "rtf", "html", "htm"].contains(ext) {
            let attributed: NSAttributedString
            switch ext {
            case "rtf":
                guard let value = try? NSAttributedString(
                    data: data,
                    options: [.documentType: NSAttributedString.DocumentType.rtf],
                    documentAttributes: nil
                ) else { throw ConversionError.unreadableFile }
                attributed = value
            case "html", "htm":
                guard let value = try? NSAttributedString(
                    data: data,
                    options: [.documentType: NSAttributedString.DocumentType.html,
                              .characterEncoding: String.Encoding.utf8.rawValue],
                    documentAttributes: nil
                ) else { throw ConversionError.unreadableFile }
                attributed = value
            default:
                guard let text = String(data: data, encoding: .utf8) ??
                        String(data: data, encoding: .isoLatin1) else {
                    throw ConversionError.unreadableFile
                }
                attributed = NSAttributedString(string: text, attributes: [
                    .font: UIFont.systemFont(ofSize: 12),
                    .foregroundColor: UIColor.darkText
                ])
            }

            guard attributed.length > 0 else { throw ConversionError.emptyDocument }
            pdfData = renderer.pdfData { context in
                let inset: CGFloat = 48
                let textRect = pageRect.insetBy(dx: inset, dy: inset)
                let framesetter = CTFramesetterCreateWithAttributedString(attributed)
                var currentRange = CFRange(location: 0, length: 0)
                repeat {
                    context.beginPage()
                    let path = CGMutablePath()
                    path.addRect(textRect)
                    let frame = CTFramesetterCreateFrame(framesetter, currentRange, path, nil)
                    CTFrameDraw(frame, context.cgContext)
                    let visible = CTFrameGetVisibleStringRange(frame)
                    if visible.length == 0 { break }
                    currentRange.location += visible.length
                    currentRange.length = 0
                } while currentRange.location < attributed.length
            }
        } else if ["png", "jpg", "jpeg", "heic"].contains(ext), let image = UIImage(data: data) {
            pdfData = renderer.pdfData { context in
                context.beginPage()
                let margin: CGFloat = 32
                let target = pageRect.insetBy(dx: margin, dy: margin)
                let size = image.size
                let scale = min(target.width / size.width, target.height / size.height)
                let rect = CGRect(
                    x: target.midX - size.width * scale / 2,
                    y: target.midY - size.height * scale / 2,
                    width: size.width * scale,
                    height: size.height * scale
                )
                image.draw(in: rect)
            }
        } else {
            throw ConversionError.unsupportedFormat(ext.isEmpty ? "sconosciuto" : ext)
        }

        try pdfData.write(to: output, options: .atomic)
        return output
    }
}

import SwiftUI
import UniformTypeIdentifiers

struct ContentView: View {
    @StateObject private var model = ConverterViewModel()
    @State private var showingImporter = false
    @State private var showingShare = false

    var body: some View {
        NavigationStack {
            ZStack {
                Color(.systemGroupedBackground).ignoresSafeArea()
                ScrollView {
                    VStack(spacing: 20) {
                        header
                        importCard
                        if let file = model.selectedFile {
                            fileCard(file)
                        }
                        if let report = model.analysis {
                            analysisCard(report)
                        }
                        if let message = model.message {
                            Label(message, systemImage: model.isError ? "exclamationmark.triangle.fill" : "checkmark.circle.fill")
                                .font(.footnote)
                                .foregroundStyle(model.isError ? .red : .green)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding()
                                .background(.white, in: RoundedRectangle(cornerRadius: 16))
                        }
                        if let url = model.outputURL {
                            Button {
                                showingShare = true
                            } label: {
                                Label("Condividi PDF", systemImage: "square.and.arrow.up")
                                    .frame(maxWidth: .infinity)
                            }
                            .buttonStyle(PrimaryButtonStyle())
                            .sheet(isPresented: $showingShare) {
                                ShareSheet(items: [url])
                                    .presentationDetents([.medium, .large])
                            }
                        }
                        privacyNote
                    }
                    .padding(20)
                }
            }
            .navigationBarHidden(true)
            .fileImporter(
                isPresented: $showingImporter,
                allowedContentTypes: [.item],
                allowsMultipleSelection: false
            ) { result in
                switch result {
                case .success(let urls):
                    if let url = urls.first { model.importFile(url) }
                case .failure(let error):
                    model.setError("Importazione non riuscita: \(error.localizedDescription)")
                }
            }
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Image(systemName: "book.closed.fill")
                    .font(.title2)
                    .foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(LinearGradient(colors: [.indigo, .purple], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 15))
                Spacer()
                Text("iOS EDITION")
                    .font(.caption2.weight(.bold))
                    .tracking(1.2)
                    .foregroundStyle(.indigo)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 7)
                    .background(.indigo.opacity(0.09), in: Capsule())
            }
            Text("Kindle2PDF")
                .font(.largeTitle.bold())
                .foregroundStyle(Color(.label))
            Text("Analizza i tuoi ebook e converti i documenti compatibili in PDF.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var importCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Label("Importa un documento", systemImage: "doc.badge.plus")
                .font(.headline)
            Text("Scegli un file dall'app File, da iCloud Drive o da un'altra posizione.")
                .font(.footnote)
                .foregroundStyle(.secondary)
            Button {
                showingImporter = true
            } label: {
                Label("Seleziona file", systemImage: "folder")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(PrimaryButtonStyle())
        }
        .padding(18)
        .background(.white, in: RoundedRectangle(cornerRadius: 20))
    }

    private func fileCard(_ file: ImportedDocument) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Documento selezionato", systemImage: "doc.text")
                .font(.headline)
            Text(file.name).font(.subheadline.weight(.semibold)).lineLimit(2)
            Text("\(file.fileExtension.uppercased()) • \(ByteCountFormatter.string(fromByteCount: file.size, countStyle: .file))")
                .font(.caption)
                .foregroundStyle(.secondary)
            Button {
                model.analyzeAndConvert()
            } label: {
                if model.isWorking {
                    ProgressView().tint(.white).frame(maxWidth: .infinity)
                } else {
                    Label("Analizza e converti", systemImage: "arrow.triangle.2.circlepath")
                        .frame(maxWidth: .infinity)
                }
            }
            .buttonStyle(PrimaryButtonStyle())
            .disabled(model.isWorking)
        }
        .padding(18)
        .background(.white, in: RoundedRectangle(cornerRadius: 20))
    }

    private func analysisCard(_ report: AnalysisReport) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Label("Analisi tecnica", systemImage: "waveform.path.ecg")
                .font(.headline)
            row("Formato", report.format)
            row("Dimensione", report.fileSize)
            row("Stato conversione", report.conversionSupport)
            Divider()
            Text(report.protectionNote)
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
        .padding(18)
        .background(.white, in: RoundedRectangle(cornerRadius: 20))
    }

    private func row(_ title: String, _ value: String) -> some View {
        HStack(alignment: .top) {
            Text(title).foregroundStyle(.secondary)
            Spacer()
            Text(value).fontWeight(.medium).multilineTextAlignment(.trailing)
        }
        .font(.subheadline)
    }

    private var privacyNote: some View {
        Label("I file vengono elaborati localmente. Kindle2PDF non carica i tuoi libri su un server.", systemImage: "lock.shield")
            .font(.caption)
            .foregroundStyle(.secondary)
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.top, 4)
    }
}

struct PrimaryButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(.white)
            .padding(.vertical, 14)
            .background(configuration.isPressed ? Color.indigo.opacity(0.8) : Color.indigo, in: RoundedRectangle(cornerRadius: 13))
            .scaleEffect(configuration.isPressed ? 0.985 : 1)
    }
}

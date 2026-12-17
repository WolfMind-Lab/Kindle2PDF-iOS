import XCTest
@testable import Kindle2PDF

final class DocumentAnalyzerTests: XCTestCase {
    func testKindleExtensionIsNotClaimedToBeDRMFree() {
        let file = ImportedDocument(
            url: URL(fileURLWithPath: "/tmp/sample.azw3"),
            name: "sample.azw3",
            fileExtension: "azw3",
            size: 1024
        )
        let report = DocumentAnalyzer.analyze(file)
        XCTAssertTrue(report.protectionNote.localizedCaseInsensitiveContains("non permette"))
        XCTAssertTrue(report.conversionSupport.contains("non implementata"))
    }
}

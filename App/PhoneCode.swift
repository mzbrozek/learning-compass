// macOS Core Image generates this QR on the Mac. The text never goes to a QR service.
import Foundation
import CoreImage
import AppKit

func stop(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}
let data = FileHandle.standardInput.readDataToEndOfFile()
guard data.count <= 2200 else { stop("The phone prompt is too long.") }
let context = CIContext(options: [.useSoftwareRenderer: true])
if CommandLine.arguments.contains("--read") {
    let file = URL(fileURLWithPath: CommandLine.arguments.last!)
    guard let img = CIImage(contentsOf: file), let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: context, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh]) else { stop("Missing test image") }
    for case let code as CIQRCodeFeature in detector.features(in: img) {
        print(code.messageString ?? "")
    }
    exit(0)
}
guard let filter = CIFilter(name: "CIQRCodeGenerator") else { stop("QR not supported") }
filter.setValue(data, forKey:"inputMessage")
filter.setValue("L", forKey:"inputCorrectionLevel")
guard let base = filter.outputImage else { stop("QR generation failed") }
let bitmap = base.transformed(by: CGAffineTransform(scaleX: 8, y: 8))
let backdrop = CIImage(color: CIColor.white).cropped(to: bitmap.extent.insetBy(dx: -32, dy: -32))
let image = bitmap.composited(over: backdrop)
guard let png = context.pngRepresentation(of: image, format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB()) else { stop("No PNG") }
FileHandle.standardOutput.write(png)

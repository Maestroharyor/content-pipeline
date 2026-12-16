// The speaker's face box on each image, for keeping over-face graphics off it (scripts/social-cut.js).
// usage: swift scripts/face-box.swift <frame.jpg> [...]
// Output, one line per image: file,x,y,w,h (0..1, top-left origin, the largest face), or file,,,, when none is found.
// The box is Vision's face rectangle (brows to chin); the caller adds room for the hair and the chin.
import Foundation
import Vision
import ImageIO

for path in CommandLine.arguments.dropFirst() {
  let url = URL(fileURLWithPath: path)
  guard let src = CGImageSourceCreateWithURL(url as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
    print("\(path),,,,"); continue
  }
  let req = VNDetectFaceRectanglesRequest()
  try? VNImageRequestHandler(cgImage: img, options: [:]).perform([req])
  guard let f = (req.results ?? []).max(by: { $0.boundingBox.width * $0.boundingBox.height < $1.boundingBox.width * $1.boundingBox.height }) else {
    print("\(path),,,,"); continue
  }
  let b = f.boundingBox
  print(String(format: "%@,%.4f,%.4f,%.4f,%.4f", path, b.minX, 1 - b.maxY, b.width, b.height))
}

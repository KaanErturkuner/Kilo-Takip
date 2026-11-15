import SwiftUI
import UIKit

// Tasarım belirteçleri ve ortak parçalar. Değerler docs/inovasyon/tasarim/widget-*.html
// içindeki --token değerleridir (src/theme.ts ile aynı). Her renk açık ve koyu tema için
// iki değerle tanımlıdır.

extension Color {
    /// Açık ve koyu temada farklı değer veren renk.
    init(light: UInt32, dark: UInt32) {
        self.init(uiColor: UIColor(dynamicProvider: { trait in
            UIColor(hex: trait.userInterfaceStyle == .dark ? dark : light)
        }))
    }
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(
            red: CGFloat((hex >> 16) & 0xFF) / 255,
            green: CGFloat((hex >> 8) & 0xFF) / 255,
            blue: CGFloat(hex & 0xFF) / 255,
            alpha: 1
        )
    }
}

enum Tok {
    static let card = Color(light: 0xFFFFFF, dark: 0x1E1C3D)
    static let cardAlt = Color(light: 0xEAF0F9, dark: 0x27244B)   // ray zemini de bu
    static let bgEl = Color(light: 0xFFFFFF, dark: 0x1B1937)
    static let border = Color(light: 0xD7E0EE, dark: 0x36325E)
    static let text = Color(light: 0x0D1726, dark: 0xECEBFA)
    static let dim = Color(light: 0x4E5F7A, dark: 0xAFAACF)
    static let faint = Color(light: 0x8192A8, dark: 0x7A76A0)
    static let accent = Color(light: 0x0E7490, dark: 0x5BC0BE)
    static let accentDeep = Color(light: 0x0C667F, dark: 0x50A9A7)
    static let onAccent = Color(light: 0xF4FAFF, dark: 0x0A1626)
    static let g2 = Color(light: 0x4338CA, dark: 0x7C9CF5)
    static let good = Color(light: 0x0F7A52, dark: 0x5CCB91)
    static let bad = Color(light: 0xC2322F, dark: 0xEF7D7D)
    static let warn = Color(light: 0x8A5A00, dark: 0xE8B65A)
    static let violet = Color(light: 0x6D4ACC, dark: 0xA99BF0)
}

// MARK: - Biçimlendirme (tr: 1.200 / 78,4; en: 1,200 / 78.4)

func formatNumber(_ value: Double, lang: String, digits: Int = 0) -> String {
    let f = NumberFormatter()
    f.numberStyle = .decimal
    f.locale = Locale(identifier: lang == "tr" ? "tr_TR" : "en_US")
    f.minimumFractionDigits = digits
    f.maximumFractionDigits = digits
    return f.string(from: NSNumber(value: value)) ?? String(value)
}

func intText(_ n: Int, lang: String) -> String {
    formatNumber(Double(n), lang: lang)
}

/// ml → litre metni: 1200 → "1,2" (tr).
func liters(_ ml: Int, lang: String) -> String {
    formatNumber(Double(ml) / 1000, lang: lang, digits: 1)
}

/// İşaretli değişim: −0,6 / +0,2.
func signedDelta(_ value: Double, lang: String) -> String {
    let sign = value < 0 ? "−" : (value > 0 ? "+" : "")
    return sign + formatNumber(abs(value), lang: lang, digits: 1)
}

// MARK: - Yazı parçaları

/// Büyük sayı + küçük birim, tek Text olarak.
func figure(_ value: String, _ unit: String, size: CGFloat, color: Color = Tok.text) -> Text {
    Text(value)
        .font(.system(size: size, weight: .heavy, design: .rounded))
        .foregroundColor(color)
        + Text(unit)
        .font(.system(size: 11, weight: .bold))
        .foregroundColor(Tok.dim)
}

/// Büyük harfli küçük etiket (SU, KİLO ...).
struct Lbl: View {
    let text: String

    var body: some View {
        Text(text)
            .font(.caption2.weight(.heavy))
            .tracking(0.7)
            .foregroundStyle(Tok.faint)
            .lineLimit(1)
    }
}

/// Değişim ya da durum rozeti.
struct Chip: View {
    let text: String
    let color: Color

    var body: some View {
        Text(text)
            .font(.caption2.weight(.heavy))
            .foregroundStyle(color)
            .padding(.horizontal, 7)
            .padding(.vertical, 2)
            .background(color.opacity(0.16), in: Capsule())
    }
}

/// Düğme görünümlü hap. Widget'ta etkileşimli değildir; dokunuş uygulamayı açar.
struct Pill: View {
    let label: String
    var sub: String? = nil
    let filled: Bool
    var size: CGFloat = 13.5
    var height: CGFloat = 34

    var body: some View {
        (Text(label).font(.system(size: size, weight: .heavy))
            + Text(sub.map { " · " + $0 } ?? "")
            .font(.system(size: size - 2, weight: .bold)))
            .foregroundStyle(filled ? Tok.onAccent : Tok.accent)
            .frame(maxWidth: .infinity)
            .frame(height: height)
            .background(filled ? Tok.accentDeep : Tok.accent.opacity(0.16), in: Capsule())
    }
}

/// Etiketli küçük kutu (medium/large düzenlerindeki SU, KİLO kutuları).
func tile<Content: View>(_ label: String, @ViewBuilder content: () -> Content) -> some View {
    VStack(alignment: .leading, spacing: 3) {
        Lbl(text: label)
        content()
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(.horizontal, 9)
    .padding(.vertical, 7)
    .background(Tok.cardAlt, in: RoundedRectangle(cornerRadius: 12))
}

// MARK: - Çizimler

/// Yatay ilerleme çubuğu. En fazla tam dolu.
struct Bar: View {
    let value: Double
    let target: Double
    let color: Color
    var height: CGFloat = 6

    var body: some View {
        GeometryReader { geo in
            let ratio: CGFloat = target > 0 ? min(1, max(0, CGFloat(value / target))) : 0
            ZStack(alignment: .leading) {
                Capsule().fill(Tok.cardAlt)
                Capsule()
                    .fill(color)
                    .frame(width: geo.size.width * ratio)
            }
        }
        .frame(height: height)
    }
}

/// Kalori halkası (A, orta boyut).
struct Ring: View {
    let progress: Double
    let lineWidth: CGFloat
    let size: CGFloat

    var body: some View {
        ZStack {
            Circle()
                .stroke(Tok.cardAlt, lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: CGFloat(min(1, max(0, progress))))
                .stroke(
                    LinearGradient(colors: [Tok.accent, Tok.g2], startPoint: .topLeading, endPoint: .bottomTrailing),
                    style: StrokeStyle(lineWidth: lineWidth, lineCap: .round)
                )
                .rotationEffect(.degrees(-90))
        }
        .padding(lineWidth / 2)
        .frame(width: size, height: size)
    }
}

/// Cam şişe (BottleGauge.tsx ile aynı şekil, 140x260 tasarım birimi). Her 750 ml'de kesikli çizgi.
struct BottleView: View {
    let height: CGFloat
    let ml: Int
    let goal: Int

    var body: some View {
        let g = max(goal, 1)
        let lvl = min(1, max(0, Double(ml) / Double(g)))
        let full = lvl >= 1
        let c1 = full ? Tok.good : Tok.accent
        let c2 = full ? Tok.good : Tok.accentDeep

        Canvas { context, size in
            let s = size.height / 260
            let glass = bottleGlass(s)
            let liquidTop = (28 + 222 * (1 - lvl)) * s

            // Kap
            context.fill(
                Path(roundedRect: CGRect(x: 56 * s, y: 8 * s, width: 28 * s, height: 20 * s), cornerRadius: 6 * s),
                with: .color(Tok.border)
            )
            // Gövde ve sıvı
            context.fill(glass, with: .color(Tok.bgEl))
            context.drawLayer { layer in
                layer.clip(to: glass)
                layer.fill(
                    Path(CGRect(x: 0, y: liquidTop, width: 140 * s, height: size.height - liquidTop)),
                    with: .linearGradient(
                        Gradient(colors: [c1.opacity(0.95), c2.opacity(0.75)]),
                        startPoint: CGPoint(x: 0, y: liquidTop),
                        endPoint: CGPoint(x: 0, y: size.height)
                    )
                )
                var ticks = Path()
                for m in stride(from: 750, to: g, by: 750) {
                    let y = (28 + 222 * (1 - Double(m) / Double(g))) * s
                    ticks.move(to: CGPoint(x: 0, y: y))
                    ticks.addLine(to: CGPoint(x: 140 * s, y: y))
                }
                layer.stroke(
                    ticks,
                    with: .color(Tok.text.opacity(0.3)),
                    style: StrokeStyle(lineWidth: 1.5, dash: [4, 6])
                )
            }
            // Dış hat
            context.stroke(glass, with: .color(Tok.border), lineWidth: 4 * s)
        }
        .frame(width: height * 140 / 260, height: height)
    }
}

private func bottleGlass(_ s: CGFloat) -> Path {
    func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x * s, y: y * s) }
    var path = Path()
    path.move(to: p(60, 24))
    path.addLine(to: p(80, 24))
    path.addLine(to: p(80, 58))
    path.addLine(to: p(126, 106))
    path.addLine(to: p(126, 236))
    path.addCurve(to: p(108, 251), control1: p(126, 246), control2: p(118, 251))
    path.addLine(to: p(32, 251))
    path.addCurve(to: p(14, 236), control1: p(22, 251), control2: p(14, 246))
    path.addLine(to: p(14, 106))
    path.addLine(to: p(60, 58))
    path.closeSubpath()
    return path
}

/// Kilo çizgisi ve alan dolgusu. Veri iki kaydın altındaysa çizilmez.
struct WeightChart: View {
    let values: [Double]

    var body: some View {
        GeometryReader { geo in
            let pts = points(in: geo.size)
            ZStack {
                areaPath(pts, height: geo.size.height)
                    .fill(LinearGradient(
                        colors: [Tok.accent.opacity(0.28), Tok.accent.opacity(0)],
                        startPoint: .top,
                        endPoint: .bottom
                    ))
                linePath(pts)
                    .stroke(Tok.accent, style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
                ForEach(pts.indices, id: \.self) { i in
                    Circle()
                        .fill(i == pts.count - 1 ? Tok.accent : Tok.card)
                        .overlay(Circle().stroke(Tok.accent, lineWidth: 2))
                        .frame(width: i == pts.count - 1 ? 9 : 6, height: i == pts.count - 1 ? 9 : 6)
                        .position(pts[i])
                }
            }
        }
    }

    private func points(in size: CGSize) -> [CGPoint] {
        guard values.count >= 2, let lo = values.min(), let hi = values.max() else { return [] }
        let pad: CGFloat = 6
        let top = hi + 0.15
        let bottom = lo - 0.15
        return values.indices.map { i in
            CGPoint(
                x: pad + CGFloat(i) * (size.width - 2 * pad) / CGFloat(values.count - 1),
                y: pad + CGFloat((top - values[i]) / (top - bottom)) * (size.height - 2 * pad)
            )
        }
    }

    private func linePath(_ pts: [CGPoint]) -> Path {
        var path = Path()
        guard let first = pts.first else { return path }
        path.move(to: first)
        for pt in pts.dropFirst() {
            path.addLine(to: pt)
        }
        return path
    }

    private func areaPath(_ pts: [CGPoint], height: CGFloat) -> Path {
        var path = linePath(pts)
        guard let first = pts.first, let last = pts.last else { return path }
        path.addLine(to: CGPoint(x: last.x, y: height))
        path.addLine(to: CGPoint(x: first.x, y: height))
        path.closeSubpath()
        return path
    }
}

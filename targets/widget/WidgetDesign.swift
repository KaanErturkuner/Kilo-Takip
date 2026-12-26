import SwiftUI
import UIKit

// Tasarım belirteçleri ve ortak parçalar. Değerler docs/inovasyon/tasarim/widget-yeni.html
// ve src/theme.ts ile aynıdır. Her renk açık ve koyu tema için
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
    static let cardAlt = Color(light: 0xEAF0F9, dark: 0x27244B)
    static let track = Color(light: 0xE1E9F5, dark: 0x312D5C)   // halka ve çubuk zemini
    static let miniTop = Color(light: 0xE3E4FF, dark: 0x2B2766)
    static let miniBottom = Color(light: 0xD5EEF6, dark: 0x1B2F5C)
    static let water = Color(light: 0x2F8FC7, dark: 0x3FA3DC)
    static let text = Color(light: 0x0D1726, dark: 0xECEBFA)
    static let dim = Color(light: 0x4E5F7A, dark: 0xAFAACF)
    static let faint = Color(light: 0x8192A8, dark: 0x7A76A0)
    static let accent = Color(light: 0x0E7490, dark: 0x5BC0BE)
    static let accentDeep = Color(light: 0x0C667F, dark: 0x50A9A7)
    static let onAccent = Color(light: 0xF4FAFF, dark: 0x0A1626)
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

// MARK: - Yazı parçaları

/// Büyük sayı + küçük birim, tek Text olarak.
func figure(_ value: String, _ unit: String, size: CGFloat) -> Text {
    Text(value)
        .font(.system(size: size, weight: .heavy, design: .rounded))
        .foregroundColor(Tok.text)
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

/// Yuvarlak düğme görünümü.
struct PillStyle: ButtonStyle {
    var filled = false
    var height: CGFloat = 30

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 13, weight: .heavy, design: .rounded))
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .foregroundStyle(filled ? Tok.onAccent : Tok.accent)
            .frame(maxWidth: .infinity)
            .frame(height: height)
            .background(filled ? Tok.accentDeep : Tok.accent.opacity(0.18), in: Capsule())
            .opacity(configuration.isPressed ? 0.6 : 1)
    }
}

/// Zeminli küçük kutu (günün paneli).
struct TileBox: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
            .background(Tok.cardAlt, in: RoundedRectangle(cornerRadius: 16))
    }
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
                Capsule().fill(Tok.track)
                Capsule()
                    .fill(color)
                    .frame(width: geo.size.width * ratio)
            }
        }
        .frame(height: height)
    }
}

struct RingSpec {
    let fraction: Double
    let color: Color
}

/// İç içe halkalar; ilk halka en dıştadır.
struct Rings: View {
    let rings: [RingSpec]
    let lineWidth: CGFloat
    var gap: CGFloat = 4

    var body: some View {
        ZStack {
            ForEach(rings.indices, id: \.self) { i in
                ZStack {
                    Circle().stroke(Tok.track, lineWidth: lineWidth)
                    Circle()
                        .trim(from: 0, to: CGFloat(min(1, max(0, rings[i].fraction))))
                        .stroke(rings[i].color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                }
                .padding(lineWidth / 2 + CGFloat(i) * (lineWidth + gap))
            }
        }
        .aspectRatio(1, contentMode: .fit)
    }
}

/// Ortasında kalan kalori yazan halka.
struct KcalRing: View {
    let snap: Snapshot

    var body: some View {
        Rings(rings: [RingSpec(fraction: snap.kcalFraction, color: Tok.accent)], lineWidth: 11)
            .overlay {
                VStack(spacing: 0) {
                    Text(intText(abs(snap.remaining), lang: snap.lang))
                        .font(.system(size: 23, weight: .heavy, design: .rounded))
                        .foregroundStyle(Tok.text)
                    Text(snap.remaining < 0 ? tr(snap, "kcal fazla", "kcal over") : tr(snap, "kcal kaldı", "kcal left"))
                        .font(.system(size: 10.5, weight: .bold))
                        .foregroundStyle(Tok.dim)
                }
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .padding(17)
            }
    }
}

/// Ana ekrandaki şişe (src/components/WaterBottle.tsx): su, görselin arkasında iç duvara kırpılır.
struct WaterBottle: View {
    let fraction: Double

    /// Doluluk → su yüzeyi, %5 adımla (600x880 çizim birimi).
    private static let levels: [CGFloat] = [
        816, 769, 739, 711, 685, 658, 632, 606, 579, 553, 527, 500, 474, 448, 422, 396, 369, 343, 316, 286, 234,
    ]

    private var surface: CGFloat {
        let x = min(1, max(0, fraction)) * 20
        let i = min(19, Int(x))
        let from = Self.levels[i]
        return from + (Self.levels[i + 1] - from) * CGFloat(x - Double(i))
    }

    var body: some View {
        Image("WaterBottle")
            .resizable()
            .aspectRatio(600.0 / 880.0, contentMode: .fit)
            .background {
                Canvas { context, size in
                    guard fraction > 0 else { return }
                    context.scaleBy(x: size.width / 600, y: size.height / 880)
                    context.clip(to: Self.inner)
                    let y = surface
                    context.fill(
                        Path(CGRect(x: 0, y: y, width: 600, height: 880 - y)),
                        with: .linearGradient(
                            Gradient(colors: [Color(uiColor: UIColor(hex: 0x3FA3DC)), Color(uiColor: UIColor(hex: 0x6FD3EA))]),
                            startPoint: CGPoint(x: 0, y: 234),
                            endPoint: CGPoint(x: 0, y: 816)
                        )
                    )
                    context.fill(
                        Path(ellipseIn: CGRect(x: 75, y: y - 16, width: 430, height: 32)),
                        with: .color(Color(uiColor: UIColor(hex: 0x8FDDF3)))
                    )
                }
            }
            .accessibilityHidden(true)
    }

    private static let inner: Path = {
        func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }
        var path = Path()
        path.move(to: p(205, 234))
        path.addCurve(to: p(110, 365), control1: p(150, 255), control2: p(120, 300))
        path.addLine(to: p(66, 680))
        path.addCurve(to: p(190, 800), control1: p(58, 745), control2: p(110, 780))
        path.addCurve(to: p(385, 800), control1: p(270, 820), control2: p(350, 822))
        path.addCurve(to: p(438, 690), control1: p(418, 778), control2: p(430, 735))
        path.addLine(to: p(476, 440))
        path.addCurve(to: p(440, 264), control1: p(490, 370), control2: p(490, 305))
        path.addCurve(to: p(205, 234), control1: p(380, 268), control2: p(260, 254))
        path.closeSubpath()
        return path
    }()
}

enum MiniMood {
    case awake, happy, asleep

    static let wakeHour = 7
    static let sleepHour = 23

    static func of(_ snap: Snapshot, at now: Date) -> MiniMood {
        let hour = Calendar.current.component(.hour, from: now)
        if hour >= sleepHour || hour < wakeHour { return .asleep }
        return snap.waterGoalMl > 0 && snap.waterLeft == 0 ? .happy : .awake
    }
}

/// Mini'nin yüzü (src/components/MiniFaceAnimated.tsx ile aynı çizim, 100 birim). Renkler temadan bağımsız.
struct MiniFace: View {
    let mood: MiniMood

    var body: some View {
        Canvas { context, size in
            context.scaleBy(x: size.width / 100, y: size.height / 100)
            func rgb(_ hex: UInt32) -> Color { Color(uiColor: UIColor(hex: hex)) }
            func oval(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat) -> Path {
                Path(ellipseIn: CGRect(x: x - rx, y: y - ry, width: rx * 2, height: ry * 2))
            }
            func arc(_ from: CGPoint, _ mid: CGPoint, _ to: CGPoint) -> Path {
                var path = Path()
                path.move(to: from)
                path.addQuadCurve(to: to, control: mid)
                return path
            }
            let ink = rgb(0x1E1B4B)
            let pen = StrokeStyle(lineWidth: 3.2, lineCap: .round)

            context.fill(oval(50, 50, 46, 46), with: .radialGradient(
                Gradient(stops: [
                    .init(color: rgb(0x60A5FA), location: 0),
                    .init(color: rgb(0x6366F1), location: 0.52),
                    .init(color: rgb(0x3730A3), location: 1),
                ]),
                center: CGPoint(x: 36, y: 30), startRadius: 0, endRadius: 66
            ))
            var gloss = context
            gloss.translateBy(x: 38, y: 24)
            gloss.rotate(by: .degrees(-22))
            gloss.fill(oval(0, 0, 20, 10), with: .color(.white.opacity(0.28)))
            for x in [CGFloat(27), 73] {
                context.fill(oval(x, 60, 7.5, 4.5), with: .color(rgb(0xF472B6).opacity(0.5)))
            }
            for x in [CGFloat(38), 62] {
                switch mood {
                case .awake:
                    context.fill(oval(x, 48, 6, 8.5), with: .color(ink))
                    context.fill(oval(x - 2, 44.5, 2.2, 2.2), with: .color(.white))
                case .happy:
                    // Gülen göz: yukarı bakan yay
                    context.stroke(arc(CGPoint(x: x - 7, y: 50), CGPoint(x: x, y: 40), CGPoint(x: x + 7, y: 50)), with: .color(ink), style: pen)
                case .asleep:
                    context.stroke(arc(CGPoint(x: x - 7, y: 47), CGPoint(x: x, y: 57), CGPoint(x: x + 7, y: 47)), with: .color(ink), style: pen)
                }
            }
            let smile: CGFloat = mood == .happy ? 74 : 70
            context.stroke(arc(CGPoint(x: 42, y: 61), CGPoint(x: 50, y: smile), CGPoint(x: 58, y: 61)), with: .color(ink), style: pen)
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

/// Trend çizgisi ve alan dolgusu. İki kayıttan azsa boş kalır.
struct TrendChart: View {
    let values: [Double]

    var body: some View {
        GeometryReader { geo in
            let pts = points(in: geo.size)
            if let first = pts.first, let last = pts.last {
                let line = Path { path in
                    path.addLines(pts)
                }
                let area = Path { path in
                    path.addLines(pts + [CGPoint(x: last.x, y: geo.size.height), CGPoint(x: first.x, y: geo.size.height)])
                    path.closeSubpath()
                }
                area.fill(LinearGradient(
                    colors: [Tok.accent.opacity(0.3), Tok.accent.opacity(0.05)], startPoint: .top, endPoint: .bottom
                ))
                line.stroke(Tok.accent, style: StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round))
                Circle()
                    .fill(Tok.accent)
                    .frame(width: 9, height: 9)
                    .position(last)
            }
        }
    }

    private func points(in size: CGSize) -> [CGPoint] {
        guard values.count >= 2, let lo = values.min(), let hi = values.max() else { return [] }
        let pad: CGFloat = 5
        let top = hi + 0.15
        let span = hi - lo + 0.3
        return values.indices.map { i in
            CGPoint(
                x: pad + CGFloat(i) * (size.width - 2 * pad) / CGFloat(values.count - 1),
                y: pad + CGFloat((top - values[i]) / span) * (size.height - 2 * pad)
            )
        }
    }
}

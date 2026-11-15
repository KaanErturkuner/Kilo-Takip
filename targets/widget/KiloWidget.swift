import WidgetKit
import SwiftUI

// Uygulama her değişiklikte bugünün özetini App Group deposuna yazar (src/widgetSync.ts).
// Widget yalnızca okur; ağ isteği yapmaz. Çizim parçaları ve renkler: WidgetDesign.swift.

private let appGroup = "group.com.kaanerturkuner.kilotakip"
private let snapshotKey = "snapshot"

struct Snapshot: Codable {
    var date: String
    var kcalTarget: Int
    var kcalEaten: Int
    var proteinTarget: Int
    var proteinEaten: Int
    var carbsTarget: Int
    var carbsEaten: Int
    var fatTarget: Int
    var fatEaten: Int
    var waterMl: Int
    var waterGoalMl: Int
    var weightKg: Double?
    var weekWeights: [Double]
    var workoutTitle: String
    var workoutDone: Bool
    var mealsEaten: Int
    var mealsTotal: Int
    var lang: String

    /// Galeri ve önizleme için örnek veri (tarih "sample").
    static let placeholder = Snapshot(
        date: "sample", kcalTarget: 2000, kcalEaten: 1200, proteinTarget: 120, proteinEaten: 60,
        carbsTarget: 200, carbsEaten: 110, fatTarget: 60, fatEaten: 30, waterMl: 1000,
        waterGoalMl: 2500, weightKg: 80, weekWeights: [81, 80.6, 80.4, 80.1, 80, 79.8, 79.6],
        workoutTitle: "", workoutDone: false, mealsEaten: 2, mealsTotal: 4, lang: "tr"
    )

    /// Uygulama henüz veri yazmadıysa ya da çözümleme başarısızsa.
    static let empty = Snapshot(
        date: "", kcalTarget: 0, kcalEaten: 0, proteinTarget: 0, proteinEaten: 0,
        carbsTarget: 0, carbsEaten: 0, fatTarget: 0, fatEaten: 0, waterMl: 0,
        waterGoalMl: 0, weightKg: nil, weekWeights: [], workoutTitle: "",
        workoutDone: false, mealsEaten: 0, mealsTotal: 0, lang: "tr"
    )

    /// Veri bugüne aitse ya da örnekse gösterilebilir. Eski veya boş veri "Uygulamayı açın" gösterir.
    var isUsable: Bool {
        date == "sample" || date == todayKey()
    }
}

/// Yerel saate göre yyyy-MM-dd; uygulamadaki todayKey ile aynı biçim.
func todayKey() -> String {
    let f = DateFormatter()
    f.locale = Locale(identifier: "en_US_POSIX")
    f.calendar = Calendar(identifier: .gregorian)
    f.dateFormat = "yyyy-MM-dd"
    return f.string(from: Date())
}

func loadSnapshot() -> Snapshot {
    guard let defaults = UserDefaults(suiteName: appGroup),
          let json = defaults.string(forKey: snapshotKey),
          let data = json.data(using: .utf8),
          let snap = try? JSONDecoder().decode(Snapshot.self, from: data)
    else { return .empty }
    return snap
}

/// Veri yoksa ya da eskiyse kullanıcıya ne yapacağını söyler.
struct NoDataView: View {
    let lang: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(tr(lang, "Veri yok", "No data"))
                .font(.headline)
            Text(tr(lang, "Güncellemek için uygulamayı açın", "Open the app to update"))
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }
}

func tr(_ lang: String, _ turkish: String, _ english: String) -> String {
    lang == "tr" ? turkish : english
}

// Türkçe dışındaki diller için İngilizce kullanılır.
func tr(_ snap: Snapshot, _ turkish: String, _ english: String) -> String {
    snap.lang == "tr" ? turkish : english
}

struct SnapEntry: TimelineEntry {
    let date: Date
    let snap: Snapshot
}

struct SnapProvider: TimelineProvider {
    func placeholder(in context: Context) -> SnapEntry {
        SnapEntry(date: Date(), snap: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (SnapEntry) -> Void) {
        completion(SnapEntry(date: Date(), snap: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<SnapEntry>) -> Void) {
        let entry = SnapEntry(date: Date(), snap: loadSnapshot())
        // Uygulama veriyi değiştirince zaten yenilenir; yine de saatte bir kontrol edilir.
        let next = Calendar.current.date(byAdding: .hour, value: 1, to: Date()) ?? Date().addingTimeInterval(3600)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}

// MARK: - Widget A: Günün özeti (kalan kalori, su, kilo; orta boyutta makrolar ve halka)

struct SummaryView: View {
    @Environment(\.widgetFamily) var family
    let snap: Snapshot

    private var remaining: Int { snap.kcalTarget - snap.kcalEaten }
    private var progress: Double {
        snap.kcalTarget > 0 ? Double(snap.kcalEaten) / Double(snap.kcalTarget) : 0
    }
    // Hedef aşılınca kırmızı (önceki davranış korundu; tasarımda bu durum kararlaştırılmamış).
    private var kcalColor: Color { remaining < 0 ? Tok.bad : Tok.text }
    /// Son iki kayıt farkı (weekWeights eskiden yeniye).
    private var weightDelta: Double? {
        let w = snap.weekWeights
        guard w.count >= 2 else { return nil }
        return w[w.count - 1] - w[w.count - 2]
    }

    var body: some View {
        if family == .systemSmall {
            small
        } else {
            medium
        }
    }

    private var small: some View {
        VStack(alignment: .leading, spacing: 0) {
            header(tr(snap, "KALAN KALORİ", "CALORIES LEFT"))
            figure("\(remaining)", " kcal", size: 28, color: kcalColor)
                .padding(.top, 6)
            if snap.weightKg == nil {
                // Kilo hiç girilmemiş: kilo yerine giriş çağrısı.
                Text(tr(snap, "Su ", "Water ")
                     + "\(liters(snap.waterMl, lang: snap.lang)) / \(liters(snap.waterGoalMl, lang: snap.lang)) L")
                    .font(.caption2)
                    .foregroundStyle(Tok.dim)
                    .padding(.top, 2)
                Spacer(minLength: 8)
                Text(tr(snap, "Henüz tartı yok", "No weigh-in yet"))
                    .font(.caption2)
                    .foregroundStyle(Tok.faint)
                Pill(label: tr(snap, "Kilo gir", "Log weight"), filled: false, size: 12, height: 30)
                    .padding(.top, 4)
            } else {
                Text("\(intText(snap.kcalEaten, lang: snap.lang)) / \(intText(snap.kcalTarget, lang: snap.lang)) "
                     + tr(snap, "alındı", "eaten"))
                    .font(.caption2)
                    .foregroundStyle(Tok.dim)
                    .padding(.top, 2)
                Bar(value: Double(snap.kcalEaten), target: Double(snap.kcalTarget), color: Tok.accent)
                    .padding(.top, 6)
                Spacer(minLength: 8)
                HStack(alignment: .top, spacing: 10) {
                    VStack(alignment: .leading, spacing: 4) {
                        Lbl(text: tr(snap, "SU", "WATER"))
                        figure(liters(snap.waterMl, lang: snap.lang),
                               " / \(liters(snap.waterGoalMl, lang: snap.lang)) L", size: 15)
                        Bar(value: Double(snap.waterMl), target: Double(max(snap.waterGoalMl, 1)), color: Tok.accent)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    VStack(alignment: .leading, spacing: 4) {
                        Lbl(text: tr(snap, "KİLO", "WEIGHT"))
                        weightValue(stacked: true)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
    }

    private var medium: some View {
        HStack(spacing: 14) {
            ZStack {
                Ring(progress: progress, lineWidth: 11, size: 118)
                VStack(spacing: 2) {
                    Text("\(remaining)")
                        .font(.system(size: 23, weight: .heavy, design: .rounded))
                        .foregroundStyle(kcalColor)
                    Text(tr(snap, "kcal kaldı", "kcal left"))
                        .font(.system(size: 10.5, weight: .bold))
                        .foregroundStyle(Tok.dim)
                    Text("\(intText(snap.kcalEaten, lang: snap.lang)) / \(intText(snap.kcalTarget, lang: snap.lang))")
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(Tok.faint)
                }
            }
            VStack(alignment: .leading, spacing: 7) {
                macroRow(tr(snap, "Protein", "Protein"), snap.proteinEaten, snap.proteinTarget, Tok.accent)
                macroRow(tr(snap, "Yağ", "Fat"), snap.fatEaten, snap.fatTarget, Tok.warn)
                macroRow(tr(snap, "Karb.", "Carbs"), snap.carbsEaten, snap.carbsTarget, Tok.violet)
                Spacer(minLength: 4)
                HStack(spacing: 8) {
                    tile(tr(snap, "SU", "WATER")) {
                        figure(liters(snap.waterMl, lang: snap.lang),
                               " / \(liters(snap.waterGoalMl, lang: snap.lang)) L", size: 15)
                    }
                    tile(tr(snap, "KİLO", "WEIGHT")) {
                        weightValue(stacked: false)
                    }
                }
            }
        }
    }

    private func header(_ text: String) -> some View {
        HStack(spacing: 6) {
            Circle()
                .fill(LinearGradient(colors: [Tok.accent, Tok.g2], startPoint: .topLeading, endPoint: .bottomTrailing))
                .frame(width: 8, height: 8)
            Lbl(text: text)
        }
    }

    private func macroRow(_ name: String, _ eaten: Int, _ target: Int, _ color: Color) -> some View {
        HStack(spacing: 6) {
            Text(name)
                .font(.caption2.weight(.bold))
                .foregroundStyle(Tok.dim)
                .frame(width: 44, alignment: .leading)
            Bar(value: Double(eaten), target: Double(target), color: color)
            (Text("\(eaten)").font(.caption2.weight(.heavy))
                + Text("/\(target) g").font(.caption2).foregroundColor(Tok.faint))
                .lineLimit(1)
                .fixedSize()
        }
    }

    @ViewBuilder
    private func weightValue(stacked: Bool) -> some View {
        if let kg = snap.weightKg {
            if stacked {
                VStack(alignment: .leading, spacing: 3) {
                    figure(formatNumber(kg, lang: snap.lang, digits: 1), " kg", size: 15)
                    deltaChip
                }
            } else {
                HStack(spacing: 5) {
                    figure(formatNumber(kg, lang: snap.lang, digits: 1), " kg", size: 15)
                    deltaChip
                }
            }
        } else {
            Text("—")
                .font(.system(size: 15, weight: .heavy, design: .rounded))
        }
    }

    @ViewBuilder
    private var deltaChip: some View {
        if let d = weightDelta {
            Chip(text: signedDelta(d, lang: snap.lang), color: d <= 0 ? Tok.good : Tok.bad)
        }
    }
}

struct SummaryWidget: Widget {
    let kind = "KiloSummary"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SnapProvider()) { entry in
            Group {
                if entry.snap.isUsable {
                    SummaryView(snap: entry.snap)
                } else {
                    NoDataView(lang: entry.snap.lang)
                }
            }
            .padding(15)
            .containerBackground(Tok.card, for: .widget)
        }
        .configurationDisplayName("Kilo Takip")
        .description("Kalan kalori, su ve kilo")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

// MARK: - Widget B: Su (cam şişe, orta boyutta hazır miktar düğmeleri)

struct WaterView: View {
    @Environment(\.widgetFamily) var family
    let snap: Snapshot

    private var goal: Int { max(snap.waterGoalMl, 1) }
    private var reached: Bool { snap.waterGoalMl > 0 && snap.waterMl >= snap.waterGoalMl }
    private var percent: Int { Int(min(1, Double(snap.waterMl) / Double(goal)) * 100) }
    private var fillColor: Color { reached ? Tok.good : Tok.accent }

    var body: some View {
        if family == .systemSmall {
            small
        } else {
            medium
        }
    }

    private var small: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .bottom, spacing: 12) {
                BottleView(height: 92, ml: snap.waterMl, goal: goal)
                VStack(alignment: .leading, spacing: 2) {
                    Lbl(text: tr(snap, "SU", "WATER"))
                    figure(liters(snap.waterMl, lang: snap.lang), " L", size: 28,
                           color: reached ? Tok.good : Tok.text)
                    Text("/ \(liters(goal, lang: snap.lang)) L")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(Tok.dim)
                    if reached {
                        Chip(text: "✓ " + tr(snap, "Tamam", "Done"), color: Tok.good)
                            .padding(.top, 4)
                    } else {
                        Text("%\(percent)")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(Tok.faint)
                            .padding(.top, 4)
                    }
                }
                .padding(.bottom, 4)
            }
            Pill(label: tr(snap, "+1 bardak", "+1 glass"), sub: "200 ml", filled: true)
                .padding(.top, 10)
        }
    }

    private var medium: some View {
        HStack(spacing: 14) {
            BottleView(height: 140, ml: snap.waterMl, goal: goal)
            VStack(alignment: .leading, spacing: 0) {
                Lbl(text: tr(snap, "SU · BUGÜN", "WATER · TODAY"))
                figure(liters(snap.waterMl, lang: snap.lang),
                       " / \(liters(goal, lang: snap.lang)) L", size: 28,
                       color: reached ? Tok.good : Tok.text)
                Bar(value: Double(snap.waterMl), target: Double(goal), color: fillColor)
                    .padding(.top, 7)
                Text("%\(percent) · " + tr(snap, "Cam şişe, her bölme 750 ml", "Glass bottle, 750 ml per segment"))
                    .font(.system(size: 11, weight: .medium))
                    .foregroundStyle(Tok.faint)
                    .padding(.top, 4)
                Spacer(minLength: 6)
                HStack(spacing: 6) {
                    Pill(label: "+200 ml", filled: true, size: 12.5, height: 32)
                    Pill(label: "+500 ml", filled: false, size: 12.5, height: 32)
                    Pill(label: "+1 L", filled: false, size: 12.5, height: 32)
                }
            }
        }
    }
}

struct WaterWidget: Widget {
    let kind = "KiloWater"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SnapProvider()) { entry in
            Group {
                if entry.snap.isUsable {
                    WaterView(snap: entry.snap)
                } else {
                    NoDataView(lang: entry.snap.lang)
                }
            }
            .padding(15)
            .containerBackground(Tok.card, for: .widget)
        }
        .configurationDisplayName("Su")
        .description("Bugünkü su miktarı")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

// MARK: - Widget C: Haftalık ilerleme (kilo çizgisi, bugünün antrenmanı)

struct WeeklyView: View {
    @Environment(\.widgetFamily) var family
    let snap: Snapshot

    private var weights: [Double] { snap.weekWeights }
    private var currentKg: Double? { snap.weightKg ?? weights.last }
    /// Son kayıt eksi ilk kayıt (weekWeights son 7 kayıttır, takvim günü değil).
    private var delta: Double? {
        guard weights.count >= 2, let first = weights.first, let last = weights.last else { return nil }
        return last - first
    }
    private var workoutName: String {
        snap.workoutTitle.isEmpty ? tr(snap, "Antrenman yok", "No workout") : snap.workoutTitle
    }
    private var workoutStatus: String {
        if snap.workoutTitle.isEmpty {
            return tr(snap, "Bugün planlı değil", "Not planned today")
        }
        return snap.workoutDone ? tr(snap, "✓ Tamamlandı", "✓ Done") : tr(snap, "Yapılacak", "To do")
    }
    private var kgText: String {
        currentKg.map { formatNumber($0, lang: snap.lang, digits: 1) } ?? "—"
    }

    @ViewBuilder
    private var deltaChip: some View {
        if let d = delta {
            Chip(text: signedDelta(d, lang: snap.lang), color: d <= 0 ? Tok.good : Tok.bad)
        }
    }

    var body: some View {
        if family == .systemLarge {
            large
        } else {
            medium
        }
    }

    private var medium: some View {
        HStack(alignment: .top, spacing: 14) {
            VStack(alignment: .leading, spacing: 0) {
                Lbl(text: tr(snap, "KİLO · SON 7 GÜN", "WEIGHT · LAST 7 DAYS"))
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    figure(kgText, " kg", size: 25)
                    deltaChip
                }
                WeightChart(values: weights)
                    .frame(height: 66)
                    .padding(.top, 8)
            }
            Rectangle()
                .fill(Tok.border)
                .frame(width: 1)
            VStack(alignment: .leading, spacing: 2) {
                Lbl(text: tr(snap, "BUGÜN", "TODAY"))
                Text(workoutName)
                    .font(.system(size: 14, weight: .heavy))
                    .lineLimit(2)
                Text(workoutStatus)
                    .font(.caption2)
                    .foregroundStyle(Tok.dim)
                Spacer(minLength: 0)
            }
            .frame(width: 112, alignment: .leading)
        }
    }

    private var large: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack {
                Lbl(text: tr(snap, "HAFTALIK İLERLEME", "WEEKLY PROGRESS"))
                Spacer()
                Text(tr(snap, "Son 7 gün", "Last 7 days"))
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(Tok.faint)
            }
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                figure(kgText, " kg", size: 25)
                deltaChip
            }
            .padding(.top, 3)
            WeightChart(values: weights)
                .frame(height: 92)
                .padding(.top, 8)
                .padding(.horizontal, 12)
            tile(tr(snap, "ÖĞÜN · BUGÜN", "MEALS · TODAY")) {
                figure("\(snap.mealsEaten)/\(snap.mealsTotal)", " " + tr(snap, "öğün", "meals"), size: 15)
            }
            .padding(.top, 10)
            Spacer(minLength: 8)
            VStack(alignment: .leading, spacing: 2) {
                Lbl(text: tr(snap, "BUGÜN", "TODAY"))
                Text(workoutName)
                    .font(.system(size: 13, weight: .heavy))
                    .lineLimit(1)
                Text(workoutStatus)
                    .font(.caption2)
                    .foregroundStyle(Tok.dim)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 11)
            .padding(.vertical, 9)
            .background(Tok.cardAlt, in: RoundedRectangle(cornerRadius: 14))
        }
    }
}

struct WeeklyWidget: Widget {
    let kind = "KiloWeekly"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: SnapProvider()) { entry in
            Group {
                if entry.snap.isUsable {
                    WeeklyView(snap: entry.snap)
                } else {
                    NoDataView(lang: entry.snap.lang)
                }
            }
            .padding(15)
            .containerBackground(Tok.card, for: .widget)
        }
        .configurationDisplayName("Haftalık ilerleme")
        .description("Kilo grafiği ve antrenman")
        .supportedFamilies([.systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}

@main
struct KiloWidgetBundle: WidgetBundle {
    var body: some Widget {
        SummaryWidget()
        WaterWidget()
        WeeklyWidget()
    }
}

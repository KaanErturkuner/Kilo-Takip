import AppIntents
import SwiftUI
import WidgetKit

// Dokuz widget: yedi ana ekran, iki kilit ekranı. Veri ve düğmeler: WidgetData.swift,
// çizimler ve renkler: WidgetDesign.swift. Tasarım: docs/inovasyon/tasarim/widget-yeni.html

// Türkçe dışındaki diller için İngilizce kullanılır.
func tr(_ snap: Snapshot, _ turkish: String, _ english: String) -> String {
    snap.lang == "tr" ? turkish : english
}

private func timeText(_ minute: Int) -> String {
    String(format: "%02d:%02d", minute / 60, minute % 60)
}

private func percent(_ fraction: Double, _ snap: Snapshot) -> String {
    let n = Int((fraction * 100).rounded())
    return snap.lang == "tr" ? "%\(n)" : "\(n)%"
}

private func leftText(_ snap: Snapshot) -> String {
    let n = intText(abs(snap.remaining), lang: snap.lang)
    if snap.kcalTarget <= 0 { return tr(snap, "\(intText(snap.kcalEaten, lang: snap.lang)) kcal alındı", "\(intText(snap.kcalEaten, lang: snap.lang)) kcal eaten") }
    return snap.remaining < 0 ? tr(snap, "\(n) kcal fazla", "\(n) kcal over") : tr(snap, "\(n) kcal kaldı", "\(n) kcal left")
}

private extension Text {
    func dimmed(_ size: CGFloat = 11.5) -> some View {
        font(.system(size: size, weight: .semibold)).foregroundStyle(Tok.dim)
    }

    func title(_ size: CGFloat = 15.5) -> some View {
        font(.system(size: size, weight: .heavy, design: .rounded)).foregroundStyle(Tok.text)
    }
}

/// Uygulama henüz veri yazmadıysa ne yapılacağını söyler.
struct NoDataView: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("Kilo Takip").title()
            Text("Başlamak için uygulamayı aç").dimmed()
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

/// Bütün ana ekran widget'larının ortak kabuğu.
private func home<Content: View>(
    _ kind: String,
    _ name: LocalizedStringKey,
    _ about: LocalizedStringKey,
    _ family: WidgetFamily,
    @ViewBuilder content: @escaping (SnapEntry) -> Content
) -> some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: SnapProvider()) { entry in
        Group {
            if entry.snap.date.isEmpty {
                NoDataView()
            } else {
                content(entry)
            }
        }
        .padding(14)
        .containerBackground(Tok.card, for: .widget)
    }
    .configurationDisplayName(name)
    .description(about)
    .supportedFamilies([family])
    .contentMarginsDisabled()
}

private struct WaterButton: View {
    let ml: Int
    let snap: Snapshot

    var body: some View {
        Button(intent: AddWaterIntent(ml: ml)) { Text("+\(ml)") }
            .buttonStyle(PillStyle())
            .accessibilityLabel(tr(snap, "\(ml) mililitre su ekle", "Add \(ml) milliliters of water"))
    }
}

// MARK: - 1. Su şişesi

struct WaterWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloWater", "Su şişesi", "İçtikçe dolan şişe; düğmelerle su ekle", .systemSmall) { entry in
            let snap = entry.snap
            HStack(spacing: 8) {
                WaterBottle(fraction: snap.waterFraction)
                    .frame(maxHeight: .infinity)
                VStack(alignment: .leading, spacing: 6) {
                    VStack(alignment: .leading, spacing: 0) {
                        Lbl(text: tr(snap, "SU", "WATER"))
                        figure(liters(snap.waterMl, lang: snap.lang), " L", size: 24)
                            .lineLimit(1)
                            .minimumScaleFactor(0.6)
                        Text("/ \(liters(snap.waterGoalMl, lang: snap.lang)) L").dimmed()
                    }
                    Spacer(minLength: 0)
                    WaterButton(ml: 200, snap: snap)
                    WaterButton(ml: 500, snap: snap)
                }
            }
        }
    }
}

// MARK: - 2. Mini

struct MiniWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KiloMini", provider: SnapProvider()) { entry in
            Group {
                if entry.snap.date.isEmpty {
                    NoDataView()
                } else {
                    MiniView(snap: entry.snap, now: entry.date)
                }
            }
            .padding(14)
            .containerBackground(for: .widget) {
                LinearGradient(colors: [Tok.miniTop, Tok.miniBottom], startPoint: .topLeading, endPoint: .bottomTrailing)
            }
        }
        .configurationDisplayName("Mini")
        .description("Mini günün nasıl gittiğini söyler")
        .supportedFamilies([.systemSmall])
        .contentMarginsDisabled()
    }
}

struct MiniView: View {
    let snap: Snapshot
    let now: Date

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            HStack {
                Spacer()
                MiniFace(mood: MiniMood.of(snap, at: now))
                    .frame(width: 66, height: 66)
            }
            Spacer(minLength: 0)
            Text(leftText(snap))
                .title(16)
                .lineLimit(2)
                .minimumScaleFactor(0.8)
            if snap.waterGoalMl > 0 {
                Text(snap.waterLeft > 0
                     ? tr(snap, "Suya \(liters(snap.waterLeft, lang: snap.lang)) L kaldı", "\(liters(snap.waterLeft, lang: snap.lang)) L water to go")
                     : tr(snap, "Su tamam", "Water done"))
                    .dimmed()
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
        }
    }
}

// MARK: - 3. Üç halka

struct RingsWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloSummary", "Üç halka", "Kalori, su ve antrenman tek bakışta", .systemSmall) { entry in
            let snap = entry.snap
            VStack(spacing: 8) {
                Rings(rings: [
                    RingSpec(fraction: snap.kcalFraction, color: Tok.accent),
                    RingSpec(fraction: snap.waterFraction, color: Tok.water),
                    RingSpec(fraction: snap.workoutDone ? 1 : 0, color: Tok.violet),
                ], lineWidth: 9)
                HStack(spacing: 11) {
                    Text(percent(snap.kcalFraction, snap)).foregroundStyle(Tok.accent)
                    Text(percent(snap.waterFraction, snap)).foregroundStyle(Tok.water)
                    Text(snap.workoutDone ? "✓" : "–").foregroundStyle(Tok.violet)
                }
                .font(.system(size: 12, weight: .heavy, design: .rounded))
                .lineLimit(1)
            }
            .frame(maxWidth: .infinity)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(tr(
                snap,
                "Kalori \(percent(snap.kcalFraction, snap)), su \(percent(snap.waterFraction, snap)), antrenman \(snap.workoutDone ? "tamam" : "yapılmadı")",
                "Calories \(percent(snap.kcalFraction, snap)), water \(percent(snap.waterFraction, snap)), workout \(snap.workoutDone ? "done" : "not done")"
            ))
        }
    }
}

// MARK: - 4. Kilo trendi

struct TrendWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloTrend", "Kilo trendi", "Günlük oynamalar yerine kilonun yönü", .systemSmall) { entry in
            TrendView(snap: entry.snap)
        }
    }
}

struct TrendView: View {
    let snap: Snapshot

    private var footer: String {
        guard let kg = snap.trend.last else { return tr(snap, "İlk kilonu gir", "Log your first weight") }
        guard snap.targetWeight > 0 else { return "" }
        let left = abs(kg - snap.targetWeight)
        if left < 0.05 { return tr(snap, "Hedeftesin", "At your goal") }
        let n = formatNumber(left, lang: snap.lang, digits: 1)
        return tr(snap, "Hedefe \(n) kg", "\(n) kg to goal")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Lbl(text: "TREND")
            figure(snap.trend.last.map { formatNumber($0, lang: snap.lang, digits: 1) } ?? "—", " kg", size: 27)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            TrendChart(values: snap.trend)
                .frame(maxHeight: .infinity)
            Text(footer).dimmed().lineLimit(1).minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

// MARK: - 5. Sıradaki öğün

struct NextMealWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloNextMeal", "Sıradaki öğün", "Haftalık programındaki öğünü tek dokunuşla ekle", .systemMedium) { entry in
            HStack(spacing: 16) {
                NextMealView(snap: entry.snap, now: entry.date)
                KcalRing(snap: entry.snap)
                    .frame(width: 108, height: 108)
            }
        }
    }
}

struct NextMealView: View {
    let snap: Snapshot
    let now: Date

    private var hasPlan: Bool { !(snap.week[String(weekdayIndex(now))] ?? []).isEmpty }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let meal = snap.nextMeal(at: now) {
                Lbl(text: tr(snap, "SIRADAKİ", "NEXT") + " · " + timeText(meal.minute))
                Text(meal.label).title(21).lineLimit(1).minimumScaleFactor(0.7)
                Text(meal.text).dimmed().lineLimit(2)
                Spacer(minLength: 4)
                Button(intent: AddMealIntent(meal: meal.meal, day: snap.date)) {
                    Text(tr(snap, "Ekle", "Add") + " · \(intText(meal.kcal, lang: snap.lang)) kcal")
                }
                .buttonStyle(PillStyle(filled: true, height: 36))
            } else {
                Lbl(text: tr(snap, "BUGÜN", "TODAY"))
                Text(hasPlan ? tr(snap, "Program tamam", "Plan complete") : tr(snap, "Program boş", "No plan yet"))
                    .title(19)
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                Text(hasPlan
                     ? tr(snap, "Bugünün öğünlerini ekledin", "You added all of today's meals")
                     : tr(snap, "Diyet ekranından haftalık program oluştur", "Create a weekly plan on the Diet screen"))
                    .dimmed()
                    .lineLimit(3)
                Spacer(minLength: 0)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

// MARK: - 6. Haftam

struct WeekWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloWeekly", "Haftam", "Yedi günün kalorisi ve antrenmanları", .systemMedium) { entry in
            WeekView(snap: entry.snap, now: entry.date)
        }
    }
}

struct WeekView: View {
    let snap: Snapshot
    let now: Date

    private struct Column: Identifiable {
        let id: Int
        let name: String
        let kcal: Int
        let workout: Bool
        let today: Bool
    }

    private var columns: [Column] {
        let names = snap.lang == "tr"
            ? ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"]
            : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        let keys = weekKeys(now)
        return keys.indices.map { i in
            let today = keys[i] == snap.date
            let day = snap.days.first { $0.d == keys[i] }
            return Column(
                id: i, name: names[i],
                kcal: today ? snap.kcalEaten : day?.kcal ?? 0,
                workout: today ? snap.workoutDone : day?.w ?? false,
                today: today
            )
        }
    }

    var body: some View {
        let cols = columns
        // Yarım kalan bugün ortalamaya girmez
        let logged = cols.filter { !$0.today && $0.kcal > 0 }.map(\.kcal)
        let scale = Double(max(snap.kcalTarget, cols.map(\.kcal).max() ?? 0, 1))
        VStack(spacing: 8) {
            HStack {
                Lbl(text: tr(snap, "BU HAFTA", "THIS WEEK"))
                Spacer()
                if !logged.isEmpty {
                    Text(tr(snap, "ORT. ", "AVG ") + intText(logged.reduce(0, +) / logged.count, lang: snap.lang) + " KCAL")
                        .font(.caption2.weight(.heavy))
                        .foregroundStyle(Tok.accent)
                }
            }
            HStack(alignment: .bottom, spacing: 9) {
                ForEach(cols) { col in
                    VStack(spacing: 4) {
                        GeometryReader { geo in
                            ZStack(alignment: .bottom) {
                                RoundedRectangle(cornerRadius: 8).fill(Tok.track)
                                RoundedRectangle(cornerRadius: 8)
                                    .fill(Tok.accent.opacity(col.today ? 1 : 0.6))
                                    .frame(height: geo.size.height * CGFloat(Double(col.kcal) / scale))
                            }
                        }
                        Text(col.name)
                            .font(.system(size: 11, weight: col.today ? .heavy : .semibold))
                            .foregroundStyle(col.today ? Tok.text : Tok.dim)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                        Circle()
                            .fill(col.workout ? Tok.violet : Tok.track)
                            .frame(width: 6, height: 6)
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("\(col.name), \(col.kcal) kcal" + (col.workout ? tr(snap, ", antrenman yapıldı", ", workout done") : ""))
                }
            }
        }
    }
}

// MARK: - 7. Günün paneli

struct DayWidget: Widget {
    var body: some WidgetConfiguration {
        home("KiloDay", "Günün paneli", "Kalori, makrolar, su, öğün ve antrenman", .systemLarge) { entry in
            DayView(snap: entry.snap, now: entry.date)
        }
    }
}

struct DayView: View {
    let snap: Snapshot
    let now: Date

    var body: some View {
        VStack(spacing: 11) {
            HStack(spacing: 16) {
                KcalRing(snap: snap)
                    .frame(width: 118, height: 118)
                VStack(spacing: 10) {
                    macro("Protein", snap.proteinEaten, snap.proteinTarget, Tok.accent)
                    macro(tr(snap, "Karb.", "Carbs"), snap.carbsEaten, snap.carbsTarget, Tok.violet)
                    macro(tr(snap, "Yağ", "Fat"), snap.fatEaten, snap.fatTarget, Tok.warn)
                }
            }
            HStack(spacing: 10) {
                WaterBottle(fraction: snap.waterFraction)
                    .frame(maxHeight: .infinity)
                VStack(alignment: .leading, spacing: 1) {
                    Lbl(text: tr(snap, "SU", "WATER"))
                    figure(liters(snap.waterMl, lang: snap.lang), " / \(liters(snap.waterGoalMl, lang: snap.lang)) L", size: 20)
                        .lineLimit(1)
                        .minimumScaleFactor(0.6)
                }
                Spacer(minLength: 0)
                WaterButton(ml: 200, snap: snap).frame(width: 58)
                WaterButton(ml: 500, snap: snap).frame(width: 58)
            }
            .frame(maxHeight: .infinity)
            .modifier(TileBox())
            HStack(spacing: 10) {
                mealTile
                workoutTile
            }
            .fixedSize(horizontal: false, vertical: true)
        }
    }

    private func macro(_ name: String, _ eaten: Int, _ target: Int, _ color: Color) -> some View {
        VStack(spacing: 4) {
            HStack {
                Text(name).dimmed()
                Spacer()
                Text("\(eaten) / \(target) g").title(11.5)
            }
            .lineLimit(1)
            Bar(value: Double(eaten), target: Double(target), color: color)
        }
    }

    @ViewBuilder
    private var mealTile: some View {
        if let meal = snap.nextMeal(at: now) {
            Button(intent: AddMealIntent(meal: meal.meal, day: snap.date)) {
                tile(
                    timeText(meal.minute) + " · " + meal.label,
                    "\(intText(meal.kcal, lang: snap.lang)) kcal",
                    tr(snap, "Programdan ekle", "Add from plan"),
                    color: Tok.accent
                )
            }
            .buttonStyle(.plain)
        } else {
            tile(tr(snap, "ÖĞÜN", "MEAL"), "—", tr(snap, "Sırada öğün yok", "Nothing planned"), color: Tok.dim)
        }
    }

    private var workoutTile: some View {
        tile(
            tr(snap, "ANTRENMAN", "WORKOUT"),
            snap.workoutTitle.isEmpty ? "—" : snap.workoutTitle,
            snap.workoutTitle.isEmpty ? tr(snap, "Bugün plan yok", "None planned")
                : snap.workoutDone ? tr(snap, "✓ Tamamlandı", "✓ Done") : tr(snap, "Bugün planlı", "Planned today"),
            color: Tok.dim
        )
    }

    private func tile(_ label: String, _ value: String, _ note: String, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Lbl(text: label)
            Text(value).title().lineLimit(1).minimumScaleFactor(0.7)
            Text(note)
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(color)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .modifier(TileBox())
    }
}

// MARK: - 8. Kilit ekranı

struct LockWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KiloLock", provider: SnapProvider()) { entry in
            LockView(snap: entry.snap, now: entry.date)
                .containerBackground(.clear, for: .widget)
        }
        .configurationDisplayName("Kalori")
        .description("Kalan kalori ve sıradaki öğün")
        .supportedFamilies([.accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

struct LockView: View {
    @Environment(\.widgetFamily) private var family
    let snap: Snapshot
    let now: Date

    var body: some View {
        if snap.date.isEmpty {
            Text("Uygulamayı aç")
        } else if family == .accessoryInline {
            Text(leftText(snap) + " · " + tr(snap, "Su ", "Water ") + liters(snap.waterMl, lang: snap.lang) + " L")
        } else if family == .accessoryCircular {
            Gauge(value: snap.kcalFraction) {
                Text("kcal")
            } currentValueLabel: {
                Text(percent(snap.kcalFraction, snap))
            }
            .gaugeStyle(.accessoryCircularCapacity)
        } else {
            VStack(alignment: .leading, spacing: 2) {
                Text(leftText(snap)).font(.headline).widgetAccentable()
                if let meal = snap.nextMeal(at: now) {
                    Text("\(meal.label) · \(intText(meal.kcal, lang: snap.lang)) kcal").font(.caption)
                } else {
                    Text(tr(snap, "Su ", "Water ") + "\(liters(snap.waterMl, lang: snap.lang)) / \(liters(snap.waterGoalMl, lang: snap.lang)) L").font(.caption)
                }
                Gauge(value: snap.kcalFraction) { EmptyView() }
                    .gaugeStyle(.accessoryLinearCapacity)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.8)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

struct LockWaterWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "KiloLockWater", provider: SnapProvider()) { entry in
            Gauge(value: entry.snap.waterFraction) {
                Image(systemName: "drop.fill")
            } currentValueLabel: {
                Text(liters(entry.snap.waterMl, lang: entry.snap.lang) + " L")
            }
            .gaugeStyle(.accessoryCircularCapacity)
            .containerBackground(.clear, for: .widget)
        }
        .configurationDisplayName("Su")
        .description("Bugün içilen su")
        .supportedFamilies([.accessoryCircular])
    }
}

@main
struct KiloWidgetBundle: WidgetBundle {
    var body: some Widget {
        WaterWidget()
        MiniWidget()
        RingsWidget()
        TrendWidget()
        NextMealWidget()
        WeekWidget()
        DayWidget()
        LockWidget()
        LockWaterWidget()
        RestLiveActivity()
    }
}

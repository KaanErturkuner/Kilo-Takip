import AppIntents
import Foundation
import WidgetKit

// Uygulama ile widget arasındaki veri. İki anahtar, her birinin tek yazarı var:
//   "snapshot": yalnızca uygulama yazar (src/widgetSync.ts)
//   "queue":    yalnızca widget yazar; düğmeyle eklenen su ve öğünler
// Uygulama kuyruğu işleyince kayıtların kimliğini snapshot içindeki `applied` ile bildirir.
// Böylece bir kayıt ne kaybolur ne iki kez sayılır. Ağ isteği yok.

private let appGroup = "group.com.kaanerturkuner.kilotakip"
private let snapshotKey = "snapshot"
private let queueKey = "queue"

/// Haftalık programdaki bir öğün.
struct PlannedMeal: Codable {
    /// Kayıttaki öğün adı (Türkçe anahtar).
    var meal: String
    /// Geçerli dildeki ad.
    var label: String
    /// Gece yarısından beri dakika.
    var minute: Int
    var kcal: Int
    var p: Int
    var c: Int
    var f: Int
    /// "Protein pankek 1 adet, Yoğurt 200 g"
    var text: String
    /// Besin listesinin JSON'u; olduğu gibi uygulamaya geri verilir.
    var items: String
}

struct DayStat: Codable {
    var d: String
    var kcal: Int
    var w: Bool
}

struct Snapshot: Codable {
    var date: String
    var owner: String
    var applied: [String]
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
    var workoutTitle: String
    var workoutDone: Bool
    var targetWeight: Double
    /// Trend değerleri, eskiden yeniye.
    var trend: [Double]
    var days: [DayStat]
    /// Gün ("0" pazartesi … "6" pazar) → planlı öğünler, saate göre sıralı.
    var week: [String: [PlannedMeal]]
    /// Bugün işlenmiş (dolu ya da atlanmış) öğünler.
    var filled: [String]
    /// Önümüzdeki günlerin antrenmanı: tarih → ad.
    var workouts: [String: String]
    var lang: String

    static let empty = Snapshot(
        date: "", owner: "", applied: [], kcalTarget: 0, kcalEaten: 0, proteinTarget: 0, proteinEaten: 0,
        carbsTarget: 0, carbsEaten: 0, fatTarget: 0, fatEaten: 0, waterMl: 0, waterGoalMl: 0,
        workoutTitle: "", workoutDone: false, targetWeight: 0, trend: [], days: [], week: [:],
        filled: [], workouts: [:], lang: "tr"
    )

    /// Galeri ve önizleme için örnek veri.
    static var sample: Snapshot {
        let today = dayKey(Date())
        var s = Snapshot.empty
        s.date = today
        s.kcalTarget = 2200
        s.kcalEaten = 1276
        s.proteinTarget = 150
        s.proteinEaten = 82
        s.carbsTarget = 230
        s.carbsEaten = 130
        s.fatTarget = 70
        s.fatEaten = 41
        s.waterMl = 1300
        s.waterGoalMl = 3000
        s.workoutTitle = "1. Göğüs"
        s.targetWeight = 78
        s.trend = [84.1, 83.9, 83.8, 83.4, 83.3, 82.9, 82.6]
        s.days = weekKeys(Date()).filter { $0 < today }.map { DayStat(d: $0, kcal: 1900, w: true) }
        let dinner = PlannedMeal(
            meal: "Akşam", label: "Akşam", minute: 23 * 60 + 59, kcal: 493, p: 30, c: 50, f: 15,
            text: "Protein pankek 1 adet, Yoğurt 200 g", items: "[]"
        )
        for i in 0..<7 { s.week[String(i)] = [dinner] }
        return s
    }

    var remaining: Int { kcalTarget - kcalEaten }
    var kcalFraction: Double { fraction(kcalEaten, kcalTarget) }
    var waterFraction: Double { fraction(waterMl, waterGoalMl) }
    var waterLeft: Int { max(0, waterGoalMl - waterMl) }

    private func fraction(_ value: Int, _ target: Int) -> Double {
        target > 0 ? min(1, max(0, Double(value) / Double(target))) : 0
    }

    /// Bugünün programından henüz girilmemiş sıradaki öğün; saati gelmemiş ilk öğün,
    /// hepsinin saati geçtiyse en son atlanan.
    func nextMeal(at now: Date) -> PlannedMeal? {
        let open = (week[String(weekdayIndex(now))] ?? []).filter { !filled.contains($0.meal) }
        let parts = Calendar.current.dateComponents([.hour, .minute], from: now)
        let minute = (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
        return open.first { $0.minute >= minute } ?? open.last
    }
}

/// Widget'tan eklenen, uygulamanın işleyeceği kayıt.
struct QueueItem: Codable {
    var id: String
    var owner: String
    var date: String
    var at: String
    /// "water" ya da "meal"
    var kind: String
    var ml: Int?
    var meal: String?
    var items: String?
    var kcal: Int?
    var p: Int?
    var c: Int?
    var f: Int?
}

// MARK: - Tarih

private let gregorian = Calendar(identifier: .gregorian)

/// Yerel saate göre yyyy-MM-dd; uygulamadaki todayKey ile aynı biçim.
func dayKey(_ date: Date) -> String {
    let c = gregorian.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
}

/// Pazartesi 0, pazar 6.
func weekdayIndex(_ date: Date) -> Int {
    (gregorian.component(.weekday, from: date) + 5) % 7
}

/// İçinde bulunulan haftanın yedi günü, pazartesiden başlayarak.
func weekKeys(_ now: Date) -> [String] {
    let index = weekdayIndex(now)
    return (0..<7).map { i in
        dayKey(gregorian.date(byAdding: .day, value: i - index, to: now) ?? now)
    }
}

// MARK: - Depo

enum Store {
    private static let lock = NSLock()

    private static func read<T: Decodable>(_ key: String, _ type: T.Type) -> T? {
        guard let json = UserDefaults(suiteName: appGroup)?.string(forKey: key),
              let data = json.data(using: .utf8)
        else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }

    /// Verilen andaki durum: snapshot + uygulamanın henüz işlemediği widget kayıtları.
    /// Gün değiştiyse günlük değerler sıfırdan başlar; uygulamanın açılması gerekmez.
    static func state(at now: Date) -> Snapshot {
        guard var s = read(snapshotKey, Snapshot.self), !s.date.isEmpty else { return .empty }
        let today = dayKey(now)
        if s.date != today {
            s.date = today
            s.kcalEaten = 0
            s.proteinEaten = 0
            s.carbsEaten = 0
            s.fatEaten = 0
            s.waterMl = 0
            s.filled = []
            s.workoutTitle = s.workouts[today] ?? ""
            s.workoutDone = false
        }
        for q in read(queueKey, [QueueItem].self) ?? []
        where q.owner == s.owner && !s.applied.contains(q.id) {
            if q.date != today {
                // Uygulama açılmadan gün döndüyse öğün haftalık grafikte kendi gününde kalır
                guard q.kind == "meal" else { continue }
                if let i = s.days.firstIndex(where: { $0.d == q.date }) {
                    s.days[i].kcal += q.kcal ?? 0
                } else {
                    s.days.append(DayStat(d: q.date, kcal: q.kcal ?? 0, w: false))
                }
            } else if q.kind == "water" {
                s.waterMl += q.ml ?? 0
            } else if let meal = q.meal, !s.filled.contains(meal) {
                s.kcalEaten += q.kcal ?? 0
                s.proteinEaten += q.p ?? 0
                s.carbsEaten += q.c ?? 0
                s.fatEaten += q.f ?? 0
                s.filled.append(meal)
            }
        }
        return s
    }

    private static func append(_ make: (Snapshot, Date) -> QueueItem?) {
        lock.lock()
        defer { lock.unlock() }
        let now = Date()
        let s = state(at: now)
        guard !s.date.isEmpty, let item = make(s, now) else { return }
        // Uygulamanın işlediği kayıtlar burada ayıklanır; kuyruğu yalnızca widget yazar
        var queue = (read(queueKey, [QueueItem].self) ?? []).filter { !s.applied.contains($0.id) }
        queue.append(item)
        guard let data = try? JSONEncoder().encode(queue),
              let json = String(data: data, encoding: .utf8)
        else { return }
        UserDefaults(suiteName: appGroup)?.set(json, forKey: queueKey)
    }

    private static func item(_ s: Snapshot, _ now: Date, kind: String) -> QueueItem {
        let c = Calendar.current.dateComponents([.hour, .minute], from: now)
        return QueueItem(
            id: "wg-" + UUID().uuidString.lowercased(), owner: s.owner, date: s.date,
            at: String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0), kind: kind
        )
    }

    static func addWater(_ ml: Int) {
        append { s, now in
            var q = item(s, now, kind: "water")
            q.ml = ml
            return q
        }
    }

    /// Gün değişmiş ya da öğün zaten girilmişse hiçbir şey yapmaz.
    static func addMeal(_ meal: String, day: String) {
        append { s, now in
            guard s.date == day, !s.filled.contains(meal),
                  let plan = s.week[String(weekdayIndex(now))]?.first(where: { $0.meal == meal })
            else { return nil }
            var q = item(s, now, kind: "meal")
            q.meal = plan.meal
            q.items = plan.items
            q.kcal = plan.kcal
            q.p = plan.p
            q.c = plan.c
            q.f = plan.f
            return q
        }
    }
}

// MARK: - Düğmelerin yaptığı işler

struct AddWaterIntent: AppIntent {
    static let title: LocalizedStringResource = "Su ekle"
    static let isDiscoverable = false

    @Parameter(title: "ml")
    var ml: Int

    init() {}

    init(ml: Int) {
        self.ml = ml
    }

    func perform() async throws -> some IntentResult {
        Store.addWater(ml)
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

struct AddMealIntent: AppIntent {
    static let title: LocalizedStringResource = "Öğünü ekle"
    static let isDiscoverable = false

    @Parameter(title: "Öğün")
    var meal: String

    @Parameter(title: "Gün")
    var day: String

    init() {}

    init(meal: String, day: String) {
        self.meal = meal
        self.day = day
    }

    func perform() async throws -> some IntentResult {
        Store.addMeal(meal, day: day)
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}

// MARK: - Zaman çizelgesi

struct SnapEntry: TimelineEntry {
    let date: Date
    let snap: Snapshot
}

struct SnapProvider: TimelineProvider {
    func placeholder(in context: Context) -> SnapEntry {
        SnapEntry(date: Date(), snap: .sample)
    }

    func getSnapshot(in context: Context, completion: @escaping (SnapEntry) -> Void) {
        let now = Date()
        let snap = Store.state(at: now)
        completion(SnapEntry(date: now, snap: context.isPreview && snap.date.isEmpty ? .sample : snap))
    }

    /// Şimdi, bugünkü öğün saatlerinin hemen sonrası, Mini'nin uyku saatleri ve gece yarısı.
    /// Veri değişince uygulama ve düğmeler ayrıca yeniler.
    func getTimeline(in context: Context, completion: @escaping (Timeline<SnapEntry>) -> Void) {
        let now = Date()
        let cal = Calendar.current
        let start = cal.startOfDay(for: now)
        let snap = Store.state(at: now)
        var minutes = (snap.week[String(weekdayIndex(now))] ?? []).map { $0.minute + 1 }
        minutes += [MiniMood.wakeHour * 60, MiniMood.sleepHour * 60]
        var dates = minutes.compactMap { cal.date(byAdding: .minute, value: $0, to: start) }
        let midnight = cal.date(byAdding: .day, value: 1, to: start) ?? now.addingTimeInterval(86_400)
        dates = [now] + Set(dates).filter { $0 > now && $0 < midnight }.sorted() + [midnight]
        let entries = dates.map { SnapEntry(date: $0, snap: Store.state(at: $0)) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

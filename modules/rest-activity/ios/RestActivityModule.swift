import ActivityKit
import ExpoModulesCore

/// Widget hedefindeki aynı adlı yapıyla (targets/widget/RestLiveActivity.swift) birebir aynı kalmalı;
/// sistem ikisini adından eşleştirir.
struct RestAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var startedAt: Date
        var endsAt: Date
    }

    var title: String
    var doneText: String
}

public class RestActivityModule: Module {
    public func definition() -> ModuleDefinition {
        Name("RestActivity")

        AsyncFunction("start") { (endsAt: Double, title: String, doneText: String) async in
            await Self.endAll()
            let end = Date(timeIntervalSince1970: endsAt / 1000)
            guard end > Date(), ActivityAuthorizationInfo().areActivitiesEnabled else { return }
            let state = RestAttributes.ContentState(startedAt: Date(), endsAt: end)
            _ = try? Activity.request(
                attributes: RestAttributes(title: title, doneText: doneText),
                content: ActivityContent(state: state, staleDate: end),
                pushType: nil
            )
        }

        AsyncFunction("stop") { () async in
            await Self.endAll()
        }
    }

    private static func endAll() async {
        for activity in Activity<RestAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }
}

import ActivityKit
import SwiftUI
import WidgetKit

/// Uygulamadaki aynı adlı yapıyla (modules/rest-activity/ios) birebir aynı kalmalı;
/// sistem ikisini adından eşleştirir.
struct RestAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var startedAt: Date
        var endsAt: Date
    }

    var title: String
    var doneText: String
}

/// Set arası dinlenme sayacı: kilit ekranı ve Dynamic Island.
struct RestLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RestAttributes.self) { context in
            HStack(spacing: 14) {
                Image(systemName: "timer")
                    .font(.system(size: 24, weight: .bold))
                    .foregroundStyle(Tok.accent)
                VStack(alignment: .leading, spacing: 6) {
                    Text(context.isStale ? context.attributes.doneText : context.attributes.title)
                        .font(.system(size: 15, weight: .heavy, design: .rounded))
                        .foregroundStyle(Tok.text)
                    if !context.isStale {
                        ProgressView(timerInterval: context.state.startedAt...context.state.endsAt, countsDown: true) {
                            EmptyView()
                        } currentValueLabel: {
                            EmptyView()
                        }
                        .tint(Tok.accent)
                    }
                }
                if !context.isStale {
                    RestClock(state: context.state)
                        .font(.system(size: 30, weight: .heavy, design: .rounded))
                        .foregroundStyle(Tok.text)
                        .frame(width: 84)
                }
            }
            .padding(16)
            .activityBackgroundTint(Tok.card)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.isStale ? context.attributes.doneText : context.attributes.title)
                        .font(.system(size: 15, weight: .heavy, design: .rounded))
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if !context.isStale {
                        RestClock(state: context.state)
                            .font(.system(size: 26, weight: .heavy, design: .rounded))
                            .frame(width: 80)
                    }
                }
            } compactLeading: {
                Image(systemName: "timer")
            } compactTrailing: {
                RestClock(state: context.state).frame(width: 44)
            } minimal: {
                Image(systemName: "timer")
            }
        }
    }
}

private struct RestClock: View {
    let state: RestAttributes.ContentState

    var body: some View {
        Text(timerInterval: state.startedAt...state.endsAt, countsDown: true)
            .monospacedDigit()
            .multilineTextAlignment(.trailing)
    }
}

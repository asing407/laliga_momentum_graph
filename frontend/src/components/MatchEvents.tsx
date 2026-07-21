type MatchEvent = {
  minute: number;
  event_type: string;
  team_id: number;
};

export function MatchEvents({
  events,
}: {
  events: MatchEvent[];
}) {
  const getIcon = (eventType: string) => {
    switch (eventType) {
      case "Shot":
        return "⚽";

      case "Substitution":
        return "🔄";

      case "Yellow Card":
        return "🟨";

      case "Red Card":
        return "🟥";

      default:
        return "";
    }
  };

  const getLabel = (eventType: string) => {
    switch (eventType) {
      case "Shot":
        return "Goal";

      case "Substitution":
        return "Substitution";

      case "Yellow Card":
        return "Yellow Card";

      case "Red Card":
        return "Red Card";

      default:
        return eventType;
    }
  };

  return (
    <div className="glass-card rounded-2xl p-4 mt-6">
      <h3 className="text-lg font-semibold mb-4">
        Match Events
      </h3>

      <div className="space-y-3">

        {events.map((event, index) => (
          <div
            key={index}
            className="flex items-center gap-3"
          >
            <span className="text-xl">
              {getIcon(event.event_type)}
            </span>

            <span className="font-medium">
              {event.minute}'
            </span>

            <span>
              {getLabel(event.event_type)}
            </span>
          </div>
        ))}

      </div>
    </div>
  );
}
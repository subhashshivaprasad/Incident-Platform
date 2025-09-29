using IncidentAPI.Models;

namespace IncidentAPI.Services
{
    public class EventService
    {
        private readonly List<Event> _events = new();

        public IEnumerable<Event> GetAll() => _events.OrderBy(e => e.Timestamp);

        public void Add(Event e) => _events.Add(e);

        public IEnumerable<Event> GetSince(DateTime sinceUtc) =>
            _events.Where(e => e.Timestamp >= sinceUtc);
    }
}

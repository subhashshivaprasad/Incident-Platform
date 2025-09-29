using IncidentAPI.Models;

namespace IncidentAPI.Services
{
    public class IncidentService
    {
        private readonly List<Incident> _incidents = new();

        public IEnumerable<Incident> GetAll() =>
            _incidents.OrderByDescending(i => i.CreatedAtUtc);

        public Incident Create(Incident i)
        {
            _incidents.Add(i);
            return i;
        }
    }
}

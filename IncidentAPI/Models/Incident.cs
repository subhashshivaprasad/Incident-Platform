namespace IncidentAPI.Models
{
    public class Incident
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public string Severity { get; set; } = "P2";         // P1 | P2 | P3
        public string Category { get; set; } = "checkout";   // checkout, latency, etc.
        public string Title { get; set; } = string.Empty;
        public string Summary { get; set; } = string.Empty;
        public bool Acknowledged { get; set; } = false;
        public bool Resolved { get; set; } = false;
    }
}

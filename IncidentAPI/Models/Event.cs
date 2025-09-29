namespace IncidentAPI.Models
{
    public class Event
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Type { get; set; } = string.Empty;     // "checkout_success", "checkout_failure", "api_latency_ms"
        public double Value { get; set; }                    // e.g. 1 for success/failure count, or latency ms
        public string? Service { get; set; }                 // e.g. "checkout", "cart"
        public string? Region { get; set; }                  // e.g. "us-east-1"
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    }
}

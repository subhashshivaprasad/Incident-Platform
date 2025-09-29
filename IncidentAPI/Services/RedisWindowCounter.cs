using StackExchange.Redis;

namespace IncidentAPI.Services
{
    public class RedisWindowCounter
    {
        private readonly IDatabase _db;

        public RedisWindowCounter(IConnectionMultiplexer mux)
        {
            _db = mux.GetDatabase();
        }

        // For categorical counts (e.g., checkout_success / checkout_failure)
        public async Task IncrementAsync(string metric, string type, DateTime utcNow, int ttlMinutes = 10)
        {
            var key = Key(metric, type, utcNow);
            await _db.StringIncrementAsync(key);
            await _db.KeyExpireAsync(key, TimeSpan.FromMinutes(ttlMinutes));
        }

        // Sum counts across last N minutes
        public async Task<long> SumAsync(string metric, string[] types, DateTime utcNow, int minutes)
        {
            long sum = 0;
            for (int i = 0; i < minutes; i++)
            {
                var t = utcNow.AddMinutes(-i);
                foreach (var type in types)
                {
                    var key = Key(metric, type, t);
                    var val = await _db.StringGetAsync(key);
                    if (val.HasValue && long.TryParse(val.ToString(), out var n))
                        sum += n;
                }
            }
            return sum;
        }

        // For numeric totals (e.g., latency sum in ms)
        public async Task AddToBucketAsync(string metric, string type, double amount, DateTime utcNow, int ttlMinutes = 10)
        {
            var key = Key(metric, type, utcNow);
            await _db.StringIncrementAsync(key, amount); // INCRBYFLOAT
            await _db.KeyExpireAsync(key, TimeSpan.FromMinutes(ttlMinutes));
        }

        // Sum numeric totals across last N minutes
        public async Task<double> SumDoubleAsync(string metric, string[] types, DateTime utcNow, int minutes)
        {
            double sum = 0;
            for (int i = 0; i < minutes; i++)
            {
                var t = utcNow.AddMinutes(-i);
                foreach (var type in types)
                {
                    var key = Key(metric, type, t);
                    var val = await _db.StringGetAsync(key);
                    if (val.HasValue && double.TryParse(val.ToString(), out var n))
                        sum += n;
                }
            }
            return sum;
        }

        private static string Key(string metric, string type, DateTime utc)
        {
            // Minute bucket: yyyyMMddHHmm
            var stamp = utc.ToString("yyyyMMddHHmm");
            return $"events:{metric}:{type}:{stamp}";
        }
    }
}

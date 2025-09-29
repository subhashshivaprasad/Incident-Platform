using IncidentAPI.Models;
using IncidentAPI.Services;
using IncidentAPI.Data;
using Microsoft.EntityFrameworkCore;
using StackExchange.Redis;

var builder = WebApplication.CreateBuilder(args);

// === Database ===
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// === Swagger ===
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// === CORS ===
builder.Services.AddCors(o =>
{
    o.AddPolicy("client", p =>
        p.WithOrigins("http://localhost:5173")
         .AllowAnyHeader()
         .AllowAnyMethod());
});

// === Redis ===
builder.Services.AddSingleton<IConnectionMultiplexer>(sp =>
{
    var connStr = builder.Configuration.GetSection("Redis")["ConnectionString"]
                  ?? "127.0.0.1:6379,abortConnect=false";

    var options = ConfigurationOptions.Parse(connStr);
    options.AbortOnConnectFail = false;   // keep retrying instead of throwing on start
    options.ConnectRetry = 3;
    options.ConnectTimeout = 5000;
    options.SyncTimeout = 5000;

    return ConnectionMultiplexer.Connect(options);
});
builder.Services.AddSingleton<RedisWindowCounter>();

var app = builder.Build();

// === Middleware ===
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("client");

// === Events Endpoint ===
app.MapPost("/events", async (AppDbContext db, RedisWindowCounter counter, Event e) =>
{
    if (e.Timestamp == default) e.Timestamp = DateTime.UtcNow;

    // Save the incoming event to Postgres
    db.Events.Add(e);
    await db.SaveChangesAsync();

    // ===== Checkout Rule =====
    var since = DateTime.UtcNow.AddMinutes(-5);

    var total = await db.Events.CountAsync(x =>
        x.Timestamp >= since &&
        (x.Type == "checkout_success" || x.Type == "checkout_failure"));

    if (total >= 50)
    {
        var failures = await db.Events.CountAsync(x =>
            x.Timestamp >= since && x.Type == "checkout_failure");

        var rate = (double)failures / total;

        if (rate > 0.10)
        {
            var recentCutoff = DateTime.UtcNow.AddMinutes(-15);
            var alreadyOpen = await db.Incidents.AnyAsync(i =>
                !i.Resolved && i.Category == "checkout" && i.CreatedAtUtc >= recentCutoff);

            if (!alreadyOpen)
            {
                db.Incidents.Add(new Incident
                {
                    Severity = rate > 0.25 ? "P1" : "P2",
                    Category = "checkout",
                    Title = $"Checkout failure rate {rate:P0} (n={total})",
                    Summary = $"Detected {failures}/{total} failures since {since:u}."
                });
                await db.SaveChangesAsync();
            }
        }
    }

    // ===== Latency Rule (NEW) =====
    if (e.Type == "api_latency")
    {
        var now = DateTime.UtcNow;

        // track per-minute counters
        await counter.IncrementAsync("latency", "count", now);
        await counter.AddToBucketAsync("latency", "sum_ms", e.Value, now);

        // get last 5 minutes data
        var count5m = await counter.SumAsync("latency", new[] { "count" }, now, 5);
        var sumMs5m = await counter.SumDoubleAsync("latency", new[] { "sum_ms" }, now, 5);

        if (count5m >= 50) // need at least 50 samples
        {
            var avgMs = sumMs5m / count5m;

            if (avgMs > 1000) // threshold = 1s
            {
                var recentCutoff = now.AddMinutes(-15);
                var alreadyOpen = await db.Incidents.AnyAsync(i =>
                    !i.Resolved && i.Category == "latency" && i.CreatedAtUtc >= recentCutoff);

                if (!alreadyOpen)
                {
                    db.Incidents.Add(new Incident
                    {
                        Severity = avgMs > 2000 ? "P1" : "P2",
                        Category = "latency",
                        Title = $"High API latency avg {avgMs:F0} ms over 5m (n={count5m})",
                        Summary = $"Average API latency {avgMs:F0} ms in last 5 minutes across {count5m} requests."
                    });
                    await db.SaveChangesAsync();
                }
            }
        }
    }

    return Results.Created($"/events/{e.Id}", e);
});

// === Events GET ===
app.MapGet("/events", async (AppDbContext db) =>
{
    var data = await db.Events
        .OrderBy(x => x.Timestamp)
        .ToListAsync();
    return Results.Ok(data);
});

// === Incidents GET ===
app.MapGet("/incidents", async (AppDbContext db) =>
{
    var data = await db.Incidents
        .OrderByDescending(x => x.CreatedAtUtc)
        .ToListAsync();
    return Results.Ok(data);
});

app.Run();

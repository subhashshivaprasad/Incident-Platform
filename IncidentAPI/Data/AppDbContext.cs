using Microsoft.EntityFrameworkCore;
using IncidentAPI.Models;

namespace IncidentAPI.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {}

        public DbSet<Event> Events => Set<Event>();
        public DbSet<Incident> Incidents => Set<Incident>();
    }
}

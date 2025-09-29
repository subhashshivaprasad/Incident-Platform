using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IncidentAPI.Migrations
{
    /// <inheritdoc />
    public partial class IncidentsStatusIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
            name: "IX_Incidents_Resolved_CreatedAtUtc",
            table: "Incidents",
            columns: new[] { "Resolved", "CreatedAtUtc" });

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {

        }
    }
}

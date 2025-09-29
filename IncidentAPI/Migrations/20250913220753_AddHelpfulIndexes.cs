using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IncidentAPI.Migrations
{
    /// <inheritdoc />
    public partial class AddHelpfulIndexes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Events_Timestamp_Type",
                table: "Events",
                columns: new[] { "Timestamp", "Type" });

            migrationBuilder.CreateIndex(
                name: "IX_Incidents_Category_CreatedAtUtc",
                table: "Incidents",
                columns: new[] { "Category", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Events_Timestamp_Type",
                table: "Events");

            migrationBuilder.DropIndex(
                name: "IX_Incidents_Category_CreatedAtUtc",
                table: "Incidents");
        }
    }
}

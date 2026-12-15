using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyTracker.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261215212851_AddWaterAndWeight : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "WaterEntries",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                AmountMl = table.Column<int>(type: "integer", nullable: false),
                Source = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                LoggedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WaterEntries", x => new { x.UserId, x.Id });
                table.ForeignKey(
                    name: "FK_WaterEntries_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "WeightEntries",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                WeightKg = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: false),
                Source = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_WeightEntries", x => new { x.UserId, x.Date });
                table.ForeignKey(
                    name: "FK_WeightEntries_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_WaterEntries_UserId_Date",
            table: "WaterEntries",
            columns: new[] { "UserId", "Date" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "WaterEntries");

        migrationBuilder.DropTable(
            name: "WeightEntries");
    }
}

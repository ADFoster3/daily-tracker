using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyTracker.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261215224822_AddFoods : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Foods",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                Id = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                Name = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: false),
                Brand = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                ServingGrams = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: true),
                Kcal = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                ProteinG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                FatG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                CarbsG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                KcalEstimated = table.Column<bool>(type: "boolean", nullable: false),
                Favorite = table.Column<bool>(type: "boolean", nullable: false),
                Portions = table.Column<string>(type: "jsonb", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Foods", x => new { x.UserId, x.Id });
                table.ForeignKey(
                    name: "FK_Foods_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "FoodEntries",
            columns: table => new
            {
                UserId = table.Column<string>(type: "text", nullable: false),
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Date = table.Column<DateOnly>(type: "date", nullable: false),
                Meal = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                FoodId = table.Column<string>(type: "character varying(60)", nullable: false),
                Quantity = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                Unit = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Kcal = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                ProteinG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                FatG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                CarbsG = table.Column<decimal>(type: "numeric(8,2)", precision: 8, scale: 2, nullable: false),
                Source = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                LoggedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_FoodEntries", x => new { x.UserId, x.Id });
                table.ForeignKey(
                    name: "FK_FoodEntries_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_FoodEntries_Foods_UserId_FoodId",
                    columns: x => new { x.UserId, x.FoodId },
                    principalTable: "Foods",
                    principalColumns: new[] { "UserId", "Id" },
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_FoodEntries_UserId_Date",
            table: "FoodEntries",
            columns: new[] { "UserId", "Date" });

        migrationBuilder.CreateIndex(
            name: "IX_FoodEntries_UserId_FoodId",
            table: "FoodEntries",
            columns: new[] { "UserId", "FoodId" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "FoodEntries");

        migrationBuilder.DropTable(
            name: "Foods");
    }
}

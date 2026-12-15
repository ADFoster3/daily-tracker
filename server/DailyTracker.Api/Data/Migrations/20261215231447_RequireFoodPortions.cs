using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DailyTracker.Api.Data.Migrations;

/// <inheritdoc />
public partial class _20261215231447_RequireFoodPortions : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<string>(
            name: "Portions",
            table: "Foods",
            type: "jsonb",
            nullable: false,
            defaultValue: "[]",
            oldClrType: typeof(string),
            oldType: "jsonb",
            oldNullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AlterColumn<string>(
            name: "Portions",
            table: "Foods",
            type: "jsonb",
            nullable: true,
            oldClrType: typeof(string),
            oldType: "jsonb");
    }
}

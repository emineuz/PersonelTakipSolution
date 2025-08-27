using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonelTakipAPI.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddIsCompletedToWorkItem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsCompleted",
                table: "WorkItems",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsCompleted",
                table: "WorkItems");
        }
    }
}

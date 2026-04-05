using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Authservice.Migrations
{
    /// <inheritdoc />
    public partial class AddSenderInfo : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SenderName",
                table: "Notices",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "SenderRole",
                table: "Notices",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "TargetRole",
                table: "Notices",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SenderName",
                table: "Notices");

            migrationBuilder.DropColumn(
                name: "SenderRole",
                table: "Notices");

            migrationBuilder.DropColumn(
                name: "TargetRole",
                table: "Notices");
        }
    }
}

using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class PrivacyAnalytics : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "PageViewEvents",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    ViewedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PageViewEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PageViewEvents_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_PageViewEvents_ContentVariantId_ViewedAt",
                table: "PageViewEvents",
                columns: new[] { "ContentVariantId", "ViewedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PageViewEvents");
        }
    }
}

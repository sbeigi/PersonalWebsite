using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ResourceMediaVersions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "PreviousVersionId",
                table: "MediaAssets",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ResourceContentVariantId",
                table: "MediaAssets",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "VersionNumber",
                table: "MediaAssets",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_MediaAssets_PreviousVersionId",
                table: "MediaAssets",
                column: "PreviousVersionId");

            migrationBuilder.CreateIndex(
                name: "IX_MediaAssets_ResourceContentVariantId_VersionNumber",
                table: "MediaAssets",
                columns: new[] { "ResourceContentVariantId", "VersionNumber" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_MediaAssets_content_variants_ResourceContentVariantId",
                table: "MediaAssets",
                column: "ResourceContentVariantId",
                principalTable: "content_variants",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_MediaAssets_content_variants_ResourceContentVariantId",
                table: "MediaAssets");

            migrationBuilder.DropIndex(
                name: "IX_MediaAssets_PreviousVersionId",
                table: "MediaAssets");

            migrationBuilder.DropIndex(
                name: "IX_MediaAssets_ResourceContentVariantId_VersionNumber",
                table: "MediaAssets");

            migrationBuilder.DropColumn(
                name: "PreviousVersionId",
                table: "MediaAssets");

            migrationBuilder.DropColumn(
                name: "ResourceContentVariantId",
                table: "MediaAssets");

            migrationBuilder.DropColumn(
                name: "VersionNumber",
                table: "MediaAssets");
        }
    }
}

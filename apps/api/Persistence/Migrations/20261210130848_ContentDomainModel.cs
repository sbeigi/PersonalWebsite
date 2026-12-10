using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ContentDomainModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AuthorName",
                table: "content_variants",
                type: "character varying(240)",
                maxLength: 240,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CoverMediaId",
                table: "content_variants",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CategoryId",
                table: "content_items",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SeriesId",
                table: "content_items",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SeriesOrder",
                table: "content_items",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "ContentCategory",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentCategory", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ContentReference",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Title = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false),
                    Attribution = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentReference", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ContentReference_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ContentRelation",
                columns: table => new
                {
                    SourceContentItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    TargetContentItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentRelation", x => new { x.SourceContentItemId, x.TargetContentItemId });
                    table.CheckConstraint("CK_content_relation_no_self", "\"SourceContentItemId\" <> \"TargetContentItemId\"");
                    table.ForeignKey(
                        name: "FK_ContentRelation_content_items_SourceContentItemId",
                        column: x => x.SourceContentItemId,
                        principalTable: "content_items",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ContentRelation_content_items_TargetContentItemId",
                        column: x => x.TargetContentItemId,
                        principalTable: "content_items",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ContentSeries",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentSeries", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ContentTag",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentTag", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ContentCategoryTranslation",
                columns: table => new
                {
                    CategoryId = table.Column<Guid>(type: "uuid", nullable: false),
                    Locale = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentCategoryTranslation", x => new { x.CategoryId, x.Locale });
                    table.ForeignKey(
                        name: "FK_ContentCategoryTranslation_ContentCategory_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "ContentCategory",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ContentSeriesTranslation",
                columns: table => new
                {
                    SeriesId = table.Column<Guid>(type: "uuid", nullable: false),
                    Locale = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    Name = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentSeriesTranslation", x => new { x.SeriesId, x.Locale });
                    table.ForeignKey(
                        name: "FK_ContentSeriesTranslation_ContentSeries_SeriesId",
                        column: x => x.SeriesId,
                        principalTable: "ContentSeries",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ContentItemTag",
                columns: table => new
                {
                    ContentItemId = table.Column<Guid>(type: "uuid", nullable: false),
                    TagId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentItemTag", x => new { x.ContentItemId, x.TagId });
                    table.ForeignKey(
                        name: "FK_ContentItemTag_ContentTag_TagId",
                        column: x => x.TagId,
                        principalTable: "ContentTag",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ContentItemTag_content_items_ContentItemId",
                        column: x => x.ContentItemId,
                        principalTable: "content_items",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ContentTagTranslation",
                columns: table => new
                {
                    TagId = table.Column<Guid>(type: "uuid", nullable: false),
                    Locale = table.Column<string>(type: "character varying(8)", maxLength: 8, nullable: false),
                    Name = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContentTagTranslation", x => new { x.TagId, x.Locale });
                    table.ForeignKey(
                        name: "FK_ContentTagTranslation_ContentTag_TagId",
                        column: x => x.TagId,
                        principalTable: "ContentTag",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_content_variants_CoverMediaId",
                table: "content_variants",
                column: "CoverMediaId");

            migrationBuilder.CreateIndex(
                name: "IX_content_items_CategoryId",
                table: "content_items",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_content_items_SeriesId_SeriesOrder",
                table: "content_items",
                columns: new[] { "SeriesId", "SeriesOrder" },
                unique: true,
                filter: "\"SeriesId\" IS NOT NULL AND \"SeriesOrder\" IS NOT NULL");

            migrationBuilder.AddCheckConstraint(
                name: "CK_content_items_series_order",
                table: "content_items",
                sql: "(\"SeriesId\" IS NULL AND \"SeriesOrder\" IS NULL) OR (\"SeriesId\" IS NOT NULL AND \"SeriesOrder\" IS NOT NULL AND \"SeriesOrder\" > 0)");

            migrationBuilder.CreateIndex(
                name: "IX_ContentCategoryTranslation_Locale_Name",
                table: "ContentCategoryTranslation",
                columns: new[] { "Locale", "Name" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ContentItemTag_TagId",
                table: "ContentItemTag",
                column: "TagId");

            migrationBuilder.CreateIndex(
                name: "IX_ContentReference_ContentVariantId_DisplayOrder",
                table: "ContentReference",
                columns: new[] { "ContentVariantId", "DisplayOrder" });

            migrationBuilder.CreateIndex(
                name: "IX_ContentRelation_TargetContentItemId",
                table: "ContentRelation",
                column: "TargetContentItemId");

            migrationBuilder.CreateIndex(
                name: "IX_ContentTagTranslation_Locale_Name",
                table: "ContentTagTranslation",
                columns: new[] { "Locale", "Name" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_content_items_ContentCategory_CategoryId",
                table: "content_items",
                column: "CategoryId",
                principalTable: "ContentCategory",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_content_items_ContentSeries_SeriesId",
                table: "content_items",
                column: "SeriesId",
                principalTable: "ContentSeries",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_content_variants_MediaAssets_CoverMediaId",
                table: "content_variants",
                column: "CoverMediaId",
                principalTable: "MediaAssets",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_content_items_ContentCategory_CategoryId",
                table: "content_items");

            migrationBuilder.DropForeignKey(
                name: "FK_content_items_ContentSeries_SeriesId",
                table: "content_items");

            migrationBuilder.DropForeignKey(
                name: "FK_content_variants_MediaAssets_CoverMediaId",
                table: "content_variants");

            migrationBuilder.DropTable(
                name: "ContentCategoryTranslation");

            migrationBuilder.DropTable(
                name: "ContentItemTag");

            migrationBuilder.DropTable(
                name: "ContentReference");

            migrationBuilder.DropTable(
                name: "ContentRelation");

            migrationBuilder.DropTable(
                name: "ContentSeriesTranslation");

            migrationBuilder.DropTable(
                name: "ContentTagTranslation");

            migrationBuilder.DropTable(
                name: "ContentCategory");

            migrationBuilder.DropTable(
                name: "ContentSeries");

            migrationBuilder.DropTable(
                name: "ContentTag");

            migrationBuilder.DropIndex(
                name: "IX_content_variants_CoverMediaId",
                table: "content_variants");

            migrationBuilder.DropIndex(
                name: "IX_content_items_CategoryId",
                table: "content_items");

            migrationBuilder.DropIndex(
                name: "IX_content_items_SeriesId_SeriesOrder",
                table: "content_items");

            migrationBuilder.DropCheckConstraint(
                name: "CK_content_items_series_order",
                table: "content_items");

            migrationBuilder.DropColumn(
                name: "AuthorName",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "CoverMediaId",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "CategoryId",
                table: "content_items");

            migrationBuilder.DropColumn(
                name: "SeriesId",
                table: "content_items");

            migrationBuilder.DropColumn(
                name: "SeriesOrder",
                table: "content_items");
        }
    }
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddFeaturedOrderAndHeroFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "FeaturedOrder",
                table: "content_variants",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HeroPrimaryActionHref",
                table: "content_variants",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HeroPrimaryActionLabel",
                table: "content_variants",
                type: "character varying(240)",
                maxLength: 240,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HeroSecondaryActionHref",
                table: "content_variants",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "HeroSecondaryActionLabel",
                table: "content_variants",
                type: "character varying(240)",
                maxLength: 240,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageAltText",
                table: "content_variants",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsFeatured",
                table: "content_variants",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FeaturedOrder",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "HeroPrimaryActionHref",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "HeroPrimaryActionLabel",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "HeroSecondaryActionHref",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "HeroSecondaryActionLabel",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "ImageAltText",
                table: "content_variants");

            migrationBuilder.DropColumn(
                name: "IsFeatured",
                table: "content_variants");
        }
    }
}

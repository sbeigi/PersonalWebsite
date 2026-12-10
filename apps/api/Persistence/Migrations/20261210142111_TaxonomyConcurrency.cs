using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class TaxonomyConcurrency : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "Version",
                table: "ContentTag",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "Version",
                table: "ContentSeries",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "Version",
                table: "ContentCategory",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));
            migrationBuilder.Sql("UPDATE \"ContentTag\" SET \"Version\" = gen_random_uuid(); UPDATE \"ContentSeries\" SET \"Version\" = gen_random_uuid(); UPDATE \"ContentCategory\" SET \"Version\" = gen_random_uuid();");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Version",
                table: "ContentTag");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "ContentSeries");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "ContentCategory");
        }
    }
}

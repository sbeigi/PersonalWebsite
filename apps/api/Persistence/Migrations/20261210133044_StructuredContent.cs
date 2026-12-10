using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace PersonalBranding.Api.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class StructuredContent : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CareerEntry",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Organization = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Role = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    StartDate = table.Column<DateOnly>(type: "date", nullable: true),
                    EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                    Responsibilities = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CareerEntry", x => x.Id);
                    table.CheckConstraint("CK_career_dates", "\"StartDate\" IS NULL OR \"EndDate\" IS NULL OR \"StartDate\" <= \"EndDate\"");
                    table.CheckConstraint("CK_career_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_CareerEntry_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CredentialEntry",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Kind = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Title = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Organization = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: true),
                    StartDate = table.Column<DateOnly>(type: "date", nullable: true),
                    EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                    Description = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CredentialEntry", x => x.Id);
                    table.CheckConstraint("CK_credential_dates", "\"StartDate\" IS NULL OR \"EndDate\" IS NULL OR \"StartDate\" <= \"EndDate\"");
                    table.CheckConstraint("CK_credential_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_CredentialEntry_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeContent",
                columns: table => new
                {
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    HeroSubtitle = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    ProfileIntroduction = table.Column<string>(type: "character varying(10000)", maxLength: 10000, nullable: true),
                    ContactLabel = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: true),
                    ContactHref = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeContent", x => x.ContentVariantId);
                    table.ForeignKey(
                        name: "FK_HomeContent_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "HomeSection",
                columns: table => new
                {
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Kind = table.Column<string>(type: "character varying(24)", maxLength: 24, nullable: false),
                    Visible = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    MediaId = table.Column<Guid>(type: "uuid", nullable: true),
                    ImageAlt = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HomeSection", x => new { x.ContentVariantId, x.Kind });
                    table.CheckConstraint("CK_home_section_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_HomeSection_MediaAssets_MediaId",
                        column: x => x.MediaId,
                        principalTable: "MediaAssets",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HomeSection_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProfessionalLink",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Label = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    Url = table.Column<string>(type: "character varying(2048)", maxLength: 2048, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProfessionalLink", x => x.Id);
                    table.CheckConstraint("CK_professional_link_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_ProfessionalLink_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ProjectDetails",
                columns: table => new
                {
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Context = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    Problem = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    Role = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    Responsibilities = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    Constraints = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    TechnologyStack = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    Architecture = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    DecisionsAndTradeoffs = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    ChallengesAndImplementation = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    VerifiedOutcomes = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true),
                    LessonsLearned = table.Column<string>(type: "character varying(20000)", maxLength: 20000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectDetails", x => x.ContentVariantId);
                    table.ForeignKey(
                        name: "FK_ProjectDetails_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ResourceDetails",
                columns: table => new
                {
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    Format = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Attribution = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ResourceDetails", x => x.ContentVariantId);
                    table.ForeignKey(
                        name: "FK_ResourceDetails_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SkillGroup",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    ContentVariantId = table.Column<Guid>(type: "uuid", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SkillGroup", x => x.Id);
                    table.CheckConstraint("CK_skill_group_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_SkillGroup_content_variants_ContentVariantId",
                        column: x => x.ContentVariantId,
                        principalTable: "content_variants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SkillEntry",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    SkillGroupId = table.Column<Guid>(type: "uuid", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SkillEntry", x => x.Id);
                    table.CheckConstraint("CK_skill_order", "\"DisplayOrder\" >= 0");
                    table.ForeignKey(
                        name: "FK_SkillEntry_SkillGroup_SkillGroupId",
                        column: x => x.SkillGroupId,
                        principalTable: "SkillGroup",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CareerEntry_ContentVariantId_DisplayOrder",
                table: "CareerEntry",
                columns: new[] { "ContentVariantId", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CredentialEntry_ContentVariantId_Kind_DisplayOrder",
                table: "CredentialEntry",
                columns: new[] { "ContentVariantId", "Kind", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeSection_ContentVariantId_DisplayOrder",
                table: "HomeSection",
                columns: new[] { "ContentVariantId", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_HomeSection_MediaId",
                table: "HomeSection",
                column: "MediaId");

            migrationBuilder.CreateIndex(
                name: "IX_ProfessionalLink_ContentVariantId_DisplayOrder",
                table: "ProfessionalLink",
                columns: new[] { "ContentVariantId", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SkillEntry_SkillGroupId_DisplayOrder",
                table: "SkillEntry",
                columns: new[] { "SkillGroupId", "DisplayOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SkillGroup_ContentVariantId_DisplayOrder",
                table: "SkillGroup",
                columns: new[] { "ContentVariantId", "DisplayOrder" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CareerEntry");

            migrationBuilder.DropTable(
                name: "CredentialEntry");

            migrationBuilder.DropTable(
                name: "HomeContent");

            migrationBuilder.DropTable(
                name: "HomeSection");

            migrationBuilder.DropTable(
                name: "ProfessionalLink");

            migrationBuilder.DropTable(
                name: "ProjectDetails");

            migrationBuilder.DropTable(
                name: "ResourceDetails");

            migrationBuilder.DropTable(
                name: "SkillEntry");

            migrationBuilder.DropTable(
                name: "SkillGroup");
        }
    }
}

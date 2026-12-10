using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed record TaxonomyName(string Locale, string Name);
public sealed record TaxonomyWrite(Guid Version, TaxonomyName[] Names);

public static class TaxonomyEndpoints
{
    static readonly string[] Locales = ["fa", "en", "tr"];
    public static void MapTaxonomyEndpoints(this IEndpointRouteBuilder routes)
    {
        var g = routes.MapGroup("/api/v1/admin/taxonomy").WithTags("Taxonomy");
        Map<ContentCategory, ContentCategoryTranslation>(g, "categories", x => x.CategoryId, (x, id) => x.CategoryId = id);
        Map<ContentTag, ContentTagTranslation>(g, "tags", x => x.TagId, (x, id) => x.TagId = id);
        Map<ContentSeries, ContentSeriesTranslation>(g, "series", x => x.SeriesId, (x, id) => x.SeriesId = id);
    }
    static void Map<TEntity,TTranslation>(RouteGroupBuilder g, string path, Func<TTranslation,Guid> fk, Action<TTranslation,Guid> setFk)
        where TEntity:class,ITaxonomyEntity,new() where TTranslation:class,ITaxonomyTranslation,new()
    {
        g.MapGet($"/{path}", (int? page,int? pageSize,AppDbContext db,CancellationToken ct)=>List<TEntity,TTranslation>(page,pageSize,db,ct)).RequireAuthorization("AdminMfa");
        g.MapGet($"/{path}/{{id:guid}}", (Guid id,AppDbContext db,CancellationToken ct)=>Read<TEntity,TTranslation>(id,db,ct)).RequireAuthorization("AdminMfa");
        g.MapPost($"/{path}", (TaxonomyWrite req,ClaimsPrincipal actor,AppDbContext db,CancellationToken ct)=>Create<TEntity,TTranslation>(req,actor,db,fk,setFk,ct)).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        g.MapPut($"/{path}/{{id:guid}}", (Guid id,TaxonomyWrite req,[FromHeader(Name="If-Match")]string? match,ClaimsPrincipal actor,AppDbContext db,CancellationToken ct)=>Update<TEntity,TTranslation>(id,req,match,actor,db,fk,setFk,ct)).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        g.MapDelete($"/{path}/{{id:guid}}", (Guid id,[FromHeader(Name="If-Match")]string? match,ClaimsPrincipal actor,AppDbContext db,CancellationToken ct)=>Delete<TEntity,TTranslation>(id,match,actor,db,fk,ct)).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
    }
    static async Task<IResult> List<TEntity,TTranslation>(int? page,int? pageSize,AppDbContext db,CancellationToken ct) where TEntity:class,ITaxonomyEntity where TTranslation:class,ITaxonomyTranslation
    {
        if(page is <1||pageSize is <1 or >100)return Results.BadRequest(new{error="invalid_pagination"}); page??=1; pageSize??=50;
        var rows=await db.Set<TEntity>().AsNoTracking().OrderBy(x=>x.Id).Skip((page.Value-1)*pageSize.Value).Take(pageSize.Value).ToListAsync(ct);
        var ids=rows.Select(x=>x.Id).ToArray(); var fkName=typeof(TTranslation).GetProperties().Single(p=>p.Name.EndsWith("Id")&&p.PropertyType==typeof(Guid)).Name;
        var names=await db.Set<TTranslation>().AsNoTracking().Where(x=>ids.Contains(EF.Property<Guid>(x,fkName))).OrderBy(x=>x.Locale).ToListAsync(ct);
        return Results.Ok(rows.Select(x=>new{id=x.Id,version=x.Version,names=names.Where(n=>Fk(n)==x.Id).Select(n=>new{n.Locale,n.Name})}));
    }
    static async Task<IResult> Read<TEntity,TTranslation>(Guid id,AppDbContext db,CancellationToken ct) where TEntity:class,ITaxonomyEntity where TTranslation:class,ITaxonomyTranslation
    { var row=await db.Set<TEntity>().AsNoTracking().FirstOrDefaultAsync(x=>x.Id==id,ct); if(row is null)return Results.NotFound(); var fkName=typeof(TTranslation).GetProperties().Single(p=>p.Name.EndsWith("Id")&&p.PropertyType==typeof(Guid)).Name;var names=await db.Set<TTranslation>().AsNoTracking().Where(x=>EF.Property<Guid>(x,fkName)==id).OrderBy(x=>x.Locale).ToListAsync(ct); return Results.Ok(new{id=row.Id,version=row.Version,names=names.Select(x=>new{x.Locale,x.Name})}); }
    static async Task<IResult> Create<TEntity,TTranslation>(TaxonomyWrite req,ClaimsPrincipal actor,AppDbContext db,Func<TTranslation,Guid> fk,Action<TTranslation,Guid> setFk,CancellationToken ct) where TEntity:class,ITaxonomyEntity,new() where TTranslation:class,ITaxonomyTranslation,new()
    {
        if(!Valid(req))return Invalid(); var row=new TEntity(); db.Add(row); foreach(var n in req.Names){var t=new TTranslation{Locale=n.Locale,Name=n.Name.Trim()};setFk(t,row.Id);db.Add(t);} db.AuditRecords.Add(Audit(actor,"taxonomy.create",row.Id));
        try{await db.SaveChangesAsync(ct);}catch(DbUpdateException){return Results.Conflict(new{error="duplicate_name_or_locale"});} return Results.Created($"/api/v1/admin/taxonomy/{typeof(TEntity).Name}/{row.Id}",new{id=row.Id,version=row.Version});
    }
    static async Task<IResult> Update<TEntity,TTranslation>(Guid id,TaxonomyWrite req,string? match,ClaimsPrincipal actor,AppDbContext db,Func<TTranslation,Guid> fk,Action<TTranslation,Guid> setFk,CancellationToken ct) where TEntity:class,ITaxonomyEntity where TTranslation:class,ITaxonomyTranslation,new()
    {
        if(!Guid.TryParse(match?.Trim('"'),out var expected)||expected==Guid.Empty)return Results.StatusCode(428); if(!Valid(req))return Invalid();
        var row=await db.Set<TEntity>().FirstOrDefaultAsync(x=>x.Id==id,ct);if(row is null)return Results.NotFound();if(row.Version!=expected)return Results.Conflict(new{error="version_conflict"});
        var affected=await Affected<TEntity>(id,db,ct);if(affected.Any(x=>x.Status==PublicationStatus.Published))return Results.Conflict(new{error="published_content_exists"});
        var translations=await db.Set<TTranslation>().ToListAsync(ct);var current=translations.Where(x=>fk(x)==id).ToList();var now=DateTimeOffset.UtcNow;
        foreach(var x in current)db.Remove(x);foreach(var n in req.Names){var t=new TTranslation{Locale=n.Locale,Name=n.Name.Trim()};setFk(t,id);db.Add(t);}
        row.Version=Guid.NewGuid(); await Invalidate(affected,actor,db,now);db.AuditRecords.Add(Audit(actor,"taxonomy.update",id));
        try{await db.SaveChangesAsync(ct);}catch(DbUpdateConcurrencyException){return Results.Conflict(new{error="version_conflict"});}catch(DbUpdateException){return Results.Conflict(new{error="duplicate_name_or_locale"});}return Results.Ok(new{id,version=row.Version});
    }
    static async Task<IResult> Delete<TEntity,TTranslation>(Guid id,string? match,ClaimsPrincipal actor,AppDbContext db,Func<TTranslation,Guid> fk,CancellationToken ct) where TEntity:class,ITaxonomyEntity where TTranslation:class
    {
        if(!Guid.TryParse(match?.Trim('"'),out var expected)||expected==Guid.Empty)return Results.StatusCode(428);var row=await db.Set<TEntity>().FirstOrDefaultAsync(x=>x.Id==id,ct);if(row is null)return Results.NotFound();if(row.Version!=expected)return Results.Conflict(new{error="version_conflict"});
        var referenced=typeof(TEntity)==typeof(ContentCategory)?await db.ContentItems.AnyAsync(x=>x.CategoryId==id,ct):typeof(TEntity)==typeof(ContentSeries)?await db.ContentItems.AnyAsync(x=>x.SeriesId==id,ct):await db.Set<ContentItemTag>().AnyAsync(x=>x.TagId==id,ct);if(referenced)return Results.Conflict(new{error="taxonomy_referenced"});
        var affected=await Affected<TEntity>(id,db,ct);if(affected.Any(x=>x.Status==PublicationStatus.Published))return Results.Conflict(new{error="published_content_exists"});
        db.RemoveRange((await db.Set<TTranslation>().ToListAsync(ct)).Where(x=>fk(x)==id));db.Remove(row);await Invalidate(affected,actor,db,DateTimeOffset.UtcNow);db.AuditRecords.Add(Audit(actor,"taxonomy.delete",id));try{await db.SaveChangesAsync(ct);}catch(DbUpdateConcurrencyException){return Results.Conflict(new{error="version_conflict"});}return Results.NoContent();
    }
    static bool Valid(TaxonomyWrite r)=>r.Names is {Length:>0 and <=3}&&r.Names.All(x=>x is not null&&Locales.Contains(x.Locale)&&!string.IsNullOrWhiteSpace(x.Name)&&x.Name.Trim().Length<=120)&&r.Names.Select(x=>x.Locale).Distinct().Count()==r.Names.Length&&r.Names.Select(x=>x.Name.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).Count()==r.Names.Length;
    static IResult Invalid()=>Results.ValidationProblem(new Dictionary<string,string[]>{{"names",["Provide unique non-empty names of at most 120 characters for supported locales."]}});
    static Guid Fk<T>(T row)=> (Guid)(row!.GetType().GetProperties().First(p=>p.Name.EndsWith("Id")&&p.PropertyType==typeof(Guid)).GetValue(row)!);
    static AuditRecord Audit(ClaimsPrincipal p,string action,Guid id)=>new(){ActorId=Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier),out var a)?a:null,Action=action,EntityType="taxonomy",EntityId=id.ToString(),CreatedAt=DateTimeOffset.UtcNow};
    static async Task<List<ContentVariant>> Affected<TEntity>(Guid id,AppDbContext db,CancellationToken ct) where TEntity:class
    {if(typeof(TEntity)==typeof(ContentCategory))return await db.ContentVariants.Where(v=>v.ContentItem.CategoryId==id).ToListAsync(ct);if(typeof(TEntity)==typeof(ContentSeries))return await db.ContentVariants.Where(v=>v.ContentItem.SeriesId==id).ToListAsync(ct);return await db.ContentVariants.Where(v=>db.Set<ContentItemTag>().Any(t=>t.ContentItemId==v.ContentItemId&&t.TagId==id)).ToListAsync(ct);}
    static async Task Invalidate(List<ContentVariant> rows,ClaimsPrincipal actor,AppDbContext db,DateTimeOffset now){var ids=rows.Select(v=>v.ContentItemId).Distinct().ToArray();var items=await db.ContentItems.Where(i=>ids.Contains(i.Id)).ToListAsync();foreach(var i in items){i.Version=Guid.NewGuid();i.UpdatedAt=now;}foreach(var v in rows.Where(v=>v.Status==PublicationStatus.Review)){v.Status=PublicationStatus.Draft;v.Version=Guid.NewGuid();v.UpdatedAt=now;db.ContentRevisions.Add(new ContentRevision{ContentVariantId=v.Id,Version=v.Version,EditedBy=Guid.TryParse(actor.FindFirstValue(ClaimTypes.NameIdentifier),out var a)?a:null,SnapshotJson=System.Text.Json.JsonSerializer.Serialize(new{v.Locale,v.Slug,status=v.Status.ToString(),v.Title,v.Summary,v.Body,v.SeoTitle,v.SeoDescription,v.ImageAltText,v.IsFeatured,v.FeaturedOrder,v.HeroPrimaryActionLabel,v.HeroPrimaryActionHref,v.HeroSecondaryActionLabel,v.HeroSecondaryActionHref,v.PublishedAt}),CreatedAt=now});}}
}

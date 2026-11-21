using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace PersonalBranding.Api.Infrastructure;

/// <summary>Allows EF migrations to be generated without opening a database connection.</summary>
public sealed class AppDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(Environment.GetEnvironmentVariable("ConnectionStrings__Database")
                ?? "Host=127.0.0.1;Port=54329;Database=personalbranding;Username=personalbranding;Password=design-time-only")
            .Options;
        return new AppDbContext(options);
    }
}

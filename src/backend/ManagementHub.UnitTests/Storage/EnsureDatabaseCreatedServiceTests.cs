using System.Threading.Tasks;
using ManagementHub.Storage;
using ManagementHub.Storage.Database;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace ManagementHub.UnitTests.Storage;

public class EnsureDatabaseCreatedServiceTests
{
	[Fact]
	public async Task StartAsync_CreatesDatabaseBeforeSeedServiceRuns()
	{
		await using var connection = new SqliteConnection("Data Source=:memory:");
		await connection.OpenAsync();

		using var host = Host.CreateDefaultBuilder()
			.ConfigureServices((_, services) =>
			{
				services.AddDbContext<ManagementHubDbContext>(options => options.UseSqlite(connection));
				services.AddHostedService<EnsureDatabaseCreatedService>();
				services.AddHostedService<EnsureDatabaseSeededForTesting>();
			})
			.Build();

		await host.StartAsync();

		using var scope = host.Services.CreateScope();
		var dbContext = scope.ServiceProvider.GetRequiredService<ManagementHubDbContext>();
		Assert.True(await dbContext.NationalGoverningBodies.AnyAsync());

		await host.StopAsync();
	}
}

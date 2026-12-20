using System.Threading.Tasks;
using ManagementHub.Storage;
using ManagementHub.Storage.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Xunit;

namespace ManagementHub.UnitTests.Storage;

public class EnsureDatabaseCreatedServiceTests
{
	[Fact]
	public async Task StartAsync_CreatesAndSeedsDatabaseAcrossScopes()
	{
		using var host = Host.CreateDefaultBuilder()
			.ConfigureServices((_, services) =>
			{
				services.AddManagementHubStorage(inMemoryStorage: true, seedDatabase: true);
			})
			.Build();

		await host.StartAsync();

		using var scope = host.Services.CreateScope();
		var dbContext = scope.ServiceProvider.GetRequiredService<ManagementHubDbContext>();
		Assert.True(await dbContext.NationalGoverningBodies.AnyAsync());

		using var otherScope = host.Services.CreateScope();
		var otherDbContext = otherScope.ServiceProvider.GetRequiredService<ManagementHubDbContext>();
		Assert.Equal(
			await dbContext.NationalGoverningBodies.CountAsync(),
			await otherDbContext.NationalGoverningBodies.CountAsync());

		await host.StopAsync();
	}

	[Fact]
	public async Task StartAsync_UsesSeparateDatabasesForSeparateHosts()
	{
		using var firstHost = Host.CreateDefaultBuilder()
			.ConfigureServices((_, services) =>
				services.AddManagementHubStorage(inMemoryStorage: true, seedDatabase: false))
			.Build();
		using var secondHost = Host.CreateDefaultBuilder()
			.ConfigureServices((_, services) =>
				services.AddManagementHubStorage(inMemoryStorage: true, seedDatabase: false))
			.Build();

		await firstHost.StartAsync();
		await secondHost.StartAsync();

		using var firstScope = firstHost.Services.CreateScope();
		using var secondScope = secondHost.Services.CreateScope();
		var firstDbContext = firstScope.ServiceProvider.GetRequiredService<ManagementHubDbContext>();
		var secondDbContext = secondScope.ServiceProvider.GetRequiredService<ManagementHubDbContext>();

		await firstDbContext.Database.ExecuteSqlRawAsync("CREATE TABLE isolation_probe (id INTEGER)");
		await secondDbContext.Database.ExecuteSqlRawAsync("CREATE TABLE isolation_probe (id INTEGER)");

		await secondHost.StopAsync();
		await firstHost.StopAsync();
	}
}

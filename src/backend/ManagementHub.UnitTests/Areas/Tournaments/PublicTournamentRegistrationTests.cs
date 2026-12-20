using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using ManagementHub.Models.Abstraction.Contexts.Providers;
using ManagementHub.Models.Data;
using ManagementHub.Models.Domain.Tournament;
using ManagementHub.Models.Enums;
using ManagementHub.Service.Areas.Tournaments;
using ManagementHub.Storage;
using ManagementHub.Storage.Commands.Tournament;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace ManagementHub.UnitTests.Areas.Tournaments;

public class PublicTournamentRegistrationTests
{
	[Theory]
	[InlineData(true, false)]
	[InlineData(false, true)]
	public async Task PublicSnapshotAndResponses_IncludeRegistrationTypes(bool allowsIndividual, bool allowsTeam)
	{
		await using var connection = new SqliteConnection("Data Source=:memory:");
		await connection.OpenAsync();
		var options = new DbContextOptionsBuilder<ManagementHubDbContext>().UseSqlite(connection).Options;
		await using var dbContext = new ManagementHubDbContext(options);
		await dbContext.Database.EnsureCreatedAsync();

		var id = TournamentIdentifier.NewTournamentId();
		dbContext.Tournaments.Add(new Tournament
		{
			UniqueId = id.ToString(),
			Name = "Fantasy Tournament",
			Description = "Public tournament",
			StartDate = new DateOnly(2099, 1, 1),
			EndDate = new DateOnly(2099, 1, 2),
			Type = TournamentType.Fantasy,
			Country = "USA",
			City = "Portland",
			Organizer = "Organizer",
			IsRegistrationOpen = true,
			AllowsIndividualRegistration = allowsIndividual,
			AllowsTeamRegistration = allowsTeam,
		});
		await dbContext.SaveChangesAsync();

		var refresh = new RefreshPublicTournamentSnapshotCommand(dbContext, NullLogger<RefreshPublicTournamentSnapshotCommand>.Instance);
		await refresh.RefreshPublicTournamentSnapshot(CancellationToken.None);

		var provider = new Mock<ITournamentContextProvider>();
		provider.Setup(p => p.GetTournamentBannerUrisAsync(It.IsAny<IEnumerable<TournamentIdentifier>>(), It.IsAny<CancellationToken>()))
			.ReturnsAsync(new Dictionary<TournamentIdentifier, Uri?>());
		var controller = new PublicTournamentsController(
			dbContext, refresh, provider.Object, NullLogger<PublicTournamentsController>.Instance, Mock.Of<IWebHostEnvironment>())
		{
			ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
		};

		var detailResult = await controller.GetPublicTournamentById(id);
		var detail = Assert.IsType<TournamentViewModel>(Assert.IsType<OkObjectResult>(detailResult.Result).Value);
		Assert.Equal(allowsIndividual, detail.AllowsIndividualRegistration);
		Assert.Equal(allowsTeam, detail.AllowsTeamRegistration);

		var listResult = await controller.GetPublicTournaments();
		var tournaments = Assert.IsAssignableFrom<IEnumerable<TournamentViewModel>>(Assert.IsType<OkObjectResult>(listResult.Result).Value);
		var listed = Assert.Single(tournaments.Where(tournament => tournament.Id == id));
		Assert.Equal(allowsIndividual, listed.AllowsIndividualRegistration);
		Assert.Equal(allowsTeam, listed.AllowsTeamRegistration);
	}
}

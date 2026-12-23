using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading;
using System.Threading.Tasks;
using ManagementHub.Models.Abstraction.Commands;
using ManagementHub.Models.Abstraction.Commands.Mailers;
using ManagementHub.Models.Abstraction.Contexts.Providers;
using ManagementHub.Models.Abstraction.Services;
using ManagementHub.Models.Data;
using ManagementHub.Models.Domain.Tournament;
using ManagementHub.Models.Enums;
using ManagementHub.Service.Areas.Tournaments;
using ManagementHub.Service.Contexts;
using ManagementHub.Service.Services;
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

public class TournamentRankingVisibilityTests
{
	[Fact]
	public async Task Rankings_AreVisibleAnonymouslyOnlyForPublicTournaments()
	{
		await using var connection = new SqliteConnection("Data Source=:memory:");
		await connection.OpenAsync();
		await using var db = new ManagementHubDbContext(
			new DbContextOptionsBuilder<ManagementHubDbContext>().UseSqlite(connection).Options);
		await db.Database.EnsureCreatedAsync();

		var publicId = TournamentIdentifier.NewTournamentId();
		var privateId = TournamentIdentifier.NewTournamentId();
		var publicTournament = CreateTournament(publicId, false);
		var privateTournament = CreateTournament(privateId, true);
		var team = new Team { Name = "Winners", City = "Boston", Country = "USA" };
		db.Tournaments.AddRange(publicTournament, privateTournament);
		db.Teams.Add(team);
		db.TournamentTeamRankings.Add(new TournamentTeamRanking
		{
			Tournament = publicTournament,
			Team = team,
			RankingPosition = 1,
		});
		await db.SaveChangesAsync();

		var refresh = new RefreshPublicTournamentSnapshotCommand(db, NullLogger<RefreshPublicTournamentSnapshotCommand>.Instance);
		var controller = new TournamentsController(
			Mock.Of<IUserContextAccessor>(),
			Mock.Of<IUserContextProvider>(),
			Mock.Of<ITournamentContextProvider>(),
			Mock.Of<ITeamContextProvider>(),
			Mock.Of<IUpdateTournamentBannerCommand>(),
			Mock.Of<IUserDelicateInfoService>(),
			Mock.Of<ISendTournamentContactEmail>(),
			Mock.Of<ISendTournamentInviteEmail>(),
			refresh,
			Mock.Of<INotificationService>(),
			db,
			NullLogger<TournamentsController>.Instance)
		{
			ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
		};

		var publicResult = await controller.GetTournamentRankings(publicId);
		var rankings = Assert.IsAssignableFrom<IEnumerable<TournamentTeamRankingViewModel>>(
			Assert.IsType<OkObjectResult>(publicResult.Result).Value);
		var first = Assert.Single(rankings);
		Assert.Equal("Winners", first.TeamName);
		Assert.Equal(1, first.RankingPosition);

		var privateResult = await controller.GetTournamentRankings(privateId);
		Assert.IsType<NotFoundObjectResult>(privateResult.Result);

		controller.HttpContext.User = new ClaimsPrincipal(new ClaimsIdentity("test"));
		var authenticatedResult = await controller.GetTournamentRankings(privateId);
		Assert.IsType<OkObjectResult>(authenticatedResult.Result);

		await refresh.RefreshPublicTournamentSnapshot(CancellationToken.None);
		var provider = new Mock<ITournamentContextProvider>();
		provider.Setup(p => p.GetTournamentBannerUrisAsync(It.IsAny<IEnumerable<TournamentIdentifier>>(), It.IsAny<CancellationToken>()))
			.ReturnsAsync(new Dictionary<TournamentIdentifier, Uri?>());
		var publicController = new PublicTournamentsController(
			db, refresh, provider.Object, NullLogger<PublicTournamentsController>.Instance, Mock.Of<IWebHostEnvironment>())
		{
			ControllerContext = new ControllerContext { HttpContext = new DefaultHttpContext() },
		};
		var listResult = await publicController.GetPublicTournaments();
		var tournaments = Assert.IsAssignableFrom<IEnumerable<TournamentViewModel>>(
			Assert.IsType<OkObjectResult>(listResult.Result).Value);
		Assert.True(Assert.Single(tournaments).HasPublishedRanking);
	}

	private static Tournament CreateTournament(TournamentIdentifier id, bool isPrivate) => new()
	{
		UniqueId = id.ToString(),
		Name = "Tournament",
		Description = "Finished tournament",
		StartDate = new DateOnly(2026, 1, 1),
		EndDate = new DateOnly(2026, 1, 2),
		Type = TournamentType.Club,
		Country = "USA",
		City = "Boston",
		Organizer = "Organizer",
		IsPrivate = isPrivate,
	};
}

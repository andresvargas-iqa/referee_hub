import React from "react";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useGetTournamentRankingsQuery } from "../../../store/serviceApi";
import TournamentStandings from "./TournamentStandings";

jest.mock("../../../store/serviceApi", () => ({
  useGetTournamentRankingsQuery: jest.fn(),
}));

const mockRankings = useGetTournamentRankingsQuery as jest.Mock;

describe("TournamentStandings", () => {
  it("shows all published positions with podium distinctions", () => {
    mockRankings.mockReturnValue({
      data: [
        { teamId: "TM_1", teamName: "First", rankingPosition: 1 },
        { teamId: "TM_2", teamName: "Second", rankingPosition: 2 },
        { teamId: "TM_3", teamName: "Third", rankingPosition: 3 },
        { teamId: "TM_4", teamName: "Fourth", rankingPosition: 4 },
      ],
    });

    render(<MemoryRouter><TournamentStandings tournamentId="TR_1" /></MemoryRouter>);

    const standings = screen.getByRole("region", { name: "Final Standings" });
    expect(within(standings).getAllByRole("listitem")).toHaveLength(4);
    expect(within(standings).getByLabelText("gold - position 1")).toHaveClass("ranking-position--gold");
    expect(within(standings).getByLabelText("silver - position 2")).toHaveClass("ranking-position--silver");
    expect(within(standings).getByLabelText("bronze - position 3")).toHaveClass("ranking-position--bronze");
    expect(within(standings).getByLabelText("position 4")).not.toHaveClass("ranking-position--bronze");
    expect(within(standings).getByRole("link", { name: "First" })).toHaveAttribute("href", "/teams/TM_1");
  });

  it("hides the section when no rankings are published", () => {
    mockRankings.mockReturnValue({ data: [] });
    render(<MemoryRouter><TournamentStandings tournamentId="TR_1" /></MemoryRouter>);
    expect(screen.queryByRole("region", { name: "Final Standings" })).not.toBeInTheDocument();
  });

  it("shows an error when rankings cannot be loaded", () => {
    mockRankings.mockReturnValue({ isError: true });
    render(<MemoryRouter><TournamentStandings tournamentId="TR_1" /></MemoryRouter>);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load tournament standings.");
  });
});

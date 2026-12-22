import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { useGetTeamTournamentRankingsQuery } from "../store/serviceApi";
import TeamTournamentRankingsSection from "./TeamTournamentRankingsSection";

jest.mock("../store/serviceApi", () => ({
  useGetTeamTournamentRankingsQuery: jest.fn(),
}));

it("shows podium distinctions for the team's tournament finishes", () => {
  (useGetTeamTournamentRankingsQuery as jest.Mock).mockReturnValue({
    data: [
      { tournamentId: "TR_1", tournamentName: "Cup One", rankingPosition: 1 },
      { tournamentId: "TR_2", tournamentName: "Cup Two", rankingPosition: 2 },
      { tournamentId: "TR_3", tournamentName: "Cup Three", rankingPosition: 3 },
    ],
  });

  render(<MemoryRouter><TeamTournamentRankingsSection teamId="TM_1" /></MemoryRouter>);

  expect(screen.getByLabelText("gold - position 1")).toHaveClass("ranking-position--gold");
  expect(screen.getByLabelText("silver - position 2")).toHaveClass("ranking-position--silver");
  expect(screen.getByLabelText("bronze - position 3")).toHaveClass("ranking-position--bronze");
});

import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  useGetParticipantsQuery,
  useGetTournamentRankingsQuery,
  useSaveTournamentRankingsMutation,
} from "../../../store/serviceApi";
import TournamentRankingModal from "./TournamentRankingModal";

jest.mock("../../../store/serviceApi", () => ({
  useGetParticipantsQuery: jest.fn(),
  useGetTournamentRankingsQuery: jest.fn(),
  useSaveTournamentRankingsMutation: jest.fn(),
}));

const mockParticipants = useGetParticipantsQuery as jest.Mock;
const mockRankings = useGetTournamentRankingsQuery as jest.Mock;
const mockSave = useSaveTournamentRankingsMutation as jest.Mock;

describe("TournamentRankingModal", () => {
  beforeEach(() => {
    mockRankings.mockReturnValue({ data: [], refetch: jest.fn() });
    mockSave.mockReturnValue([jest.fn(), { isLoading: false }]);
  });

  it("only shows possible moves and updates podium positions when teams are reordered", async () => {
    mockParticipants.mockReturnValue({
      data: [
        { teamId: "TM_1", teamName: "Alpha" },
        { teamId: "TM_2", teamName: "Bravo" },
        { teamId: "TM_3", teamName: "Charlie" },
      ],
    });

    render(<TournamentRankingModal isOpen tournamentId="TR_1" onClose={jest.fn()} />);

    const rows = screen.getAllByRole("listitem");
    expect(within(rows[0]).queryByRole("button", { name: "Move Alpha up" })).not.toBeInTheDocument();
    expect(within(rows[0]).getByRole("button", { name: "Move Alpha down" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Move Bravo up" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Move Bravo down" })).toBeInTheDocument();
    expect(within(rows[1]).getByRole("button", { name: "Move Bravo up" })).toContainHTML('data-icon="arrow-up"');
    expect(within(rows[1]).getByRole("button", { name: "Move Bravo down" })).toContainHTML('data-icon="arrow-down"');
    expect(within(rows[2]).getByRole("button", { name: "Move Charlie up" })).toBeInTheDocument();
    expect(within(rows[2]).queryByRole("button", { name: "Move Charlie down" })).not.toBeInTheDocument();
    expect(within(rows[0]).getByLabelText("gold - position 1")).toHaveClass("ranking-position--gold");
    expect(within(rows[1]).getByLabelText("silver - position 2")).toHaveClass("ranking-position--silver");
    expect(within(rows[2]).getByLabelText("bronze - position 3")).toHaveClass("ranking-position--bronze");

    await userEvent.click(screen.getByRole("button", { name: "Move Bravo up" }));

    const reorderedRows = screen.getAllByRole("listitem");
    expect(within(reorderedRows[0]).getByText("Bravo")).toBeInTheDocument();
    expect(within(reorderedRows[0]).getByLabelText("gold - position 1")).toBeInTheDocument();
    expect(within(reorderedRows[0]).queryByRole("button", { name: "Move Bravo up" })).not.toBeInTheDocument();
    expect(within(reorderedRows[1]).getByText("Alpha")).toBeInTheDocument();
    expect(within(reorderedRows[1]).getByLabelText("silver - position 2")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Move Bravo down" }));
    expect(within(screen.getAllByRole("listitem")[1]).getByText("Bravo")).toBeInTheDocument();
  });

  it("shows no movement controls for a single team", () => {
    mockParticipants.mockReturnValue({ data: [{ teamId: "TM_1", teamName: "Alpha" }] });

    render(<TournamentRankingModal isOpen tournamentId="TR_1" onClose={jest.fn()} />);

    const row = screen.getByRole("listitem");
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();
    expect(within(row).getByLabelText("gold - position 1")).toBeInTheDocument();
  });
});

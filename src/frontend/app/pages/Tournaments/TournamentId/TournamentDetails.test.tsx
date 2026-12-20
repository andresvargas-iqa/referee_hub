import { render, screen } from "@testing-library/react";
import React from "react";

import { CurrentUserProvider } from "../../../CurrentUserContext";
import {
  useGetCurrentUserQuery,
  useGetManagedTeamsQuery,
  useGetPublicTournamentByIdQuery,
  useGetTournamentQuery,
  useGetTournamentInvitesQuery,
} from "../../../store/serviceApi";
import TournamentDetails from "./TournamentDetails";

jest.mock("../../../store/serviceApi", () => ({
  useGetTournamentQuery: jest.fn(),
  useGetTournamentManagersQuery: () => ({ data: [{ id: "U_1" }], isError: false }),
  useGetPublicTournamentByIdQuery: jest.fn(),
  useGetCurrentUserQuery: jest.fn(),
  useGetTournamentInvitesQuery: jest.fn(),
  useGetParticipantsQuery: () => ({ data: [], refetch: jest.fn() }),
  useGetManagedTeamsQuery: jest.fn(),
  useRespondToInviteMutation: () => [jest.fn()],
  useDeleteTournamentMutation: () => [jest.fn()],
}));

jest.mock("../../../utils/navigationUtils", () => ({
  useNavigationParams: () => ({ tournamentId: "TR_1" }),
  useNavigate: () => jest.fn(),
}));

jest.mock("./components", () => ({
  TournamentHeader: () => null,
  TournamentInfoCards: () => null,
  TournamentAboutSection: () => null,
  RosterManager: () => null,
}));

function mockModal() {
  const ReactActual = jest.requireActual("react");
  return { __esModule: true, default: ReactActual.forwardRef(() => null) };
}
jest.mock("./RegisterTournamentModal", () => mockModal());
jest.mock("./ContactOrganizerModal", () => mockModal());
jest.mock("../components/AddTournamentModal", () => mockModal());
jest.mock("./PlayerRegistrationsModal", () => mockModal());
jest.mock("./TeamRegistrationsModal", () => mockModal());
jest.mock("./VolunteerRegistrationsModal", () => mockModal());
jest.mock("./VolunteerRegistrationModal", () => mockModal());
jest.mock("./InviteTeamsModal", () => mockModal());
jest.mock("./AddTournamentManagerModal", () => mockModal());

const mockUseGetCurrentUserQuery = useGetCurrentUserQuery as jest.Mock;
const mockUseGetManagedTeamsQuery = useGetManagedTeamsQuery as jest.Mock;
const mockUseGetTournamentQuery = useGetTournamentQuery as jest.Mock;
const mockUseGetTournamentInvitesQuery = useGetTournamentInvitesQuery as jest.Mock;
const mockUseGetPublicTournamentByIdQuery = useGetPublicTournamentByIdQuery as jest.Mock;

const renderDetails = () =>
  render(
    <CurrentUserProvider>
      <TournamentDetails />
    </CurrentUserProvider>
  );

describe("TournamentDetails", () => {
  beforeEach(() => {
    mockUseGetTournamentQuery.mockReturnValue({
      data: {
        id: "TR_1",
        name: "Test Cup",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
        isRegistrationOpen: true,
      },
      isLoading: false,
      isError: false,
    });
    const currentUser = { userId: "U_1", roles: [{ roleType: "TournamentManager", tournament: "TR_1" }] };
    mockUseGetPublicTournamentByIdQuery.mockReturnValue({ data: undefined, isLoading: false, isError: false });
    mockUseGetCurrentUserQuery.mockReturnValue({
      data: currentUser,
      currentData: currentUser,
      isLoading: false,
      isError: false,
    });
    mockUseGetTournamentInvitesQuery.mockReturnValue({ data: [], refetch: jest.fn() });
  });

  it("lets a tournament manager who also manages teams register a team", () => {
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [{ teamId: "TM_1", teamName: "Yankees", ngb: "USA" }] });

    renderDetails();

    expect(screen.getByText("Manager Tools")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register for Tournament" })).toBeInTheDocument();
  });

  it("hides team registration for a tournament manager without managed teams", () => {
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [] });

    renderDetails();

    expect(screen.getByText("Manager Tools")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register for Tournament" })).not.toBeInTheDocument();
  });

  it("preserves individual registration options for a manager who manages teams", () => {
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [{ teamId: "TM_1", teamName: "Yankees", ngb: "USA" }] });
    mockUseGetTournamentQuery.mockReturnValue({
      data: {
        id: "TR_1",
        name: "Test Cup",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
        isRegistrationOpen: true,
        type: "Fantasy",
        allowsIndividualRegistration: true,
        allowsTeamRegistration: false,
      },
      isLoading: false,
      isError: false,
    });

    renderDetails();

    expect(screen.getByRole("button", { name: "Register Individually" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review Individual Registrations (0)" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /View Team Registrations/ })).not.toBeInTheDocument();
  });

  it("shows a manager's existing individual registration instead of a new registration button", () => {
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [{ teamId: "TM_1", teamName: "Yankees", ngb: "USA" }] });
    mockUseGetTournamentInvitesQuery.mockReturnValue({
      data: [{ participantId: "U_1", participantType: "player", status: "approved" }],
      refetch: jest.fn(),
    });

    renderDetails();

    expect(screen.getByText("Your individual registration is approved.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Register for Tournament" })).not.toBeInTheDocument();
  });

  it("preserves individual registration and volunteer actions for a non-manager", () => {
    const currentUser = { userId: "U_2", roles: [] };
    mockUseGetCurrentUserQuery.mockReturnValue({ data: currentUser, currentData: currentUser, isLoading: false, isError: false });
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [] });
    mockUseGetTournamentQuery.mockReturnValue({
      data: {
        id: "TR_1",
        name: "Test Cup",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
        isRegistrationOpen: true,
        isVolunteerRegistrationOpen: true,
      },
      isLoading: false,
      isError: false,
    });
    mockUseGetTournamentInvitesQuery.mockReturnValue({
      data: [{ participantId: "U_2", participantType: "player", status: "approved" }],
      refetch: jest.fn(),
    });

    renderDetails();

    expect(screen.getByText("Your individual registration is approved.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register as Volunteer" })).toBeInTheDocument();
    expect(screen.queryByText("Manager Tools")).not.toBeInTheDocument();
  });

  it("shows individual registration for an anonymous visitor to a public tournament", () => {
    mockUseGetCurrentUserQuery.mockReturnValue({ isLoading: false, isError: true, error: { status: 401 } });
    mockUseGetManagedTeamsQuery.mockReturnValue({ data: [] });
    mockUseGetPublicTournamentByIdQuery.mockReturnValue({
      data: {
        id: "TR_1",
        name: "Test Cup",
        startDate: "2099-01-01",
        endDate: "2099-01-02",
        isRegistrationOpen: true,
        allowsIndividualRegistration: true,
        allowsTeamRegistration: false,
      },
      isLoading: false,
      isError: false,
    });

    renderDetails();

    expect(screen.getByRole("button", { name: "Register Individually" })).toBeInTheDocument();
    expect(mockUseGetPublicTournamentByIdQuery).toHaveBeenCalledWith(
      { tournamentId: "TR_1" }, { skip: false }
    );
  });
});

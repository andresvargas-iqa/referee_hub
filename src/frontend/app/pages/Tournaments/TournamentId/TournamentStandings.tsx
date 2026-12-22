import React from "react";
import { Link } from "react-router-dom";
import RankingPosition from "../../../components/RankingPosition";
import { useGetTournamentRankingsQuery } from "../../../store/serviceApi";
import { createHref } from "../../../utils/navigationUtils";

type TournamentStandingsProps = {
  tournamentId: string;
};

const TournamentStandings = ({ tournamentId }: TournamentStandingsProps) => {
  const { data: rankings, isLoading, isError } = useGetTournamentRankingsQuery(
    { tournamentId },
    { skip: !tournamentId }
  );

  if (!isLoading && !isError && !rankings?.length) return null;

  return (
    <section className="card tournament-standings" aria-labelledby="tournament-standings-title">
      <h2 id="tournament-standings-title" className="card-title">Final Standings</h2>
      {isLoading && <p className="tournament-standings-message">Loading standings...</p>}
      {isError && <p className="tournament-standings-message" role="alert">Could not load tournament standings.</p>}
      {!isError && rankings && rankings.length > 0 && (
        <ol className="tournament-standings-list">
          {rankings.map((ranking) => (
            <li className="tournament-standings-row" key={ranking.teamId}>
              <RankingPosition position={ranking.rankingPosition} />
              {ranking.teamId ? (
                <Link to={createHref(`/teams/${ranking.teamId}`)} className="tournament-standings-team">
                  {ranking.teamName}
                </Link>
              ) : (
                <span className="tournament-standings-team">{ranking.teamName}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
};

export default TournamentStandings;

import React from "react";

type RankingPositionProps = {
  position?: number;
};

const RankingPosition = ({ position }: RankingPositionProps) => {
  const medal = position === 1 ? "gold" : position === 2 ? "silver" : position === 3 ? "bronze" : undefined;

  return (
    <span
      className={`ranking-position${medal ? ` ranking-position--${medal}` : ""}`}
      aria-label={position == null ? "Position unavailable" : `${medal ? `${medal} - ` : ""}position ${position}`}
    >
      {position ?? "—"}
    </span>
  );
};

export default RankingPosition;

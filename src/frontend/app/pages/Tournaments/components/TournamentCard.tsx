import React from "react";
import { TournamentType } from "../../../store/serviceApi";
import { LocationIcon } from "../../../components/icons";

interface TournamentCardProps {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  type: TournamentType | undefined;
  country: string;
  location: string;
  bannerImageUrl?: string;
  organizer?: string;
  hasPublishedRanking?: boolean;
  showVolunteerRegistrationBadge?: boolean;
  onClick?: () => void;
}

const getTournamentTypeName = (type?: TournamentType): string => {
  const labels: Record<TournamentType, string> = {
    Club: "Club Teams",
    National: "National Teams",
    Youth: "Youth Teams",
    Fantasy: "Fantasy Teams",
  };
  return type ? labels[type] : "Unknown";
};

const TournamentCard: React.FC<TournamentCardProps> = ({
  title,
  description,
  startDate,
  endDate,
  type,
  country,
  location,
  bannerImageUrl,
  organizer,
  hasPublishedRanking,
  showVolunteerRegistrationBadge,
  onClick,
}) => {
  const locationText = [location, country].filter(Boolean).join(", ");
  const typeName = getTournamentTypeName(type);
  const dateText = startDate === endDate ? startDate : `${startDate} - ${endDate}`;

  return (
    <div className="tournament-card" onClick={onClick}>
      <figure>
        <img
          src={bannerImageUrl || `https://placehold.co/600x400?text=${encodeURIComponent(title)}`}
          alt={title}
        />
      </figure>
      <div className="card-content">
        <div className="card-header">
          <span className="card-type">{typeName}</span>
          <span className="card-date">{dateText}</span>
        </div>
        {hasPublishedRanking && (
          <div className="card-ranking-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M8 3h8v4a4 4 0 0 1-8 0V3ZM8 5H5v1a4 4 0 0 0 3 4m8-5h3v1a4 4 0 0 1-3 4M12 11v5m-3 3h6m-5-3h4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Results available
          </div>
        )}
        {showVolunteerRegistrationBadge && (
          <div className="card-registration-badge">Searching for volunteers</div>
        )}
        <h2 className="card-title">{title}</h2>
        <p className="card-description">{description}</p>
        <div className="card-footer">
          <div className="card-location">
            <LocationIcon />
            <span>{locationText}</span>
          </div>
          {organizer && <div className="card-organizer">Organized by: {organizer}</div>}
        </div>
      </div>
    </div>
  );
};

export default TournamentCard;

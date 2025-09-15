export interface Player {
  id: string;
  name: string;
  isCaptain: boolean;
  isFemale?: boolean;
}

export interface Team {
  id: string;
  name: string;
  captain: Player;
  players: Player[];
}

export interface TeamDraft {
  teams: Team[];
  remainingPlayers: Player[];
}

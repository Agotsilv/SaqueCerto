import { Team } from "@/types/team";
import { Card } from "@/components/ui/card";
import { PlayerCard } from "./PlayerCard";
import { Crown } from "lucide-react";

interface TeamCardProps {
  team: Team;
}

const teamColors = [
  'bg-gradient-primary',
  'bg-gradient-secondary',
  'bg-gradient-success',
  'bg-red-500',
  'bg-purple-500',
  'bg-orange-500'
];

export const TeamCard = ({ team }: TeamCardProps) => {
  const idStr = typeof team?.id === 'string' ? team.id : String(team?.id ?? '0');
  const parsed = Number.parseInt(idStr, 10);
  const colorIndex = Number.isNaN(parsed) ? 0 : (parsed % teamColors.length);
  const teamColor = teamColors[colorIndex] ?? teamColors[0];

  return (
    <Card className="p-4 bg-card shadow-team transition-smooth">
      <div className={`${teamColor} p-4 rounded-lg mb-4`}>
        <div className="flex items-center gap-2 text-white">
          <Crown className="h-5 w-5" />
          <h2 className="text-lg font-bold">{team?.name ?? 'Time'}</h2>
        </div>
        {team?.captain && (
          <p className="text-white/90 text-sm mt-1">
            Capitão: {team.captain?.name ?? '—'}
          </p>
        )}
        <p className="text-white/80 text-xs mt-1">
          {(team?.players?.filter(Boolean).length) ?? 0} jogadores
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold text-card-foreground mb-2">Jogadores</h3>
        {(team?.players ?? [])
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .map((player, idx) => (
            <PlayerCard key={player.id ?? String(idx)} player={player} />
          ))}
      </div>
    </Card>
  );
};
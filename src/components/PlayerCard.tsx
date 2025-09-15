import { Player } from "@/types/team";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Crown, User } from "lucide-react";

interface PlayerCardProps {
  player: Player;
  teamColor?: string;
}

export const PlayerCard = ({ player, teamColor }: PlayerCardProps) => {
  return (
    <Card className="p-3 bg-card shadow-card transition-smooth hover:shadow-team">
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-full ${player.isCaptain ? 'bg-gradient-secondary' : 'bg-muted'}`}>
          {player.isCaptain ? (
            <Crown className="h-4 w-4 text-white" />
          ) : (
            <User className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-card-foreground">{player.name}</h3>
          <div className="flex gap-2 mt-1">
            {player.isCaptain && (
              <Badge variant="secondary" className="text-xs">
                Capitão
              </Badge>
            )}
            {player.isFemale && (
              <Badge variant="outline" className="text-xs">
                Mulher
              </Badge>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};
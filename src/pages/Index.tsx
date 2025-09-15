import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { Player, Team } from "@/types/team";
import { PlayerCard } from "@/components/PlayerCard";
import { TeamCard } from "@/components/TeamCard";
import { Plus, Shuffle, Users, Trophy, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [players, setPlayers] = useLocalStorage<Player[]>('football-players', []);
  const [teams, setTeams] = useLocalStorage<Team[]>('football-teams', []);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [isNewPlayerCaptain, setIsNewPlayerCaptain] = useState(false);
  const [isNewPlayerFemale, setIsNewPlayerFemale] = useState(false);
  const [teamSize, setTeamSize] = useLocalStorage<number>('football-team-size', 4);
  const { toast } = useToast();

  const addPlayer = () => {
    if (!newPlayerName.trim()) {
      toast({
        title: "Nome obrigatório",
        description: "Digite o nome do jogador",
        variant: "destructive"
      });
      return;
    }

    const player: Player = {
      id: Date.now().toString(),
      name: newPlayerName.trim(),
      isCaptain: isNewPlayerCaptain,
      isFemale: isNewPlayerFemale
    };

    setPlayers([...players, player]);
    setNewPlayerName('');
    setIsNewPlayerCaptain(false);
    setIsNewPlayerFemale(false);

    toast({
      title: "Jogador adicionado!",
      description: `${player.name} foi ${player.isCaptain ? 'adicionado como capitão' : 'adicionado à lista'}`,
    });
  };

  const removePlayer = (playerId: string) => {
    setPlayers(players.filter(p => p.id !== playerId));
    toast({
      title: "Jogador removido",
      description: "Jogador foi removido da lista",
    });
  };

  const shuffleArray = <T,>(array: T[]): T[] => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  const createTeams = () => {
    // Capitães marcados no cadastro
    const captains = players.filter(p => p.isCaptain);
    // Times existentes (podem já ter 2 ou 3 jogadores)
    const existingTeams: Team[] = teams.map((t, idx) => ({
      id: t.id ?? idx.toString(),
      name: t.name,
      captain: t.captain,
      players: [...t.players]
    }));
    // Jogadores já alocados em times existentes
    const assignedIds = new Set(existingTeams.flatMap(t => t.players.map(p => p.id)));
    // Jogadores não-capitães e que ainda não têm time
    const regularPlayers = players.filter(p => !p.isCaptain && !assignedIds.has(p.id));

    if (captains.length === 0) {
      // Sem capitães: criar N times e distribuir priorizando 1 mulher por time
      const shuffledAllPlayers = shuffleArray(players);
      const totalTeams = Math.ceil(shuffledAllPlayers.length / teamSize) || 1;
      const newTeams: Team[] = Array.from({ length: totalTeams }, (_, idx) => ({
        id: idx.toString(),
        name: `Time ${idx + 1}`,
        captain: undefined as unknown as Player, // definiremos ao adicionar o primeiro jogador
        players: []
      }));

      const women = shuffledAllPlayers.filter(p => p.isFemale);
      const others = shuffledAllPlayers.filter(p => !p.isFemale);

      // Alocar mulheres primeiro (uma por time quando possível)
      let wIndex = 0;
      for (let t = 0; t < newTeams.length && wIndex < women.length; t++) {
        if (newTeams[t].players.length < teamSize) {
          const player = women[wIndex++];
          newTeams[t].players.push(player);
          if (!newTeams[t].captain) newTeams[t].captain = player;
        }
      }

      // Preencher restantes com todos os jogadores remanescentes (mulheres sobrantes e demais)
      const remaining = [...women.slice(wIndex), ...others];
      let idx = 0;
      remaining.forEach((player) => {
        // escolher time com menos jogadores e ainda com vaga
        let candidateTuples = newTeams
          .map((t, i) => ({ team: t, index: i }))
          .filter(x => x.team.players.length < teamSize)
          .sort((a, b) => a.team.players.length - b.team.players.length);
        if (candidateTuples.length === 0) return;
        // priorizar encher todos menos o último antes de usar o último
        const nonLastWithSpace = candidateTuples.filter(x => x.index < newTeams.length - 1);
        if (nonLastWithSpace.length > 0) candidateTuples = nonLastWithSpace;
        const minSize = candidateTuples[0].team.players.length;
        const tied = candidateTuples.filter(x => x.team.players.length === minSize);
        const chosen = tied[Math.floor(Math.random() * tied.length)].team;
        chosen.players.push(player);
        if (!chosen.captain) chosen.captain = player;
        idx++;
      });

      // Aviso se não foi possível garantir 1 mulher em todos os times
      const teamsWithoutWoman = newTeams.filter(t => !t.players.some(p => p.isFemale)).length;
      if (teamsWithoutWoman > 0) {
        toast({
          title: "Aviso",
          description: `${teamsWithoutWoman} time(s) ficaram sem mulher por falta de jogadoras`,
          variant: "destructive"
        });
      }

      setTeams(newTeams);
      toast({
        title: "Times sorteados!",
        description: `${newTeams.length} times foram criados automaticamente`,
      });
      return;
    }

    if (regularPlayers.length === 0) {
      toast({
        title: "Erro no sorteio",
        description: "É necessário ter jogadores além dos capitães",
        variant: "destructive"
      });
      return;
    }

    // Embaralha apenas os novos jogadores a alocar
    const shuffledPlayers = shuffleArray(regularPlayers);
    const femalePlayers = shuffledPlayers.filter(p => p.isFemale);
    const nonFemalePlayers = shuffledPlayers.filter(p => !p.isFemale);

    // Base dos times: começa pelos já existentes
    const newTeams: Team[] = existingTeams.length > 0 ? existingTeams.map(t => ({
      id: t.id,
      name: t.name,
      captain: t.captain,
      players: [...t.players]
    })) : [];

    // Criar times para capitães que ainda não possuem time
    const captainIdsWithTeam = new Set(newTeams.map(t => t.captain.id));
    const captainsWithoutTeam = captains.filter(c => !captainIdsWithTeam.has(c.id));
    captainsWithoutTeam.forEach((captain, idx) => {
      const id = (newTeams.length + idx).toString();
      newTeams.push({ id, name: `Time ${newTeams.length + 1}`, captain, players: [captain] });
    });

    // Primeiro, garantir pelo menos 1 mulher por time quando possível
    const leftovers: Player[] = [];
    if (newTeams.length > 0) {
      // times que ainda não possuem mulher (considerando capitã e jogadores)
      const needsWoman = (t: Team) => {
        const hasWomanInPlayers = (t.players ?? []).some(p => p?.isFemale);
        const hasWomanCaptain = Boolean(t.captain?.isFemale);
        return !(hasWomanInPlayers || hasWomanCaptain);
      };

      // Alocar mulheres primeiro
      const fIndex = 0;
      const femaleQueue = [...femalePlayers];
      const teamsBySize = () => newTeams
        .filter(t => t.players.length < teamSize)
        .sort((a, b) => a.players.length - b.players.length);

      // Dar 1 mulher para cada time que precisa
      let candidates = teamsBySize().filter(needsWoman);
      while (femaleQueue.length > 0 && candidates.length > 0) {
        const player = femaleQueue.shift()!;
        const target = candidates[0];
        target.players.push(player);
        candidates = teamsBySize().filter(needsWoman);
      }

      // Aviso se faltaram mulheres para todos os times
      const teamsStillNeeding = newTeams.filter(needsWoman).length;
      if (teamsStillNeeding > 0) {
        toast({
          title: "Aviso",
          description: `${teamsStillNeeding} time(s) ficaram sem mulher por falta de jogadoras`,
          variant: "destructive"
        });
      }

      // Distribuir o restante (mulheres sobrantes e homens) por balanceamento
      const remainingQueue = [...femaleQueue, ...nonFemalePlayers];
      remainingQueue.forEach((player) => {
        let candidateTuples = newTeams
          .map((t, i) => ({ team: t, index: i }))
          .filter(x => x.team.players.length < teamSize)
          .sort((a, b) => a.team.players.length - b.team.players.length);
        if (candidateTuples.length === 0) {
          leftovers.push(player);
          return;
        }
        // priorizar encher todos menos o último antes de usar o último
        const nonLastWithSpace = candidateTuples.filter(x => x.index < newTeams.length - 1);
        if (nonLastWithSpace.length > 0) candidateTuples = nonLastWithSpace;
        const minSize = candidateTuples[0].team.players.length;
        const tied = candidateTuples.filter(x => x.team.players.length === minSize);
        const chosen = tied[Math.floor(Math.random() * tied.length)].team;
        chosen.players.push(player);
      });
    } else {
      // Não há times ainda: cria baseado em capitães obrigatoriamente
      // (caso extremo onde não havia times existentes e nenhum capitão com time)
      captains.forEach((captain, index) => {
        newTeams.push({ id: index.toString(), name: `Time ${index + 1}}`, captain, players: [captain] });
      });
      // após criar, reprocessa distribuição simples
      let teamIndex = 0;
      const allQueue = [...femalePlayers, ...nonFemalePlayers];
      allQueue.forEach((player, index) => {
        const target = newTeams.length === 0 ? 0 : teamIndex % newTeams.length;
        if (newTeams[target].players.length < teamSize) {
          newTeams[target].players.push(player);
        } else {
          leftovers.push(player);
        }
        teamIndex++;
      });
    }

    // Com os que sobraram, criar novos times no tamanho definido (teamSize)
    if (leftovers.length >= 1) {
      let nextId = newTeams.length; // continuar a numeração
      for (let i = 0; i < leftovers.length; i += teamSize) {
        const group = leftovers.slice(i, i + teamSize);
        if (group.length === 0) break;
        const captain = group[0];
        const newTeam: Team = {
          id: nextId.toString(),
          name: `Time ${nextId + 1}`,
          captain,
          players: group
        };
        newTeams.push(newTeam);
        nextId++;
      }
      // Zera leftovers pois todos foram alocados em novos times (último pode ficar incompleto)
      leftovers.length = 0;
    }

    setTeams(newTeams);

    toast({
      title: "Times sorteados!",
      description: `${newTeams.length} times foram criados com sucesso`,
    });

    if (leftovers.length > 0) {
      toast({
        title: "Jogador sem time",
        description: `1 jogador ficou sem formar dupla`,
        variant: "destructive"
      });
    }
  };

  const clearAll = () => {
    setPlayers([]);
    setTeams([]);
    toast({
      title: "Dados limpos",
      description: "Todos os jogadores e times foram removidos",
    });
  };

  const captains = players.filter(p => p.isCaptain);
  const regularPlayers = players.filter(p => !p.isCaptain);

  return (
    <div className="min-h-screen bg-gradient-background">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Trophy className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              SaqueCerto
            </h1>
          </div>
          <p className="text-muted-foreground">
            Adicione jogadores, marque os capitães e sorteie os times automaticamente
          </p>
        </div>

        {/* Add Player Form */}
        <Card className="p-6 mb-6 shadow-card">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Adicionar Jogador
          </h2>

          <div className="flex flex-col sm:flex-row gap-4">
            <Input
              placeholder="Nome do jogador"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addPlayer()}
              className="flex-1"
            />

            <div className="flex items-center space-x-2">
              <Checkbox
                id="captain"
                checked={isNewPlayerCaptain}
                onCheckedChange={(checked) => setIsNewPlayerCaptain(checked as boolean)}
              />
              <label
                htmlFor="captain"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Capitão
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isFemale"
                checked={isNewPlayerFemale}
                onCheckedChange={(checked) => setIsNewPlayerFemale(checked as boolean)}
              />
              <label
                htmlFor="isFemale"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Mulher
              </label>
            </div>

            <Button onClick={addPlayer} variant="sport" className="sm:w-auto w-full">
              <Plus className="h-4 w-4" />
              Adicionar
            </Button>
          </div>
        </Card>

        {/* Players List */}
        {players.length > 0 && (
          <Card className="p-6 mb-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Users className="h-5 w-5" />
                Jogadores ({players.length})
              </h2>

              <div className="flex gap-2 items-center flex-wrap justify-end">
                <div className="flex items-center gap-2">
                  <label className="text-sm text-muted-foreground whitespace-nowrap">Jogadores por time</label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={teamSize}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isNaN(v)) return;
                      const clamped = Math.min(10, Math.max(1, v));
                      setTeamSize(clamped);
                    }}
                    className="w-20"
                  />
                </div>
                <Button
                  onClick={createTeams}
                  variant="sport"
                  // disabled={captains.length === 0 || regularPlayers.length === 0}
                  className="gap-2"
                >
                  <Shuffle className="h-4 w-4" />
                  Sortear Times
                </Button>

                <Button onClick={clearAll} variant="destructive" size="sm">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {captains.length > 0 && (
              <div className="mb-4">
                <h3 className="font-semibold text-sm text-muted-foreground mb-2 uppercase tracking-wide">
                  Capitães ({captains.length})
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {captains.map((player) => (
                    <div key={player.id} className="flex items-center gap-2">
                      <PlayerCard player={player} />
                      <Button
                        onClick={() => removePlayer(player.id)}
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {regularPlayers.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2 uppercase tracking-wide">
                  Jogadores ({regularPlayers.length})
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {regularPlayers.map((player) => (
                    <div key={player.id} className="flex items-center gap-2">
                      <PlayerCard player={player} />
                      <Button
                        onClick={() => removePlayer(player.id)}
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Teams Display */}
        {teams.length > 0 && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">Times Sorteados</h2>
              <p className="text-muted-foreground">
                {teams.length} times • {players.length} jogadores total
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <TeamCard key={team.id} team={team} />
              ))}
            </div>
          </div>
        )}

        {players.length === 0 && (
          <Card className="p-8 text-center shadow-card">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum jogador cadastrado</h3>
            <p className="text-muted-foreground">
              Comece adicionando jogadores para criar seus times
            </p>
          </Card>
        )}
      </div>
    </div>
  );
};

export default Index;
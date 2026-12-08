// code/game-engine.ts - FRAGMENTA Narrative Game Engine
// Motor narrativo que gerencia estado de jogo, consequências e continuidade.
//
// CORREÇÕES DESTA REVISÃO:
// 1. applyConsequences agora aplica DE FATO todas as estatísticas:
//    health, sanity, corruption, soul_corruption (= corruption),
//    soul_binding (vai para Character.soulBinding), faction_reputation
//    (vai para a facção relevante), world_state e emotional_resonance.
//    Antes, só health/corruption/sanity eram aplicados.
// 2. A reação de facção NÃO usa mais sempre world.factions[0]:
//    resolveRelevantFaction escolhe por palavras-chave da ação, pelos
//    governantes do fragmento atual e, só em último caso, pela 1ª facção.
// 3. decisionHistory agora é o log canônico do motor E é mantido em
//    sincronia com protagonist.history.decisionsLog (os dois são
//    atualizados juntos em recordDecision). getDecisionHistory() expõe o log.
// 4. Resolução padrão: narrativa, sem dados (docs/MECHANICS.md).

import {
  Character,
  GameState,
  World,
  NPC,
  Decision,
  Consequence,
  BondMember,
  EngagementMetrics,
  Faction,
} from '../types';

/**
 * FragmentaEngine
 *
 * Motor central que orquestra o universo de FRAGMENTA.
 * Responsável por:
 * - Manter coerência narrativa
 * - Calcular e aplicar consequências
 * - Gerenciar vínculos e relacionamentos
 * - Rastrear evolução de personagens
 * - Garantir que nada é esquecido
 */
export class FragmentaEngine {
  private gameState: GameState;
  /**
   * Log canônico de decisões do motor. Mantido em sincronia com
   * protagonist.history.decisionsLog (ver recordDecision).
   */
  private decisionHistory: Decision[] = [];
  private latentConsequences: Consequence[] = [];
  private engagementMetrics: EngagementMetrics;
  /** Deslocamento acumulado do estado do mundo (efeitos `world_state`). */
  private worldStateShift = 0;
  /** Última ação resolvida — usada como contexto p/ resolver facções. */
  private lastActionDescription = '';

  constructor(protagonist: Character, world: World) {
    this.gameState = {
      protagonist,
      world,
      session: {
        startTime: new Date(),
        playTime: 0,
        currentFragment: world.fragments[0].id,
        narrator_notes: [],
        immersion_score: 0,
      },
      continuity: {
        previousSessions: [],
        permanentConsequences: [],
        deads_that_stay_dead: [],
      },
    };

    this.engagementMetrics = {
      emotional_investment: 0,
      narrative_tension: 0,
      relationship_depth: 0,
      world_coherence: 100,
      moral_complexity: 0,
    };
  }

  /**
   * RESOLVE ACTION
   * Resolve uma ação do protagonista aplicando:
   * 1. Lógica interna do mundo
   * 2. Estados (Corpo, Mente, Alma)
   * 3. Consequências imediatas e latentes
   * 4. Reações de NPCs
   * 5. Alterações em vínculos
   */
  public resolveAction(actionDescription: string): {
    narrativeResult: string;
    immediateConsequences: Consequence[];
    latentConsequences: Consequence[];
    worldReaction: string;
  } {
    const protagonist = this.gameState.protagonist;
    const world = this.gameState.world;
    this.lastActionDescription = actionDescription;

    // 1. Validar se a ação é possível dado os estados
    const canPerform = this.validateAction(actionDescription);
    if (!canPerform.possible) {
      return {
        narrativeResult: canPerform.reason,
        immediateConsequences: [],
        latentConsequences: [],
        worldReaction:
          'O mundo resiste. Seu corpo/mente/alma não permite isso.',
      };
    }

    // 2. Calcular consequências baseado em atributos
    const immediateEffects = this.calculateImmediateConsequences(
      actionDescription,
      protagonist
    );
    const latentEffects = this.calculateLatentConsequences(
      actionDescription,
      protagonist,
      world
    );

    // 3. Aplicar consequências
    this.applyConsequences(immediateEffects);
    this.latentConsequences.push(...latentEffects);

    // 4. Gerar reação do mundo
    const worldReaction = this.generateWorldReaction(
      actionDescription,
      immediateEffects,
      latentEffects
    );

    // 5. Registrar decisão
    this.recordDecision(actionDescription, immediateEffects, latentEffects);

    return {
      narrativeResult: this.narrativeDescription(actionDescription, canPerform),
      immediateConsequences: immediateEffects,
      latentConsequences: latentEffects,
      worldReaction,
    };
  }

  /**
   * VALIDATE ACTION
   * Verifica se uma ação é possível dado os estados do personagem.
   * Mantido do original: corpo em beira_colapso e mente dominada
   * BLOQUEIAM a ação; mente fragmentada DIFICULTA ações que exigem
   * clareza (negociação, diplomacia, reflexão).
   */
  private validateAction(
    action: string
  ): { possible: boolean; reason: string } {
    const states = this.gameState.protagonist.states;
    const a = action.toLowerCase();

    // Corpo: Pode agir fisicamente?
    if (states.body === 'beira_colapso') {
      return {
        possible: false,
        reason:
          'Seu corpo está à beira do colapso. Você mal consegue respirar.',
      };
    }

    // Mente: Pode raciocinar?
    if (states.mind === 'dominada') {
      return {
        possible: false,
        reason:
          'Uma vontade externa controla seus pensamentos. Você não é mais você.',
      };
    }

    // Se a ação requer clareza mental
    if (
      a.includes('negotiate') ||
      a.includes('negociar') ||
      a.includes('diplomacy') ||
      a.includes('diplomacia') ||
      a.includes('think') ||
      a.includes('pensar') ||
      a.includes('refletir')
    ) {
      if (states.mind === 'fragmentada') {
        return {
          possible: true,
          reason:
            'Você tenta negociar, mas seus pensamentos são confusos. Há momentos de lucidez.',
        };
      }
    }

    return { possible: true, reason: 'Ação validada.' };
  }

  /**
   * CALCULATE IMMEDIATE CONSEQUENCES
   * O que acontece nos próximos minutos/horas
   */
  private calculateImmediateConsequences(
    action: string,
    _protagonist: Character
  ): Consequence[] {
    const consequences: Consequence[] = [];
    const a = action.toLowerCase();

    // Se matou alguém
    if (a.includes('kill') || a.includes('matar')) {
      consequences.push({
        id: `imm-${Date.now()}-death`,
        type: 'immediate',
        description: 'Você matou. Sangue em suas mãos. Literalmente e metaforicamente.',
        affectedStatistic: 'soul_corruption',
        amount: 15,
      });

      // Corpo sofre consequência
      consequences.push({
        id: `imm-${Date.now()}-stamina`,
        type: 'immediate',
        description: 'O esforço físico cobra seu preço.',
        affectedStatistic: 'health',
        amount: -20,
      });
    }

    // Se fez promessa
    if (a.includes('promise') || a.includes('promete') || a.includes('prometer')) {
      consequences.push({
        id: `imm-${Date.now()}-promise`,
        type: 'immediate',
        description: 'Você fez um juramento. O mundo o ouve.',
        affectedStatistic: 'soul_binding',
        amount: 10,
      });
    }

    // Se usou magia de corrupção
    if (a.includes('dark magic') || a.includes('magia negra') || a.includes('ritual')) {
      consequences.push({
        id: `imm-${Date.now()}-corruption`,
        type: 'immediate',
        description: 'A magia negra flui por suas veias. Você sente a mudança.',
        affectedStatistic: 'corruption',
        amount: 20,
      });
    }

    return consequences;
  }

  /**
   * CALCULATE LATENT CONSEQUENCES
   * O que ressurge semanas/meses depois
   */
  private calculateLatentConsequences(
    action: string,
    _protagonist: Character,
    _world: World
  ): Consequence[] {
    const latent: Consequence[] = [];
    const a = action.toLowerCase();

    // Se matou alguém, seus aliados ressurgem
    if (a.includes('kill') || a.includes('matar')) {
      const faction = this.resolveRelevantFaction(action);
      latent.push({
        id: `latent-${Date.now()}-revenge`,
        type: 'latent',
        description:
          'A morte que você causou não é esquecida. Alguém procurará vingança.',
        affectedStatistic: 'faction_reputation',
        amount: -30,
        trigger:
          'Quando você menos espera, os aliados da vítima aparecem.',
        factionId: faction.id,
        target: faction.name,
      });
    }

    // Se fez voto com alguém
    if (a.includes('vow') || a.includes('voto')) {
      latent.push({
        id: `latent-${Date.now()}-bondecho`,
        type: 'latent',
        description:
          'O voto que você fez ecoa na magia do mundo. Consequências virão.',
        affectedStatistic: 'soul_binding',
        amount: 5,
        trigger:
          'Quando você quebrar esse voto ou precisar honrá-lo ao extremo.',
      });
    }

    return latent;
  }

  /**
   * RESOLVE RELEVANT FACTION
   * Escolhe a facção relevante para uma ação, nesta ordem:
   * 1. Palavras-chave da ação batendo com nome/metas/descrição da facção.
   * 2. Facção cujo líder governa o fragmento atual.
   * 3. Só em último caso, a primeira facção da lista (fallback documentado).
   */
  public resolveRelevantFaction(hint: string): Faction {
    const world = this.gameState.world;
    const h = hint.toLowerCase();

    const scored = world.factions.map((f) => {
      const hay = `${f.name} ${f.description} ${f.goals.join(' ')}`.toLowerCase();
      let score = 0;
      for (const word of h.split(/[^a-zà-ú0-9]+/).filter((w) => w.length >= 4)) {
        if (hay.includes(word)) score += 1;
      }
      // Palavras-chave conhecidas do mundo, caso a ação não cite o nome exato.
      if ((h.includes('igreja') || h.includes('inquisidor') || h.includes('chama') || h.includes('padre') || h.includes('herege')) && hay.includes('chama')) score += 3;
      if ((h.includes('neoncor') || h.includes('omnitech') || h.includes('syndicate') || h.includes('ghost')) && (hay.includes('syndicate') || hay.includes('omnitech'))) score += 3;
      if ((h.includes('elfo') || h.includes('aethermoor') || h.includes('sylvaine')) && hay.includes('aethermoor')) score += 3;
      if ((h.includes('chronus') || h.includes('tempo') || h.includes('loop')) && hay.includes('chronus')) score += 3;
      if ((h.includes('vácuo') || h.includes('vacuo') || h.includes('void') || h.includes('culto')) && hay.includes('void')) score += 3;
      return { faction: f, score };
    });
    scored.sort((x, y) => y.score - x.score);
    if (scored.length > 0 && scored[0].score > 0) return scored[0].faction;

    // 2. Facção do governante do fragmento atual.
    const current = world.fragments.find(
      (fr) => fr.id === this.gameState.session.currentFragment
    );
    if (current) {
      const byRuler = world.factions.find((f) => current.rulers.includes(f.leader));
      if (byRuler) return byRuler;
    }

    // 3. Último recurso (antes era o ÚNICO critério — o bug corrigido).
    return world.factions[0];
  }

  /**
   * APPLY CONSEQUENCES — CORRIGIDO
   * Aplica de fato TODAS as estatísticas. Antes, só health, corruption e
   * sanity tinham efeito; soul_corruption, soul_binding e
   * faction_reputation eram criadas e descartadas.
   */
  private applyConsequences(consequences: Consequence[]): void {
    const protagonist = this.gameState.protagonist;

    for (const consequence of consequences) {
      switch (consequence.affectedStatistic) {
        case 'health': {
          protagonist.health.current = Math.max(
            0,
            Math.min(protagonist.health.max, protagonist.health.current + consequence.amount)
          );
          protagonist.states.body = this.deriveBodyState(protagonist.health.current);
          break;
        }
        case 'corruption':
        case 'soul_corruption': {
          // soul_corruption É corrupção da alma: mesmo medidor.
          protagonist.corruption.current = Math.max(
            0,
            Math.min(protagonist.corruption.max, protagonist.corruption.current + consequence.amount)
          );
          protagonist.states.soul = this.deriveSoulState(protagonist.corruption.current, protagonist.corruption.max);
          break;
        }
        case 'sanity': {
          protagonist.sanity.current = Math.max(
            0,
            Math.min(protagonist.sanity.max, protagonist.sanity.current + consequence.amount)
          );
          protagonist.states.mind = this.deriveMindState(protagonist.sanity.current, protagonist.sanity.max);
          break;
        }
        case 'soul_binding': {
          protagonist.soulBinding = Math.max(
            0,
            Math.min(100, protagonist.soulBinding + consequence.amount)
          );
          break;
        }
        case 'faction_reputation': {
          const faction = consequence.factionId
            ? this.gameState.world.factions.find((f) => f.id === consequence.factionId)
            : this.resolveRelevantFaction(consequence.description);
          if (faction) {
            faction.playerReputation = Math.max(
              -100,
              Math.min(100, faction.playerReputation + consequence.amount)
            );
          }
          break;
        }
        case 'world_state': {
          this.worldStateShift += consequence.amount;
          this.gameState.session.narrator_notes.push(
            `O mundo mudou (${consequence.amount > 0 ? '+' : ''}${consequence.amount}): ${consequence.description}`
          );
          break;
        }
        case 'emotional_resonance': {
          this.engagementMetrics.emotional_investment = Math.max(
            0,
            Math.min(100, this.engagementMetrics.emotional_investment + consequence.amount)
          );
          break;
        }
        default: {
          this.gameState.session.narrator_notes.push(
            `Efeito registrado sem estatística conhecida ("${consequence.affectedStatistic}"): ${consequence.description}`
          );
          break;
        }
      }
    }
  }

  /** Aplica consequências vindas de fora do motor (quests, diálogos, combate). */
  public applyExternalConsequences(consequences: Consequence[]): void {
    this.applyConsequences(consequences);
  }

  /** Deriva o estado do Corpo a partir da vida atual (MECHANICS.md). */
  public deriveBodyState(healthCurrent: number): Character['states']['body'] {
    if (healthCurrent === 0) return 'beira_colapso';
    if (healthCurrent < 30) return 'debilitado';
    if (healthCurrent < 60) return 'ferido';
    return 'inteiro';
  }

  /** Deriva o estado da Mente a partir da sanidade atual (MECHANICS.md). */
  public deriveMindState(sanityCurrent: number, sanityMax: number): Character['states']['mind'] {
    const pct = (sanityCurrent / sanityMax) * 100;
    if (pct < 25) return 'dominada';
    if (pct < 50) return 'fragmentada';
    if (pct < 80) return 'abalada';
    return 'lúcida';
  }

  /** Deriva o estado da Alma a partir da corrupção atual (MECHANICS.md). */
  public deriveSoulState(corruptionCurrent: number, corruptionMax: number): Character['states']['soul'] {
    const pct = (corruptionCurrent / corruptionMax) * 100;
    if (pct < 25) return 'íntegra';
    if (pct < 50) return 'manchada';
    if (pct < 85) return 'corrompida';
    return 'transcendida';
  }

  /**
   * GENERATE WORLD REACTION
   * Como o mundo responde à ação do jogador
   */
  private generateWorldReaction(
    action: string,
    _immediate: Consequence[],
    _latent: Consequence[]
  ): string {
    const a = action.toLowerCase();
    let reaction = 'O mundo responde:';

    // Se matou em território de uma facção — a facção RELEVANTE, não a [0].
    if (a.includes('kill') || a.includes('matar')) {
      const faction = this.resolveRelevantFaction(action);
      reaction += `\nA facção '${faction.name}' toma conhecimento do ato.`;
    }

    // Se usou magia negra
    if (a.includes('dark magic') || a.includes('magia negra')) {
      reaction += '\nA magia negra deixa rastros no tecido da realidade.';
    }

    // Reação baseada em corrupção
    if (this.gameState.protagonist.states.soul === 'transcendida') {
      reaction +=
        '\nVocê transcendeu. O mundo te reconhece como algo diferente agora.';
    }

    return reaction;
  }

  /**
   * RECORD DECISION
   * Mantém histórico permanente — no log do motor E no histórico do
   * protagonista (os dois ficam sincronizados; é a mesma decisão).
   */
  private recordDecision(
    description: string,
    immediate: Consequence[],
    latent: Consequence[]
  ): void {
    const decision: Decision = {
      id: `decision-${Date.now()}-${this.decisionHistory.length}`,
      timestamp: Date.now(),
      description,
      option_chosen: description,
      immediate_effects: immediate,
      latent_effects: latent,
      witnesses: this.gameState.protagonist.bonds.harem
        .map((m) => m.id)
        .concat(this.gameState.protagonist.bonds.allies.map((a) => a.id)),
    };

    this.decisionHistory.push(decision);
    this.gameState.protagonist.history.decisionsLog.push(decision);
  }

  /** Histórico canônico de decisões do motor. */
  public getDecisionHistory(): Decision[] {
    return [...this.decisionHistory];
  }

  /** Consequências latentes ainda adormecidas. */
  public getLatentConsequences(): Consequence[] {
    return [...this.latentConsequences];
  }

  /**
   * RESTORE CONTINUITY — restaura o estado de continuidade salvo por
   * um save da CLI (src/cli.ts): decisões, consequências latentes,
   * mortos que permanecem mortos e consequências permanentes.
   * Usado SÓ ao carregar um save; nunca inventa dados novos.
   */
  public restoreContinuity(input: {
    decisions?: Decision[];
    latentConsequences?: Consequence[];
    deadThatStayDead?: string[];
    permanentConsequences?: Consequence[];
  }): void {
    this.decisionHistory = [...(input.decisions ?? [])];
    this.latentConsequences = [...(input.latentConsequences ?? [])];
    this.gameState.protagonist.history.decisionsLog = [...this.decisionHistory];
    this.gameState.continuity.deads_that_stay_dead = [
      ...(input.deadThatStayDead ?? []),
    ];
    this.gameState.continuity.permanentConsequences = [
      ...(input.permanentConsequences ?? []),
    ];
  }

  /** Deslocamento acumulado do estado do mundo. */
  public getWorldStateShift(): number {
    return this.worldStateShift;
  }

  /**
   * NARRATIVE DESCRIPTION
   * Gera descrição narrativa da ação
   */
  private narrativeDescription(
    action: string,
    validation: { possible: boolean; reason: string }
  ): string {
    if (!validation.possible) {
      return `${validation.reason}\n\nVocê é forçado a reconhecer suas limitações.`;
    }

    const a = action.toLowerCase();

    // Descrição épica baseada na ação
    if (a.includes('kill') || a.includes('matar')) {
      return `Você mata com precisão letal. Sangue respinga em seu rosto.
      
O corpo cai. A vida se extingue. Você é um assassino agora.`;
    }

    if (a.includes('negotiate') || a.includes('negociar')) {
      return `Você estende a mão. Suas palavras carregam peso.
      
A outra pessoa hesita. Ela reconhece algo em você que exige atenção.`;
    }

    if (a.includes('flee') || a.includes('fugir')) {
      return `Você corre. Seus pulmões queimam, suas pernas gritam.
      
Mas você escapa. Por agora.`;
    }

    return `Você age. O mundo responde.`;
  }

  /**
   * MANAGE BONDS
   * Modifica relacionamentos baseado em ações
   */
  public updateBond(
    bondMemberId: string,
    modifierAmount: number,
    reason: string
  ): void {
    const member = this.findBondMember(bondMemberId);
    if (!member) return;

    member.loyaltyScore = Math.max(
      -100,
      Math.min(100, member.loyaltyScore + modifierAmount)
    );

    // Atualizar estado do vínculo
    if (member.loyaltyScore < -50) {
      // Inimigo
      member.submissionLevel = 'none';
    } else if (member.loyaltyScore < 0) {
      // Abalado
      member.submissionLevel = 'partial';
    } else if (member.loyaltyScore > 50) {
      // Leal
      member.submissionLevel = 'complete';
    }

    // Registrar mudança
    this.gameState.protagonist.history.relationshipLog.push({
      timestamp: Date.now(),
      character_id: bondMemberId,
      shift: modifierAmount,
      reason,
      bond_status:
        modifierAmount > 0 ? 'strengthened' : 'weakened',
    });
  }

  /**
   * FIND BOND MEMBER
   * Localiza membro do harém ou aliado
   */
  private findBondMember(id: string): BondMember | undefined {
    const protagonist = this.gameState.protagonist;
    return (
      protagonist.bonds.harem.find((m) => m.id === id) ||
      protagonist.bonds.allies.find((a) => a.id === id)
    );
  }

  /**
   * GET ENGAGEMENT METRICS
   * Retorna métricas de engajamento (privadas ao narrador)
   */
  public getEngagementMetrics(): EngagementMetrics {
    return this.engagementMetrics;
  }

  /**
   * UPDATE ENGAGEMENT
   * Ajusta métricas baseado em eventos
   */
  public updateEngagement(changes: Partial<EngagementMetrics>): void {
    this.engagementMetrics = {
      ...this.engagementMetrics,
      ...changes,
    };
  }

  /**
   * GET GAME STATE
   * Retorna estado completo do jogo
   */
  public getGameState(): GameState {
    return this.gameState;
  }

  /**
   * TRIGGER LATENT CONSEQUENCE
   * Ressurge uma consequência latente quando apropriado
   */
  public triggerLatentConsequence(consequenceId: string): Consequence | null {
    const consequence = this.latentConsequences.find(
      (c) => c.id === consequenceId
    );
    if (!consequence) return null;

    this.applyConsequences([consequence]);
    this.latentConsequences = this.latentConsequences.filter(
      (c) => c.id !== consequenceId
    );
    this.gameState.continuity.permanentConsequences.push(consequence);

    return consequence;
  }

  /**
   * DEATH
   * Registra morte de personagem (permanentemente)
   */
  public recordDeath(
    npcId: string,
    npcName: string,
    cause: string,
    location: string
  ): void {
    // Mortos permanecem mortos: não registrar duas vezes.
    if (this.gameState.continuity.deads_that_stay_dead.includes(npcId)) return;
    this.gameState.continuity.deads_that_stay_dead.push(npcId);
    this.gameState.protagonist.history.deathLog.push({
      id: `death-${Date.now()}`,
      victim_id: npcId,
      victim_name: npcName,
      cause,
      date: this.gameState.world.time.currentDay,
      location,
      witnesses: this.gameState.protagonist.bonds.harem
        .map((m) => m.id)
        .concat(this.gameState.protagonist.bonds.allies.map((a) => a.id)),
      became_ghost: false,
      consequences: [],
    });
  }
}

/**
 * DialogueManager
 * Gerencia árvores de diálogo com NPCs (versão simples, por nós).
 * Para diálogos com memória, emoção e tom, use DialogueEngine
 * (code/dialogue-system.ts).
 */
export class DialogueManager {
  private currentDialogueNodeId: string = '';
  private dialogueHistory: string[] = [];

  public startDialogue(npc: NPC): string {
    this.currentDialogueNodeId = npc.dialogue.currentNodeId;
    this.dialogueHistory = [];
    return this.getNodeText(npc);
  }

  private getNodeText(npc: NPC): string {
    const node = npc.dialogue.nodes.find(
      (n) => n.id === this.currentDialogueNodeId
    );
    return node?.npcText || 'Silêncio.';
  }

  public selectResponse(
    npc: NPC,
    responseId: string
  ): { nextText: string; consequences: Consequence[] } {
    const node = npc.dialogue.nodes.find(
      (n) => n.id === this.currentDialogueNodeId
    );
    const response = node?.options.find((o) => o.id === responseId);

    if (!response) {
      return { nextText: 'Você não disse nada.', consequences: [] };
    }

    this.currentDialogueNodeId = response.nextNodeId;
    this.dialogueHistory.push(this.currentDialogueNodeId);

    const nextNode = npc.dialogue.nodes.find(
      (n) => n.id === this.currentDialogueNodeId
    );
    return {
      nextText: nextNode?.npcText || 'Silêncio final.',
      consequences: response.consequences,
    };
  }
}

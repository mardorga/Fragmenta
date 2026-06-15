// code/game-engine.ts - FRAGMENTA Narrative Game Engine
// Motor narrativo que gerencia estado de jogo, consequências e continuidade

import {
  Character,
  GameState,
  World,
  Fragment,
  NPC,
  Decision,
  Consequence,
  BondMember,
  EngagementMetrics,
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
  private decisionHistory: Decision[] = [];
  private latentConsequences: Consequence[] = [];
  private engagementMetrics: EngagementMetrics;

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
   * Verifica se uma ação é possível dado os estados do personagem
   */
  private validateAction(
    action: string
  ): { possible: boolean; reason: string } {
    const states = this.gameState.protagonist.states;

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
      action.includes('negotiate') ||
      action.includes('diplomacy') ||
      action.includes('think')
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
    protagonist: Character
  ): Consequence[] {
    const consequences: Consequence[] = [];

    // Se matou alguém
    if (action.toLowerCase().includes('kill') || action.includes('matar')) {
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
    if (
      action.toLowerCase().includes('promise') ||
      action.includes('promete')
    ) {
      consequences.push({
        id: `imm-${Date.now()}-promise`,
        type: 'immediate',
        description: 'Você fez um juramento. O mundo o ouve.',
        affectedStatistic: 'soul_binding',
        amount: 10,
      });
    }

    // Se usou magia de corrupção
    if (action.includes('dark magic') || action.includes('ritual')) {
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
    protagonist: Character,
    world: World
  ): Consequence[] {
    const latent: Consequence[] = [];

    // Se matou alguém, seus aliados ressurgem
    if (action.toLowerCase().includes('kill')) {
      latent.push({
        id: `latent-${Date.now()}-revenge`,
        type: 'latent',
        description:
          'A morte que você causou não é esquecida. Alguém procurará vingança.',
        affectedStatistic: 'faction_reputation',
        amount: -30,
        trigger:
          'Quando você menos espera, os aliados da vítima aparecem.',
      });
    }

    // Se fez voto com alguém
    if (action.includes('vow') || action.includes('voto')) {
      latent.push({
        id: `latent-${Date.now()}-bondecho`,
        type: 'latent',
        description:
          'O voto que você fez ecoa na magia do mundo. Conseqüências virão.',
        affectedStatistic: 'soul_binding',
        amount: 5,
        trigger:
          'Quando você quebrar esse voto ou precisar honrá-lo ao extremo.',
      });
    }

    return latent;
  }

  /**
   * APPLY CONSEQUENCES
   * Modifica estado do personagem
   */
  private applyConsequences(consequences: Consequence[]): void {
    const protagonist = this.gameState.protagonist;

    for (const consequence of consequences) {
      if (consequence.affectedStatistic === 'health') {
        protagonist.health.current = Math.max(
          0,
          protagonist.health.current + consequence.amount
        );

        // Atualizar estado do corpo
        if (protagonist.health.current === 0) {
          protagonist.states.body = 'beira_colapso';
        } else if (protagonist.health.current < 30) {
          protagonist.states.body = 'debilitado';
        } else if (protagonist.health.current < 60) {
          protagonist.states.body = 'ferido';
        } else {
          protagonist.states.body = 'inteiro';
        }
      }

      if (consequence.affectedStatistic === 'corruption') {
        protagonist.corruption.current = Math.min(
          protagonist.corruption.max,
          protagonist.corruption.current + consequence.amount
        );

        // Atualizar estado da alma
        const corruptionPercent =
          (protagonist.corruption.current / protagonist.corruption.max) * 100;
        if (corruptionPercent < 25) {
          protagonist.states.soul = 'íntegra';
        } else if (corruptionPercent < 50) {
          protagonist.states.soul = 'manchada';
        } else if (corruptionPercent < 85) {
          protagonist.states.soul = 'corrompida';
        } else {
          protagonist.states.soul = 'transcendida';
        }
      }

      if (consequence.affectedStatistic === 'sanity') {
        protagonist.sanity.current = Math.max(
          0,
          protagonist.sanity.current + consequence.amount
        );

        // Atualizar estado da mente
        const sanityPercent =
          (protagonist.sanity.current / protagonist.sanity.max) * 100;
        if (sanityPercent < 25) {
          protagonist.states.mind = 'dominada';
        } else if (sanityPercent < 50) {
          protagonist.states.mind = 'fragmentada';
        } else if (sanityPercent < 80) {
          protagonist.states.mind = 'abalada';
        } else {
          protagonist.states.mind = 'lúcida';
        }
      }
    }
  }

  /**
   * GENERATE WORLD REACTION
   * Como o mundo responde à ação do jogador
   */
  private generateWorldReaction(
    action: string,
    immediate: Consequence[],
    latent: Consequence[]
  ): string {
    const world = this.gameState.world;

    let reaction = 'O mundo responde:';

    // Se matou em território de uma facção
    if (action.includes('kill')) {
      const faction = world.factions[0]; // Simplificado
      reaction += `\nA facção '${faction.name}' toma conhecimento do ato.`;
    }

    // Se usou magia negra
    if (action.includes('dark magic')) {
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
   * Mantém histórico permanente
   */
  private recordDecision(
    description: string,
    immediate: Consequence[],
    latent: Consequence[]
  ): void {
    const decision: Decision = {
      id: `decision-${Date.now()}`,
      timestamp: Date.now(),
      description,
      option_chosen: description,
      immediate_effects: immediate,
      latent_effects: latent,
      witnesses: this.gameState.protagonist.bonds.harem
        .map((m) => m.id)
        .concat(this.gameState.protagonist.bonds.allies.map((a) => a.id)),
    };

    this.gameState.protagonist.history.decisionsLog.push(decision);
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

    // Descrição épica baseada na ação
    if (action.includes('kill')) {
      return `Você mata com precisão letal. Sangue respinga em seu rosto.
      
O corpo cai. A vida se extingue. Você é um assassino agora.`;
    }

    if (action.includes('negotiate')) {
      return `Você estende a mão. Suas palavras carregam peso.
      
A outra pessoa hesita. Ela reconhece algo em você que exige atenção.`;
    }

    if (action.includes('flee')) {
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
 * Gerencia árvores de diálogo com NPCs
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

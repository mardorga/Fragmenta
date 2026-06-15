// code/dialogue-system.ts - FRAGMENTA Dialogue Resolution System
// Sistema que gerencia conversas complexas com memória, emoção e consequência

import { NPC, DialogueNode, DialogueResponse, Consequence } from '../types';

/**
 * DialogueEngine
 * Gerencia fluxo de diálogo considerando:
 * - Estado emocional do NPC
 * - Histórico de relacionamento
 * - Conhecimento compartilhado
 * - Verdades reveladas vs. mentiras
 */
export class DialogueEngine {
  private npcMemory: Map<string, string[]> = new Map();
  private conversationHistory: ConversationRecord[] = [];

  constructor() {}

  /**
   * INITIATE DIALOGUE
   * Começa uma conversa com um NPC
   */
  public initiateDialogue(
    npc: NPC,
    playerState: { soul: string; body: string; mind: string }
  ): {
    initialText: string;
    availableResponses: DialogueOption[];
  } {
    // Ajustar tom baseado em relacionamento
    const toneModifier = this.calculateToneModifier(npc.trustScore);

    // Adicionar consideração do estado do jogador
    let initialText = npc.dialogue.nodes[0]?.npcText || 'Olá.';

    // Se jogador está muito corrompido, NPC reage com medo/revolta
    if (playerState.soul === 'transcendida') {
      initialText = `${npc.name} recua ligeiramente, seus olhos se dilatam.
      "Você... você mudou. Há algo diferente em você agora que me assusta."`;
    }

    // Se jogador está danificado
    if (playerState.body === 'debilitado' || playerState.body === 'beira_colapso') {
      initialText = `${npc.name} nota seu estado precário.
      "Você precisa de ajuda. O que aconteceu com você?" Há preocupação na voz dele/a.`;
    }

    const availableResponses = this.generateResponses(
      npc,
      npc.dialogue.nodes[0],
      npc.trustScore,
      playerState
    );

    return {
      initialText,
      availableResponses,
    };
  }

  /**
   * CALCULATE TONE MODIFIER
   * Ajusta tom do diálogo baseado em relacionamento
   */
  private calculateToneModifier(trustScore: number): string {
    if (trustScore < -50) return 'hostile';
    if (trustScore < -25) return 'cold';
    if (trustScore < 0) return 'wary';
    if (trustScore < 25) return 'neutral';
    if (trustScore < 50) return 'friendly';
    if (trustScore < 75) return 'intimate';
    return 'devoted';
  }

  /**
   * GENERATE RESPONSES
   * Cria opções de resposta dinâmicas baseado em contexto
   */
  private generateResponses(
    npc: NPC,
    node: DialogueNode,
    trustScore: number,
    playerState: { soul: string; body: string; mind: string }
  ): DialogueOption[] {
    const options: DialogueOption[] = [];

    // Opções base do nó
    node.options.forEach((opt) => {
      // Filtrar por limiar de confiança
      if (opt.requirementsCheck) {
        const skillValue = this.evaluateSkillCheck(
          opt.requirementsCheck,
          trustScore
        );
        if (!skillValue) return;
      }

      options.push({
        id: opt.id,
        text: opt.text,
        moralWeight: opt.moralWeight || 0,
        consequence_count: opt.consequences.length,
      });
    });

    // Opções dinâmicas baseado em corrupção
    if (playerState.soul === 'corrompida' || playerState.soul === 'transcendida') {
      options.push({
        id: `corrupt-${Date.now()}`,
        text: `[Usar Influência Sobrenatural] Você sentir você poderia forçar a verdade dele/a...`,
        moralWeight: -40,
        consequence_count: 2,
      });
    }

    // Opção universal: deixar
    options.push({
      id: 'leave-dialogue',
      text: 'Sair da conversa',
      moralWeight: 0,
      consequence_count: 0,
    });

    return options;
  }

  /**
   * EVALUATE SKILL CHECK
   * Verifica se jogador tem habilidade para uma opção
   */
  private evaluateSkillCheck(
    check: { type: string; dc: number },
    playerStat: number
  ): boolean {
    // Simplificado: se trustScore > DC, passa
    return playerStat > check.dc;
  }

  /**
   * SELECT RESPONSE
   * Processa seleção de resposta e gera consequências
   */
  public selectResponse(
    npc: NPC,
    responseId: string,
    currentNodeId: string
  ): {
    npcReaction: string;
    consequences: Consequence[];
    relationshipShift: number;
    nextNodeId: string;
  } {
    const currentNode = npc.dialogue.nodes.find((n) => n.id === currentNodeId);
    const response = currentNode?.options.find((o) => o.id === responseId);

    if (!response) {
      return {
        npcReaction: 'Silêncio constrangedor.',
        consequences: [],
        relationshipShift: -5,
        nextNodeId: currentNodeId,
      };
    }

    // Gerar reação do NPC
    const npcReaction = this.generateNPCReaction(npc, response, response.moralWeight || 0);

    // Calcular mudança de relacionamento
    const relationshipShift = this.calculateRelationshipShift(
      npc,
      response,
      response.moralWeight || 0
    );

    // Aplicar consequências
    const consequences = this.processConsequences(npc, response);

    // Registrar na história
    this.recordConversation(npc.id, currentNodeId, responseId, relationshipShift);

    return {
      npcReaction,
      consequences,
      relationshipShift,
      nextNodeId: response.nextNodeId,
    };
  }

  /**
   * GENERATE NPC REACTION
   * Gera reação narrativa do NPC
   */
  private generateNPCReaction(
    npc: NPC,
    response: DialogueResponse,
    moralWeight: number
  ): string {
    // Se resposta é moralmente ruim
    if (moralWeight < -20) {
      return `${npc.name} recua, seus olhos piscam em choque e desgosto.
      "Eu... não esperava isso de você." A decepção é palpável.`;
    }

    // Se resposta é moralmente boa
    if (moralWeight > 20) {
      return `${npc.name} sorri genuinamente.
      "Você é diferente. Você realmente se importa." Há admiração nos olhos dele/a.`;
    }

    // Se neutro
    return `${npc.name} processa sua resposta, avaliando.
    "Entendo."`;
  }

  /**
   * CALCULATE RELATIONSHIP SHIFT
   * Calcula mudança em relacionamento
   */
  private calculateRelationshipShift(
    npc: NPC,
    response: DialogueResponse,
    moralWeight: number
  ): number {
    let shift = 0;

    // Base: peso moral
    shift += moralWeight / 10;

    // Se alinha com valores do NPC
    if (npc.motivations.some((m) => response.text.includes(m))) {
      shift += 15;
    }

    // Se contradiz objetivos ocultos
    if (
      npc.hidden_agenda &&
      response.text.toLowerCase().includes(npc.hidden_agenda.toLowerCase())
    ) {
      shift -= 30;
    }

    return Math.round(shift);
  }

  /**
   * PROCESS CONSEQUENCES
   * Processa consequências da resposta
   */
  private processConsequences(
    npc: NPC,
    response: DialogueResponse
  ): Consequence[] {
    return (
      response.consequences?.map((c) => ({
        ...c,
        id: `dialogue-${Date.now()}-${Math.random()}`,
      })) || []
    );
  }

  /**
   * RECORD CONVERSATION
   * Registra conversa na memória
   */
  private recordConversation(
    npcId: string,
    nodeId: string,
    responseId: string,
    relationshipShift: number
  ): void {
    if (!this.npcMemory.has(npcId)) {
      this.npcMemory.set(npcId, []);
    }

    const memory = this.npcMemory.get(npcId)!;
    memory.push(`Node: ${nodeId} -> Response: ${responseId} (Shift: ${relationshipShift})`);

    this.conversationHistory.push({
      npcId,
      nodeId,
      responseId,
      relationshipShift,
      timestamp: Date.now(),
    });
  }

  /**
   * REVEAL SECRET
   * Revela segredo de NPC (se confiança permite)
   */
  public attemptSecretReveal(
    npc: NPC,
    trustScore: number
  ): {
    success: boolean;
    secret?: string;
    consequence?: Consequence;
  } {
    const secretThreshold = 60;

    if (trustScore < secretThreshold) {
      return {
        success: false,
      };
    }

    if (npc.secrets.length === 0) {
      return {
        success: true,
        secret: 'Ele/a já lhe contou tudo.',
      };
    }

    // Revelar primeiro segredo não revelado
    const secret = npc.secrets[0];

    return {
      success: true,
      secret,
      consequence: {
        id: `secret-${Date.now()}`,
        type: 'immediate',
        description: `${npc.name} revelou um segredo profundo. O peso da verdade afeta ambos.`,
        affectedStatistic: 'emotional_resonance',
        amount: 25,
      },
    };
  }
}

// Types para Dialogue
interface DialogueOption {
  id: string;
  text: string;
  moralWeight: number;
  consequence_count: number;
}

interface ConversationRecord {
  npcId: string;
  nodeId: string;
  responseId: string;
  relationshipShift: number;
  timestamp: number;
}

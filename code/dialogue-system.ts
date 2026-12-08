// code/dialogue-system.ts - FRAGMENTA Dialogue Resolution System
// Sistema que gerencia conversas complexas com memória, emoção e consequência.
//
// CORREÇÕES DESTA REVISÃO:
// 1. DialogueOption agora é o formato ÚNICO de types.ts (o formato local
//    com `consequence_count` foi removido). DialogueResponse é a opção
//    resolvida/escolhida.
// 2. O TOM calculado por trustScore (hostile/cold/wary/neutral/friendly/
//    intimate/devoted) AGORA ALTERA O TEXTO: cada tom envolve a fala do NPC
//    com uma moldura própria e também colore a reação dele. Antes, o tom
//    era calculado e descartado.
// 3. Texto com erro corrigido: "Você sentir você poderia forçar a verdade
//    dele/a..." -> "Você sente que poderia forçar a verdade dele/dela..."
// 4. Opções dinâmicas (influência sobrenatural, sair) agora são
//    DialogueOption completos, com nextNodeId e consequências reais.

import { NPC, DialogueNode, DialogueOption, DialogueResponse, Consequence } from '../types';

export type DialogueTone =
  | 'hostile'
  | 'cold'
  | 'wary'
  | 'neutral'
  | 'friendly'
  | 'intimate'
  | 'devoted';

/**
 * Moldura narrativa de cada tom. É isto que faz o tom calculado
 * APARECER no texto, em vez de só existir numa variável.
 */
const TONE_FRAMES: Record<DialogueTone, { opener: string; closer: string }> = {
  hostile: {
    opener: 'O tom é cortante, quase uma ameaça. Cada palavra soa como um aviso.',
    closer: 'Não há calor algum na voz. Só hostilidade contida.',
  },
  cold: {
    opener: 'A voz sai fria e distante, como se cada palavra custasse esforço.',
    closer: 'O gelo na voz não derrete.',
  },
  wary: {
    opener: 'Há cautela em cada palavra. Os olhos avaliam você sem parar.',
    closer: 'A desconfiança permanece no ar.',
  },
  neutral: {
    opener: '',
    closer: '',
  },
  friendly: {
    opener: 'O tom é caloroso, quase um convite.',
    closer: 'Há abertura genuína na voz.',
  },
  intimate: {
    opener: 'A voz baixa, confidencial, como se fosse um segredo só entre vocês dois.',
    closer: 'A proximidade é palpável.',
  },
  devoted: {
    opener: 'Há reverência na voz, uma devoção que beira o sagrado.',
    closer: 'A lealdade absoluta transborda em cada sílaba.',
  },
};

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
   * Começa uma conversa com um NPC. O tom (derivado da confiança)
   * é aplicado ao texto inicial — o NPC fala DIFERENTE conforme
   * confia ou desconfia de você.
   */
  public initiateDialogue(
    npc: NPC,
    playerState: { soul: string; body: string; mind: string }
  ): {
    initialText: string;
    availableResponses: DialogueOption[];
    tone: DialogueTone;
  } {
    const tone = this.calculateToneModifier(npc.trustScore);

    let initialText = npc.dialogue.nodes[0]?.npcText || 'Olá.';

    // Se jogador está muito corrompido, NPC reage com medo/revolta
    if (playerState.soul === 'transcendida') {
      initialText = `${npc.name} recua ligeiramente, seus olhos se dilatam.
      "Você... você mudou. Há algo diferente em você agora que me assusta."`;
    }

    // Se jogador está danificado
    if (playerState.body === 'debilitado' || playerState.body === 'beira_colapso') {
      initialText = `${npc.name} nota seu estado precário.
      "Você precisa de ajuda. O que aconteceu com você?" Há preocupação na voz dele/dela.`;
    }

    // O TOM ALTERA O TEXTO: envolve a fala com a moldura do tom.
    initialText = this.applyTone(initialText, tone, npc.name);

    const availableResponses = this.generateResponses(
      npc,
      npc.dialogue.nodes[0],
      npc.trustScore,
      playerState
    );

    return {
      initialText,
      availableResponses,
      tone,
    };
  }

  /**
   * CALCULATE TONE MODIFIER
   * Ajusta tom do diálogo baseado em relacionamento
   */
  public calculateToneModifier(trustScore: number): DialogueTone {
    if (trustScore < -50) return 'hostile';
    if (trustScore < -25) return 'cold';
    if (trustScore < 0) return 'wary';
    if (trustScore < 25) return 'neutral';
    if (trustScore < 50) return 'friendly';
    if (trustScore < 75) return 'intimate';
    return 'devoted';
  }

  /**
   * Aplica a moldura do tom ao texto do NPC.
   */
  public applyTone(text: string, tone: DialogueTone, _npcName: string): string {
    const frame = TONE_FRAMES[tone];
    const parts = [frame.opener, text, frame.closer].filter((p) => p !== '');
    return parts.join('\n');
  }

  /**
   * GENERATE RESPONSES
   * Cria opções de resposta dinâmicas baseado em contexto.
   * Retorna DialogueOption no formato único de types.ts.
   */
  private generateResponses(
    npc: NPC,
    node: DialogueNode | undefined,
    trustScore: number,
    playerState: { soul: string; body: string; mind: string }
  ): DialogueOption[] {
    const options: DialogueOption[] = [];
    if (!node) return options;

    // Opções base do nó (copiadas no formato unificado)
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
        nextNodeId: opt.nextNodeId,
        moralWeight: opt.moralWeight ?? 0,
        consequences: opt.consequences,
        requirementsCheck: opt.requirementsCheck,
      });
    });

    // Opções dinâmicas baseado em corrupção (texto corrigido para português)
    if (playerState.soul === 'corrompida' || playerState.soul === 'transcendida') {
      options.push({
        id: `corrupt-${Date.now()}`,
        text: '[Usar Influência Sobrenatural] Você sente que poderia forçar a verdade dele/dela...',
        nextNodeId: node.id,
        moralWeight: -40,
        consequences: [
          {
            id: `corrupt-${Date.now()}-a`,
            type: 'immediate',
            description: 'Você forçou a verdade com poder sobrenatural. Algo em você escurece.',
            affectedStatistic: 'soul_corruption',
            amount: 10,
          },
          {
            id: `corrupt-${Date.now()}-b`,
            type: 'immediate',
            description: 'Forçar uma mente cobra um preço da sua.',
            affectedStatistic: 'sanity',
            amount: -5,
          },
        ],
      });
    }

    // Opção universal: deixar
    options.push({
      id: 'leave-dialogue',
      text: 'Sair da conversa',
      nextNodeId: node.id,
      moralWeight: 0,
      consequences: [],
    });

    return options;
  }

  /**
   * EVALUATE SKILL CHECK
   * Verifica se jogador tem habilidade para uma opção.
   * Resolução narrativa (sem dados): compara o valor informado
   * (ex.: trustScore) com a dificuldade. Sem rolagem.
   */
  private evaluateSkillCheck(
    check: { type: string; dc: number },
    playerStat: number
  ): boolean {
    // Simplificado: se trustScore > DC, passa
    return playerStat > check.dc;
  }

  /**
   * Resolve uma resposta que pode ser dinâmica (não está nos nós):
   * influência sobrenatural e sair da conversa.
   */
  private resolveDynamicResponse(
    npc: NPC,
    responseId: string,
    currentNodeId: string
  ): DialogueResponse | null {
    if (responseId === 'leave-dialogue') {
      return {
        id: 'leave-dialogue',
        text: 'Sair da conversa',
        nextNodeId: currentNodeId,
        moralWeight: 0,
        consequences: [],
      };
    }
    if (responseId.startsWith('corrupt-')) {
      const node = npc.dialogue.nodes.find((n) => n.id === currentNodeId);
      const generated = node
        ? this.generateResponses(npc, node, npc.trustScore, {
            soul: 'corrompida',
            body: 'inteiro',
            mind: 'lúcida',
          }).find((o) => o.id.startsWith('corrupt-'))
        : undefined;
      if (generated) return generated;
      return {
        id: responseId,
        text: '[Usar Influência Sobrenatural] Você sente que poderia forçar a verdade dele/dela...',
        nextNodeId: currentNodeId,
        moralWeight: -40,
        consequences: [],
      };
    }
    return null;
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
    tone: DialogueTone;
  } {
    const tone = this.calculateToneModifier(npc.trustScore);
    const currentNode = npc.dialogue.nodes.find((n) => n.id === currentNodeId);
    const response: DialogueResponse | undefined =
      currentNode?.options.find((o) => o.id === responseId) ??
      this.resolveDynamicResponse(npc, responseId, currentNodeId) ??
      undefined;

    if (!response) {
      return {
        npcReaction: this.applyTone('Silêncio constrangedor.', tone, npc.name),
        consequences: [],
        relationshipShift: -5,
        nextNodeId: currentNodeId,
        tone,
      };
    }

    // Gerar reação do NPC (com o tom aplicado)
    const npcReaction = this.generateNPCReaction(npc, response, response.moralWeight ?? 0, tone);

    // Calcular mudança de relacionamento
    const relationshipShift = this.calculateRelationshipShift(
      npc,
      response,
      response.moralWeight ?? 0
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
      tone,
    };
  }

  /**
   * GENERATE NPC REACTION
   * Gera reação narrativa do NPC, colorida pelo tom atual.
   */
  private generateNPCReaction(
    npc: NPC,
    _response: DialogueResponse,
    moralWeight: number,
    tone: DialogueTone
  ): string {
    let base: string;
    // Se resposta é moralmente ruim
    if (moralWeight < -20) {
      base = `${npc.name} recua, seus olhos piscam em choque e desgosto.
      "Eu... não esperava isso de você." A decepção é palpável.`;
    } else if (moralWeight > 20) {
      // Se resposta é moralmente boa
      base = `${npc.name} sorri genuinamente.
      "Você é diferente. Você realmente se importa." Há admiração nos olhos dele/dela.`;
    } else {
      // Se neutro
      base = `${npc.name} processa sua resposta, avaliando.
      "Entendo."`;
    }
    return this.applyTone(base, tone, npc.name);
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
    _npc: NPC,
    response: DialogueResponse
  ): Consequence[] {
    return (
      response.consequences?.map((c) => ({
        ...c,
        id: `dialogue-${Date.now()}-${Math.floor(Math.random() * 1e9)}`,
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

  /** Memória que o NPC guarda de você (o que foi dito e o que mudou). */
  public getNpcMemory(npcId: string): string[] {
    return [...(this.npcMemory.get(npcId) ?? [])];
  }

  /** Histórico completo de conversas registradas. */
  public getConversationHistory(): ConversationRecord[] {
    return [...this.conversationHistory];
  }

  /**
   * RESTORE NPC MEMORY — restaura a memória que um NPC guarda de
   * você e o histórico de conversas de um save da CLI.
   * Usado SÓ ao carregar um save.
   */
  public restoreNpcMemory(npcId: string, entries: string[]): void {
    this.npcMemory.set(npcId, [...entries]);
  }

  /** RESTORE CONVERSATION HISTORY — restaura o histórico de conversas de um save. */
  public restoreConversationHistory(records: ConversationRecord[]): void {
    this.conversationHistory = [...records];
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
        secret: 'Ele/dela já lhe contou tudo.',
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
interface ConversationRecord {
  npcId: string;
  nodeId: string;
  responseId: string;
  relationshipShift: number;
  timestamp: number;
}

// code/quest-system.ts - FRAGMENTA Quest Management System
// Sistema que gerencia quests com ramificações, consequências latentes e integração narrativa.
//
// CORREÇÕES DESTA REVISÃO:
// 1. getActiveQuests() AGORA RETORNA as quests ativas: o QuestState guarda
//    o objeto Quest inteiro. Antes, o laço não adicionava nada e a função
//    sempre retornava lista vazia.
// 2. Progresso = objetivos_concluídos / TOTAL de objetivos da quest
//    (antes era fixo em 5). Objetivos já concluídos não contam duas vezes.
// 3. Descrição nobre corrigida para português: "O mundo recognizes your
//    virtue." -> "O mundo reconhece a sua virtude."
// 4. Consequências de facção agora carregam factionId (da quest).
// 5. Mantidas as 4 rotas com os multiplicadores originais:
//    standard 1x/1x · alternate 1,3x XP · noble 1,5x XP e 0,8x ouro
//    betrayal 1,2x XP, 1,5x ouro + "Favor de Inimigo Poderoso".

import { Quest, QuestObjective, Consequence, QuestRoute } from '../types';

/**
 * QuestEngine
 * Gerencia sistema de quests com foco em:
 * - Quests encadeadas
 * - Objetivos flexíveis
 * - Consequências permanentes
 * - Múltiplas rotas de conclusão
 */
export class QuestEngine {
  private activeQuests: Map<string, QuestState> = new Map();
  private questHistory: QuestCompletion[] = [];

  /**
   * INITIATE QUEST
   * Começa uma quest fornecida por NPC
   */
  public initiateQuest(quest: Quest): {
    accepted: boolean;
    questDescription: string;
    objectives: QuestObjective[];
  } {
    const questState: QuestState = {
      questId: quest.id,
      quest,
      status: 'active',
      startTime: Date.now(),
      progress: 0,
      objectivesCompleted: 0,
      completedObjectiveIds: [],
      routeTaken: 'standard',
    };

    this.activeQuests.set(quest.id, questState);

    return {
      accepted: true,
      questDescription: quest.description,
      objectives: quest.objectives,
    };
  }

  /**
   * UPDATE OBJECTIVE
   * Marca objetivo como completo e recalcula o progresso como
   * objetivos_concluídos / total_de_objetivos da quest.
   */
  public updateObjective(
    questId: string,
    objectiveId: string,
    completed: boolean
  ): {
    objectiveCompleted: boolean;
    progressMessage: string;
    questCompleted: boolean;
    progress: number;
  } {
    const questState = this.activeQuests.get(questId);
    if (!questState) {
      return {
        objectiveCompleted: false,
        progressMessage: 'Quest não encontrada.',
        questCompleted: false,
        progress: 0,
      };
    }

    const objective = questState.quest.objectives.find((o) => o.id === objectiveId);
    if (!objective) {
      return {
        objectiveCompleted: false,
        progressMessage: `Objetivo "${objectiveId}" não existe nesta quest.`,
        questCompleted: false,
        progress: questState.progress,
      };
    }

    if (completed && !questState.completedObjectiveIds.includes(objectiveId)) {
      objective.completed = true;
      questState.completedObjectiveIds.push(objectiveId);
      questState.objectivesCompleted = questState.completedObjectiveIds.length;
      const total = Math.max(1, questState.quest.objectives.length);
      questState.progress = Math.min(
        100,
        Math.round((questState.objectivesCompleted / total) * 100)
      );
    } else if (completed) {
      return {
        objectiveCompleted: true,
        progressMessage: `Objetivo já concluído. Progresso: ${questState.progress}%`,
        questCompleted: questState.progress >= 100,
        progress: questState.progress,
      };
    }

    // Verificar se quest está completa
    const questCompleted = questState.progress >= 100;

    return {
      objectiveCompleted: completed,
      progressMessage: `Progresso: ${questState.progress}% (${questState.objectivesCompleted}/${questState.quest.objectives.length} objetivos)`,
      questCompleted,
      progress: questState.progress,
    };
  }

  /** Progresso atual de uma quest (0-100), ou null se ela não existe. */
  public getQuestProgress(questId: string): {
    progress: number;
    completed: number;
    total: number;
    status: QuestState['status'];
  } | null {
    const s = this.activeQuests.get(questId);
    if (!s) return null;
    return {
      progress: s.progress,
      completed: s.objectivesCompleted,
      total: s.quest.objectives.length,
      status: s.status,
    };
  }

  /**
   * COMPLETE QUEST
   * Finaliza quest e aplica recompensas/consequências
   */
  public completeQuest(
    quest: Quest,
    routeTaken: QuestRoute
  ): {
    reward: {
      experience: number;
      gold: number;
      items: string[];
      relationshipModifiers: Map<string, number>;
    };
    consequences: Consequence[];
    latentConsequences: Consequence[];
  } {
    const questState = this.activeQuests.get(quest.id);
    if (!questState) {
      return { reward: { experience: 0, gold: 0, items: [], relationshipModifiers: new Map() }, consequences: [], latentConsequences: [] };
    }

    // Modificar recompensas baseado em rota
    const reward = this.calculateReward(quest, routeTaken);
    const consequences = this.generateConsequences(quest, routeTaken);
    const latentConsequences = this.generateLatentConsequences(quest, routeTaken);

    // Marcar como completa
    questState.status = 'completed';
    questState.routeTaken = routeTaken;

    // Registrar conclusão
    this.questHistory.push({
      questId: quest.id,
      questName: quest.title,
      completionTime: Date.now() - questState.startTime,
      routeTaken,
      consequences,
    });

    return {
      reward,
      consequences,
      latentConsequences,
    };
  }

  /**
   * CALCULATE REWARD
   * Calcula recompensas baseado em rota (multiplicadores originais)
   */
  private calculateReward(
    quest: Quest,
    routeTaken: QuestRoute
  ): {
    experience: number;
    gold: number;
    items: string[];
    relationshipModifiers: Map<string, number>;
  } {
    let experienceMultiplier = 1;
    let goldMultiplier = 1;
    const additionalItems: string[] = [];

    // Modificadores por rota
    if (routeTaken === 'noble') {
      experienceMultiplier = 1.5;
      goldMultiplier = 0.8; // Menos ouro, mais honra
    } else if (routeTaken === 'betrayal') {
      experienceMultiplier = 1.2;
      goldMultiplier = 1.5; // Mais ouro, menos honra
      additionalItems.push('Favor de Inimigo Poderoso');
    } else if (routeTaken === 'alternate') {
      experienceMultiplier = 1.3;
      goldMultiplier = 1;
    }

    return {
      experience: Math.floor(quest.reward.experience * experienceMultiplier),
      gold: Math.floor(quest.reward.gold * goldMultiplier),
      items: [...quest.reward.items.map((i) => i.name), ...additionalItems],
      relationshipModifiers: quest.reward.relationshipModifiers,
    };
  }

  /**
   * GENERATE CONSEQUENCES
   * Gera consequências imediatas da conclusão
   */
  private generateConsequences(
    quest: Quest,
    routeTaken: QuestRoute
  ): Consequence[] {
    const consequences: Consequence[] = [];

    if (routeTaken === 'betrayal') {
      consequences.push({
        id: `betrayal-${Date.now()}`,
        type: 'immediate',
        description: 'Você traiu quem os havia enviado. A confiança é perdida.',
        affectedStatistic: 'soul_corruption',
        amount: 15,
        factionId: quest.factionId,
      });
    }

    if (routeTaken === 'noble') {
      consequences.push({
        id: `noble-${Date.now()}`,
        type: 'immediate',
        description: 'Você agiu com honra. O mundo reconhece a sua virtude.',
        affectedStatistic: 'soul_corruption',
        amount: -5,
        factionId: quest.factionId,
      });
    }

    return consequences;
  }

  /**
   * GENERATE LATENT CONSEQUENCES
   * Gera consequências que ressurgem depois
   */
  private generateLatentConsequences(
    quest: Quest,
    routeTaken: QuestRoute
  ): Consequence[] {
    const latent: Consequence[] = [];

    if (routeTaken === 'betrayal') {
      latent.push({
        id: `latent-betrayal-${Date.now()}`,
        type: 'latent',
        description: 'Sua traição não será esquecida. Alguém procurará revanche.',
        affectedStatistic: 'faction_reputation',
        amount: -40,
        trigger: 'Quando você menos espera, a traição ressurge.',
        factionId: quest.factionId,
      });
    }

    if (routeTaken === 'alternate') {
      latent.push({
        id: `latent-alternate-${Date.now()}`,
        type: 'latent',
        description: 'Sua escolha alternativa criou ramificações no mundo.',
        affectedStatistic: 'world_state',
        amount: 10,
        trigger: 'Mundos alternativos começam a ecoar.',
      });
    }

    return latent;
  }

  /**
   * FAIL QUEST
   * Falha em quest com consequências
   */
  public failQuest(
    questId: string
  ): {
    failure: string;
    consequences: Consequence[];
  } {
    const questState = this.activeQuests.get(questId);
    if (!questState) {
      return {
        failure: 'Quest não encontrada.',
        consequences: [],
      };
    }

    questState.status = 'failed';

    return {
      failure: 'Você falhou. O mundo não esquecerá.',
      consequences: [
        {
          id: `failure-${Date.now()}`,
          type: 'immediate',
          description: 'Sua falha tem consequências duradouras.',
          affectedStatistic: 'faction_reputation',
          amount: -20,
          factionId: questState.quest.factionId,
        },
      ],
    };
  }

  /**
   * GET ACTIVE QUESTS — CORRIGIDO
   * Retorna as quests ativas (antes sempre retornava lista vazia).
   */
  public getActiveQuests(): Quest[] {
    const active: Quest[] = [];
    this.activeQuests.forEach((state) => {
      if (state.status === 'active') {
        active.push(state.quest);
      }
    });
    return active;
  }

  /**
   * GET QUEST HISTORY
   * Retorna histórico de quests completadas
   */
  public getQuestHistory(): QuestCompletion[] {
    return this.questHistory;
  }

  /**
   * RESTORE QUEST STATE — restaura uma quest salva pela CLI:
   * recria o estado ativo (ou concluído) com os objetivos já
   * completados e o progresso recalculado. Usado SÓ ao carregar
   * um save; nunca inventa objetivos novos.
   */
  public restoreQuestState(
    quest: Quest,
    completedObjectiveIds: string[],
    status: QuestState['status'] = 'active',
    routeTaken: QuestRoute = 'standard'
  ): void {
    const completed = completedObjectiveIds.filter((id) =>
      quest.objectives.some((o) => o.id === id)
    );
    for (const o of quest.objectives) o.completed = completed.includes(o.id);
    const total = Math.max(1, quest.objectives.length);
    this.activeQuests.set(quest.id, {
      questId: quest.id,
      quest,
      status,
      startTime: Date.now(),
      progress: Math.min(100, Math.round((completed.length / total) * 100)),
      objectivesCompleted: completed.length,
      completedObjectiveIds: completed,
      routeTaken,
    });
  }

  /** RESTORE QUEST HISTORY — restaura o histórico de quests concluídas de um save. */
  public restoreQuestHistory(history: QuestCompletion[]): void {
    this.questHistory = [...history];
  }
}

// Types para Quest System
interface QuestState {
  questId: string;
  quest: Quest;
  status: 'active' | 'completed' | 'failed' | 'abandoned';
  startTime: number;
  progress: number;
  objectivesCompleted: number;
  completedObjectiveIds: string[];
  routeTaken: QuestRoute;
}

interface QuestCompletion {
  questId: string;
  questName: string;
  completionTime: number;
  routeTaken: QuestRoute;
  consequences: Consequence[];
}

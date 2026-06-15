// code/quest-system.ts - FRAGMENTA Quest Management System
// Sistema que gerencia quests com ramificações, consequências latentes e integração narrativa

import { Quest, QuestObjective, Consequence } from '../types';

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
      status: 'active',
      startTime: Date.now(),
      progress: 0,
      objectivesCompleted: 0,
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
   * Marca objetivo como completo ou avança progresso
   */
  public updateObjective(
    questId: string,
    objectiveId: string,
    completed: boolean
  ): {
    objectiveCompleted: boolean;
    progressMessage: string;
    questCompleted: boolean;
  } {
    const questState = this.activeQuests.get(questId);
    if (!questState) {
      return {
        objectiveCompleted: false,
        progressMessage: 'Quest não encontrada.',
        questCompleted: false,
      };
    }

    if (completed) {
      questState.objectivesCompleted++;
      questState.progress = Math.min(
        100,
        (questState.objectivesCompleted / 5) * 100
      );
    }

    // Verificar se quest está completa
    const questCompleted = questState.progress >= 100;

    return {
      objectiveCompleted: completed,
      progressMessage: `Progresso: ${questState.progress}%`,
      questCompleted,
    };
  }

  /**
   * COMPLETE QUEST
   * Finaliza quest e aplica recompensas/consequências
   */
  public completeQuest(
    quest: Quest,
    routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble'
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
   * Calcula recompensas baseado em rota
   */
  private calculateReward(
    quest: Quest,
    routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble'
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
    routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble'
  ): Consequence[] {
    const consequences: Consequence[] = [];

    if (routeTaken === 'betrayal') {
      consequences.push({
        id: `betrayal-${Date.now()}`,
        type: 'immediate',
        description: 'Você traiu quem os havia enviado. A confiança é perdida.',
        affectedStatistic: 'soul_corruption',
        amount: 15,
      });
    }

    if (routeTaken === 'noble') {
      consequences.push({
        id: `noble-${Date.now()}`,
        type: 'immediate',
        description: 'Você agiu com honra. O mundo recognizes your virtue.',
        affectedStatistic: 'soul_corruption',
        amount: -5,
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
    routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble'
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
        },
      ],
    };
  }

  /**
   * GET ACTIVE QUESTS
   * Retorna quests ativas
   */
  public getActiveQuests(): Quest[] {
    const active: Quest[] = [];
    this.activeQuests.forEach((state) => {
      if (state.status === 'active') {
        // Retornar dados públicos da quest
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
}

// Types para Quest System
interface QuestState {
  questId: string;
  status: 'active' | 'completed' | 'failed' | 'abandoned';
  startTime: number;
  progress: number;
  objectivesCompleted: number;
  routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble';
}

interface QuestCompletion {
  questId: string;
  questName: string;
  completionTime: number;
  routeTaken: 'standard' | 'alternate' | 'betrayal' | 'noble';
  consequences: Consequence[];
}

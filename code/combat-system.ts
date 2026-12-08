// code/combat-system.ts - FRAGMENTA Narrative Conflict System
// Conflito narrativo estruturado SEM DADOS (docs/MECHANICS.md):
// declarar intenção -> apresentar obstáculo -> testar por lógica interna
// (atributos + estados + reputação + vínculos) -> resultado com custo.
//
// Este arquivo NÃO existia no repositório original — era um dos
// arquivos prometidos no README (code/combat-system.ts).
//
// REGRA PADRÃO: sem aleatoriedade. A função resolveConflict é
// determinística: mesmos atributos, estados e contexto = mesmo resultado.
// O modo d20 (resolveConflictD20) existe APENAS como opção explícita
// para quem quiser o estilo do prompt épico — nunca é o padrão.

import { Attributes, Character, Consequence } from '../types';

export type ConflictApproach =
  | 'força'
  | 'astúcia'
  | 'presença'
  | 'resolução'
  | 'vitalidade'
  | 'fuga'
  | 'negociação';

/** Qual atributo sustenta cada abordagem. */
export const APPROACH_ATTRIBUTE: Record<ConflictApproach, keyof Attributes> = {
  força: 'strength',
  astúcia: 'cunning',
  presença: 'presence',
  resolução: 'resolve',
  vitalidade: 'vitality',
  fuga: 'vitality',
  negociação: 'presence',
};

export interface ConflictIntent {
  description: string;
  approach: ConflictApproach;
  /** Se true, o conflito envolve poder sobrenatural (a alma corrompida ajuda, mas cobra). */
  supernatural?: boolean;
}

export interface ConflictObstacle {
  description: string;
  /** Dificuldade narrativa de 1 (trivial) a 5 (quase impossível). */
  difficulty: number;
  factionId?: string;
}

export interface ConflictContext {
  alliesPresent?: string[];
  reputationWithFaction?: number;
  /** Bônus narrativo extra (ex.: terreno, preparo, item). */
  situationalBonus?: number;
}

export type ConflictOutcome =
  | 'vitória plena'
  | 'vitória com custo'
  | 'falha com custo'
  | 'derrota';

export interface ConflictResult {
  outcome: ConflictOutcome;
  capability: number;
  difficulty: number;
  margin: number;
  narrative: string;
  consequences: Consequence[];
  costDescription: string;
  /** Preenchido só no modo d20 opcional. */
  d20Roll?: number;
}

function isPhysicalApproach(approach: ConflictApproach): boolean {
  return approach === 'força' || approach === 'vitalidade' || approach === 'fuga';
}

function isMentalApproach(approach: ConflictApproach): boolean {
  return approach === 'astúcia' || approach === 'presença' || approach === 'negociação';
}

/**
 * Capacidade narrativa do protagonista para este conflito:
 * atributo base + modificadores de estado, reputação e vínculos.
 */
export function computeCapability(
  protagonist: Character,
  intent: ConflictIntent,
  context: ConflictContext = {}
): { capability: number; modifiers: string[] } {
  const attributeKey = APPROACH_ATTRIBUTE[intent.approach];
  let capability = protagonist.attributes[attributeKey];
  const modifiers: string[] = [`${attributeKey} ${capability}`];

  const states = protagonist.states;
  if (states.body === 'beira_colapso') {
    return { capability: -99, modifiers: ['corpo à beira do colapso: incapaz de agir'] };
  }
  if (states.mind === 'dominada') {
    return { capability: -99, modifiers: ['mente dominada: incapaz de agir'] };
  }
  if (isPhysicalApproach(intent.approach)) {
    if (states.body === 'ferido') {
      capability -= 1;
      modifiers.push('corpo ferido: -1 físico');
    } else if (states.body === 'debilitado') {
      capability -= 2;
      modifiers.push('corpo debilitado: -2 físico');
    }
  }
  if (isMentalApproach(intent.approach) && states.mind === 'fragmentada') {
    capability -= 1;
    modifiers.push('mente fragmentada: -1 mental');
  }
  if (intent.supernatural && (states.soul === 'corrompida' || states.soul === 'transcendida')) {
    capability += 1;
    modifiers.push('alma corrompida/transcendida: +1 sobrenatural (com custo)');
  }
  if (context.reputationWithFaction !== undefined) {
    if (context.reputationWithFaction >= 30) {
      capability += 1;
      modifiers.push('reputação favorável: +1');
    } else if (context.reputationWithFaction <= -30) {
      capability -= 1;
      modifiers.push('reputação hostil: -1');
    }
  }
  const allies = context.alliesPresent ?? [];
  if (allies.length > 0) {
    const bonus = Math.min(2, allies.length);
    capability += bonus;
    modifiers.push(`aliados presentes (${allies.join(', ')}): +${bonus}`);
  }
  if (context.situationalBonus) {
    capability += context.situationalBonus;
    modifiers.push(`situação: +${context.situationalBonus}`);
  }
  return { capability, modifiers };
}

/**
 * RESOLVE CONFLICT — caminho padrão, narrativo, SEM DADOS.
 * margem = capacidade - dificuldade:
 *   >= +2 vitória plena · >= 0 vitória com custo
 *   == -1 falha com custo · <= -2 derrota.
 */
export function resolveConflict(
  protagonist: Character,
  intent: ConflictIntent,
  obstacle: ConflictObstacle,
  context: ConflictContext = {}
): ConflictResult {
  const difficulty = Math.max(1, Math.min(5, obstacle.difficulty));
  const { capability, modifiers } = computeCapability(protagonist, intent, context);
  const margin = capability - difficulty;

  let outcome: ConflictOutcome;
  let narrative: string;
  let costDescription = 'Nenhum custo.';
  const consequences: Consequence[] = [];

  if (capability <= -99) {
    outcome = 'derrota';
    narrative = `Você tenta ${intent.description}, mas seu estado não permite. ${modifiers.join('; ')}. O obstáculo — ${obstacle.description} — permanece intacto, e você paga por tentar.`;
    consequences.push({
      id: `conflict-${Date.now()}-incapaz`,
      type: 'immediate',
      description: 'Tentou agir além dos próprios limites.',
      affectedStatistic: 'health',
      amount: -10,
    });
    costDescription = 'Vida -10 por insistir além do limite.';
  } else if (margin >= 2) {
    outcome = 'vitória plena';
    narrative = `Você ${intent.description} com autoridade. ${obstacle.description} não é páreo: capacidade ${capability} contra dificuldade ${difficulty} (${modifiers.join('; ')}). O mundo reconhece a superioridade do gesto.`;
  } else if (margin >= 0) {
    outcome = 'vitória com custo';
    narrative = `Você ${intent.description} e vence — mas não de graça. ${obstacle.description} resiste até o fim. Capacidade ${capability} contra dificuldade ${difficulty} (${modifiers.join('; ')}).`;
    const stat = isPhysicalApproach(intent.approach) ? 'health' : 'sanity';
    consequences.push({
      id: `conflict-${Date.now()}-custo`,
      type: 'immediate',
      description: 'A vitória cobrou seu preço.',
      affectedStatistic: stat,
      amount: -10,
    });
    costDescription = `${stat === 'health' ? 'Vida' : 'Sanidade'} -10.`;
  } else if (margin === -1) {
    outcome = 'falha com custo';
    narrative = `Você ${intent.description}, mas ${obstacle.description} é demais por pouco. Capacidade ${capability} contra dificuldade ${difficulty} (${modifiers.join('; ')}). Você falha — e a falha deixa marca.`;
    consequences.push({
      id: `conflict-${Date.now()}-falha`,
      type: 'immediate',
      description: 'A falha deixou feridas.',
      affectedStatistic: 'health',
      amount: -20,
    });
    if (obstacle.factionId) {
      consequences.push({
        id: `conflict-${Date.now()}-rep`,
        type: 'latent',
        description: 'Sua derrota foi testemunhada. A notícia se espalha.',
        affectedStatistic: 'faction_reputation',
        amount: -10,
        trigger: 'Quando a facção voltar a lidar com você.',
        factionId: obstacle.factionId,
      });
    }
    costDescription = 'Vida -20 e reputação latente -10 com a facção.';
  } else {
    outcome = 'derrota';
    narrative = `Você ${intent.description} e é superado. ${obstacle.description} impõe sua lógica: capacidade ${capability} contra dificuldade ${difficulty} (${modifiers.join('; ')}). A derrota é total.`;
    consequences.push({
      id: `conflict-${Date.now()}-derrota`,
      type: 'immediate',
      description: 'Derrota total no confronto.',
      affectedStatistic: 'health',
      amount: -30,
    });
    if (obstacle.factionId) {
      consequences.push({
        id: `conflict-${Date.now()}-derrota-rep`,
        type: 'latent',
        description: 'A derrota humilhante será lembrada.',
        affectedStatistic: 'faction_reputation',
        amount: -15,
        trigger: 'Quando a facção voltar a lidar com você.',
        factionId: obstacle.factionId,
      });
    }
    costDescription = 'Vida -30 e reputação latente -15 com a facção.';
  }

  // Poder sobrenatural com alma corrompida/transcendida cobra corrupção.
  if (
    intent.supernatural &&
    (protagonist.states.soul === 'corrompida' || protagonist.states.soul === 'transcendida')
  ) {
    consequences.push({
      id: `conflict-${Date.now()}-poder`,
      type: 'immediate',
      description: 'O poder sobrenatural cobrou mais um pedaço de você.',
      affectedStatistic: 'corruption',
      amount: 5,
    });
    costDescription += ' Corrupção +5.';
  }

  return { outcome, capability, difficulty, margin, narrative, consequences, costDescription };
}

/**
 * RESOLVE CONFLICT D20 — MODO OPCIONAL, fora do padrão.
 * Para quem quiser o estilo do prompt épico (1d20 + modificador vs. DC).
 * NÃO é usado pelo motor padrão nem pelo demo. O `roll` pode ser
 * informado (para testes); sem ele, usa Math.random.
 */
export function resolveConflictD20(
  protagonist: Character,
  intent: ConflictIntent,
  obstacle: ConflictObstacle,
  context: ConflictContext = {},
  roll?: number
): ConflictResult {
  const d20 = roll ?? Math.floor(Math.random() * 20) + 1;
  const { capability, modifiers } = computeCapability(protagonist, intent, context);
  const dc = 8 + obstacle.difficulty * 2; // dificuldade 1->DC 10 ... 5->DC 18
  const total = d20 + capability;
  const margin = total - dc;

  const base = resolveConflict(protagonist, intent, obstacle, context);
  let outcome: ConflictOutcome;
  if (d20 === 20) outcome = 'vitória plena';
  else if (d20 === 1) outcome = 'derrota';
  else if (margin >= 5) outcome = 'vitória plena';
  else if (margin >= 0) outcome = 'vitória com custo';
  else if (margin >= -4) outcome = 'falha com custo';
  else outcome = 'derrota';

  return {
    ...base,
    outcome,
    margin,
    narrative:
      `[MODO D20 OPCIONAL] Rolagem: ${d20} + capacidade ${capability} = ${total} vs. DC ${dc} ` +
      `(${modifiers.join('; ')}). Resultado: ${outcome}. ` +
      base.narrative,
    d20Roll: d20,
  };
}

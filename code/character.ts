// code/character.ts - FRAGMENTA Character Creation
// Criação e validação do protagonista a partir do template
// (examples/characters/protagonist-template.md) e cálculo dos estados
// Corpo / Mente / Alma a partir de vida, sanidade e corrupção
// (docs/MECHANICS.md).
//
// Este arquivo NÃO existia no repositório original — era um dos
// arquivos prometidos no README (code/character.ts).

import {
  Attributes,
  BodyState,
  Character,
  MindState,
  SoulState,
  BondMember,
} from '../types';

/** Os 5 atributos do template (0-5 cada). */
export const ATTRIBUTE_NAMES: (keyof Attributes)[] = [
  'strength',
  'cunning',
  'presence',
  'resolve',
  'vitality',
];

export const ATTRIBUTE_LABELS: Record<keyof Attributes, string> = {
  strength: 'Força',
  cunning: 'Astúcia',
  presence: 'Presença',
  resolve: 'Resolução',
  vitality: 'Vitalidade',
};

/** Traços de personalidade do template (escolher até 3). */
export const TRAIT_OPTIONS = [
  'Ambicioso',
  'Compassivo',
  'Cautioso',
  'Impulsivo',
  'Leal',
  'Egoísta',
  'Curioso',
  'Arrogante',
  'Humilde',
  'Desconfiado',
  'Confiante',
  'Paranóico',
] as const;

/** Valores pessoais do template (ranquear 1-5). */
export const VALUE_OPTIONS = [
  'Honra',
  'Poder',
  'Família',
  'Verdade',
  'Sobrevivência',
  'Amor',
  'Conhecimento',
  'Justiça',
  'Liberdade',
  'Controle',
] as const;

/**
 * Moralidade inicial do template (Parte 5) -> corrupção inicial.
 * "Se um inocente fosse morto para salvar 10, você permitiria?"
 */
export const MORALITY_INITIAL_CORRUPTION: Record<MoralityChoice, number> = {
  puro: 0, // Nunca
  pragmatico: 10, // Apenas em absoluta necessidade
  cinzento: 25, // Talvez
  sombrio: 50, // Provavelmente
  cinico: 75, // Sim, sempre
};

export type MoralityChoice = 'puro' | 'pragmatico' | 'cinzento' | 'sombrio' | 'cinico';

/** Entrada de criação — espelha as 11 partes do template. */
export interface ProtagonistCreationInput {
  name: string;
  appearance?: string;
  ageBefore?: number;
  gender?: string;
  /** Profissão / vida antes da Fratura. */
  background: string;
  relationships?: string;
  greatestJoy?: string;
  greatestFear?: string;
  transitionMoment?: string;
  lastThought?: string;
  attributes: Partial<Attributes>;
  /** Valores ranqueados de 1 (menos importante) a 5 (mais importante). */
  values?: Record<string, number>;
  /** Até 3 traços (ver TRAIT_OPTIONS). */
  traits?: string[];
  morality: MoralityChoice;
  objectives?: string[];
  trauma?: string;
  secret?: string;
  guilt?: string;
  relationshipType?: string;
  attachmentPattern?: string;
  powerType?: string;
  playStyle?: string;
  tone?: string;
  motto?: string;
}

export interface CreationResult {
  character: Character;
  /** Problemas que impedem confiar na ficha (ainda assim ela é criada). */
  errors: string[];
  /** Ajustes feitos automaticamente (ex.: atributo fora de 0-5). */
  warnings: string[];
}

// ---------------------------------------------------------------------------
// Derivação de estados (MECHANICS.md)
// ---------------------------------------------------------------------------

export function deriveBodyState(healthCurrent: number): BodyState {
  if (healthCurrent <= 0) return 'beira_colapso';
  if (healthCurrent < 30) return 'debilitado';
  if (healthCurrent < 60) return 'ferido';
  return 'inteiro';
}

export function deriveMindState(sanityCurrent: number, sanityMax: number): MindState {
  const pct = (sanityCurrent / sanityMax) * 100;
  if (pct < 25) return 'dominada';
  if (pct < 50) return 'fragmentada';
  if (pct < 80) return 'abalada';
  return 'lúcida';
}

export function deriveSoulState(corruptionCurrent: number, corruptionMax: number): SoulState {
  const pct = (corruptionCurrent / corruptionMax) * 100;
  if (pct < 25) return 'íntegra';
  if (pct < 50) return 'manchada';
  if (pct < 85) return 'corrompida';
  return 'transcendida';
}

/** Recalcula e grava os três estados do personagem a partir dos medidores. */
export function deriveStates(character: Character): Character['states'] {
  character.states.body = deriveBodyState(character.health.current);
  character.states.mind = deriveMindState(character.sanity.current, character.sanity.max);
  character.states.soul = deriveSoulState(character.corruption.current, character.corruption.max);
  return character.states;
}

// ---------------------------------------------------------------------------
// Criação
// ---------------------------------------------------------------------------

function clampAttribute(value: number | undefined, label: string, warnings: string[]): number {
  if (value === undefined) return 0;
  if (!Number.isInteger(value) || value < 0 || value > 5) {
    warnings.push(`Atributo ${label} fora de 0-5 (${value}); ajustado para o intervalo.`);
    return Math.max(0, Math.min(5, Math.round(value)));
  }
  return value;
}

export function createProtagonist(input: ProtagonistCreationInput): CreationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.name || input.name.trim() === '') {
    errors.push('Nome é obrigatório (Parte 1 do template).');
  }
  if (!input.background || input.background.trim() === '') {
    errors.push('História de vida antes da Fratura é obrigatória (Parte 2).');
  }

  const traits = (input.traits ?? []).filter((t) => t.trim() !== '');
  if (traits.length > 3) {
    warnings.push(`Mais de 3 traços informados (${traits.length}); mantidos os 3 primeiros.`);
  }
  const unknownTraits = traits.filter((t) => !(TRAIT_OPTIONS as readonly string[]).includes(t));
  if (unknownTraits.length > 0) {
    warnings.push(`Traços fora da lista do template: ${unknownTraits.join(', ')}.`);
  }

  const values: Record<string, number> = {};
  for (const [key, value] of Object.entries(input.values ?? {})) {
    if (value < 1 || value > 5) {
      warnings.push(`Valor "${key}" fora de 1-5 (${value}); ajustado.`);
      values[key] = Math.max(1, Math.min(5, Math.round(value)));
    } else {
      values[key] = value;
    }
  }

  const attributes: Attributes = {
    strength: clampAttribute(input.attributes.strength, 'Força', warnings),
    cunning: clampAttribute(input.attributes.cunning, 'Astúcia', warnings),
    presence: clampAttribute(input.attributes.presence, 'Presença', warnings),
    resolve: clampAttribute(input.attributes.resolve, 'Resolução', warnings),
    vitality: clampAttribute(input.attributes.vitality, 'Vitalidade', warnings),
  };

  const initialCorruption = MORALITY_INITIAL_CORRUPTION[input.morality] ?? 25;

  const character: Character = {
    id: `protagonist-${Date.now()}`,
    name: input.name.trim() || 'O Estrangeiro',
    background: [
      input.background,
      input.appearance ? `Aparência: ${input.appearance}.` : '',
      input.ageBefore ? `Idade antes: ${input.ageBefore}.` : '',
      input.gender ? `Gênero: ${input.gender}.` : '',
      input.relationships ? `Relações: ${input.relationships}.` : '',
      input.greatestJoy ? `Maior alegria: ${input.greatestJoy}.` : '',
      input.greatestFear ? `Maior medo: ${input.greatestFear}.` : '',
      input.transitionMoment ? `Transição: ${input.transitionMoment}.` : '',
      input.lastThought ? `Último pensamento: ${input.lastThought}.` : '',
      input.trauma ? `Trauma: ${input.trauma}.` : '',
      input.secret ? `Segredo: ${input.secret}.` : '',
      input.guilt ? `Culpa: ${input.guilt}.` : '',
      traits.length > 0 ? `Traços: ${traits.slice(0, 3).join(', ')}.` : '',
      Object.keys(values).length > 0
        ? `Valores: ${Object.entries(values).map(([k, v]) => `${k} ${v}`).join(', ')}.`
        : '',
      (input.objectives ?? []).length > 0 ? `Objetivos: ${input.objectives!.join('; ')}.` : '',
      input.relationshipType ? `Relacionamento buscado: ${input.relationshipType}.` : '',
      input.attachmentPattern ? `Apego: ${input.attachmentPattern}.` : '',
      input.powerType ? `Poder buscado: ${input.powerType}.` : '',
      input.playStyle ? `Estilo de jogo: ${input.playStyle}.` : '',
      input.tone ? `Tom preferido: ${input.tone}.` : '',
      input.motto ? `Lema: ${input.motto}.` : '',
    ]
      .filter((p) => p !== '')
      .join('\n'),
    attributes,
    states: { body: 'inteiro', mind: 'lúcida', soul: 'íntegra' },
    health: { current: 100, max: 100 },
    sanity: { current: 100, max: 100 },
    corruption: { current: initialCorruption, max: 100 },
    soulBinding: 0,
    bonds: { harem: [], allies: [], enemies: [], rivals: [] },
    power: { type: 'mundane', abilities: [], rituals: [] },
    inventory: [],
    artifacts: [],
    history: { decisionsLog: [], deathLog: [], relationshipLog: [] },
  };

  deriveStates(character);
  return { character, errors, warnings };
}

/** Valida uma ficha já criada; devolve a lista de problemas (vazia = válida). */
export function validateProtagonist(character: Character): string[] {
  const errors: string[] = [];
  if (!character.name.trim()) errors.push('Nome vazio.');
  for (const key of ATTRIBUTE_NAMES) {
    const v = character.attributes[key];
    if (!Number.isInteger(v) || v < 0 || v > 5) {
      errors.push(`Atributo ${ATTRIBUTE_LABELS[key]} fora de 0-5: ${v}.`);
    }
  }
  if (character.health.current < 0 || character.health.current > character.health.max) {
    errors.push('Vida fora do intervalo 0-máximo.');
  }
  if (character.sanity.current < 0 || character.sanity.current > character.sanity.max) {
    errors.push('Sanidade fora do intervalo 0-máximo.');
  }
  if (character.corruption.current < 0 || character.corruption.current > character.corruption.max) {
    errors.push('Corrupção fora do intervalo 0-máximo.');
  }
  if (character.soulBinding < 0 || character.soulBinding > 100) {
    errors.push('Ligação da alma (soulBinding) fora de 0-100.');
  }
  for (const list of [character.bonds.harem, character.bonds.allies]) {
    for (const m of list) {
      if (m.intensity < 0 || m.intensity > 100) errors.push(`Vínculo ${m.name}: intensidade fora de 0-100.`);
      if (m.loyaltyScore < -100 || m.loyaltyScore > 100) errors.push(`Vínculo ${m.name}: lealdade fora de -100 a 100.`);
    }
  }
  return errors;
}

/** Adiciona um membro de vínculo (harém ou aliado) ao protagonista. */
export function addBondMember(
  character: Character,
  member: BondMember,
  kind: 'harem' | 'allies'
): void {
  // Compatibilidade: normaliza o campo antigo, se vier de um save antigo.
  if (member.vowtaken !== undefined && member.vowTaken === undefined) {
    member.vowTaken = member.vowtaken;
  }
  character.bonds[kind].push(member);
}

/** Resumo de uma linha da ficha, para o console do demo. */
export function summarizeProtagonist(character: Character): string {
  const a = character.attributes;
  return [
    `${character.name} — Corpo: ${character.states.body} | Mente: ${character.states.mind} | Alma: ${character.states.soul}`,
    `Vida ${character.health.current}/${character.health.max} · Sanidade ${character.sanity.current}/${character.sanity.max} · Corrupção ${character.corruption.current}/${character.corruption.max} · Ligação ${character.soulBinding}`,
    `Atributos — Força ${a.strength} · Astúcia ${a.cunning} · Presença ${a.presence} · Resolução ${a.resolve} · Vitalidade ${a.vitality}`,
    `Vínculos — Harém: ${character.bonds.harem.length} · Aliados: ${character.bonds.allies.length}`,
  ].join('\n');
}

// types.ts — FRAGMENTA Dark Fantasy RPG System
// Tipos e interfaces para o universo de FRAGMENTA.
//
// DECISÕES DESTA REVISÃO (motor local, ~/workspace/fragmenta):
// 1. Atributos: os 5 do template do protagonista — strength, cunning,
//    presence, resolve, vitality (0-5). O README prometia 6 atributos
//    clássicos diferentes (Força, Destreza, Constituição, Inteligência,
//    Sabedoria, Carisma). A decisão foi manter os 5, porque são os que o
//    template, o types.ts original e os sistemas realmente usam.
// 2. DialogueOption é UM só formato (o de types.ts é o canônico) e
//    DialogueResponse é a opção já resolvida/escolhida num diálogo.
// 3. `vowtaken` foi corrigido para `vowTaken`. O campo antigo segue
//    presente como opcional e depreciado, só para compatibilidade.
// 4. Resolução padrão: narrativa, sem dados (docs/MECHANICS.md). O modo
//    d20 do prompt épico existe apenas como função opcional em
//    code/combat-system.ts e NUNCA é o caminho padrão.

export type BodyState = 'inteiro' | 'ferido' | 'debilitado' | 'beira_colapso';
export type MindState = 'lúcida' | 'abalada' | 'fragmentada' | 'dominada';
export type SoulState = 'íntegra' | 'manchada' | 'corrompida' | 'transcendida';

/** Rotas de conclusão de quest (multiplicadores definidos em quest-system.ts). */
export type QuestRoute = 'standard' | 'alternate' | 'betrayal' | 'noble';

/**
 * Atributos do protagonista (0-5 cada).
 * strength = força física · cunning = astúcia · presence = presença
 * resolve = determinação · vitality = vitalidade.
 */
export interface Attributes {
  strength: number;
  cunning: number;
  presence: number;
  resolve: number;
  vitality: number;
}

export interface Character {
  id: string;
  name: string;
  background: string; // Origem no mundo real antes da ruptura

  // Atributos Fundamentais (0-5 cada — ver decisão 1 no cabeçalho)
  attributes: Attributes;

  // Estados Narrativos - FRAGMENTA
  states: {
    body: BodyState;
    mind: MindState;
    soul: SoulState;
  };

  // Saúde e Recursos
  health: {
    current: number;
    max: number;
  };
  sanity: {
    current: number;
    max: number;
  };
  corruption: {
    current: number;
    max: number; // Quando atinge max, alma muda de estado
  };

  /**
   * Ligação sobrenatural acumulada (0-100). É para onde vai o efeito
   * `soul_binding` das consequências — antes ele era criado mas nunca
   * aplicado a lugar nenhum.
   */
  soulBinding: number;

  // Vínculos - O Centro da Dinâmica Social
  bonds: {
    harem: BondMember[]; // Mulheres vinculadas
    allies: BondMember[]; // Homens leais
    enemies: string[]; // IDs de inimigos
    rivals: string[]; // IDs de rivais
  };

  // Poder e Influência
  power: {
    type: 'mundane' | 'magical' | 'divine' | 'corrupted';
    abilities: PowerAbility[];
    rituals: Ritual[];
  };

  // Inventory e Artefatos
  inventory: Item[];
  artifacts: Artifact[];

  // Histórico
  history: {
    decisionsLog: Decision[];
    deathLog: DeathRecord[];
    relationshipLog: RelationshipShift[];
  };
}

export interface BondMember {
  id: string;
  name: string;
  role: string;
  bondType: 'romantic' | 'platonic' | 'servant' | 'vassal' | 'consort';
  intensity: number; // 0-100, força do vínculo
  vowTaken: boolean;
  /** @deprecated Use `vowTaken`. Mantido só para compatibilidade com saves antigos. */
  vowtaken?: boolean;
  submissionLevel: 'none' | 'partial' | 'complete';
  rituals: VowRitual[];
  secrets: string[];
  loyaltyScore: number; // -100 a 100
}

export interface VowRitual {
  id: string;
  name: string;
  type: 'binding' | 'reinforcement' | 'sacrifice' | 'revelation';
  date: string;
  consequences: string[];
  witnessed: boolean;
}

export interface PowerAbility {
  id: string;
  name: string;
  description: string;
  type: 'combat' | 'persuasion' | 'knowledge' | 'supernatural' | 'binding';
  cost: 'health' | 'sanity' | 'corruption' | 'relationship';
  costAmount: number;
  requirements: string[];
  consequences: Consequence[];
}

export interface Ritual {
  id: string;
  name: string;
  description: string;
  components: string[];
  duration: string;
  effect: string;
  dangerLevel: 'safe' | 'risky' | 'fatal';
  prerequisite: string | null;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'artifact' | 'cursed';
  type: 'weapon' | 'armor' | 'consumable' | 'religious' | 'arcane' | 'mundane';
  weight: number;
  value: number;
  properties: ItemProperty[];
  cursed: boolean;
  owner: string | null;
}

export interface ItemProperty {
  name: string;
  effect: string;
  consequence?: string;
}

export interface Artifact {
  id: string;
  name: string;
  description: string;
  origin: string; // De qual fragmento / época
  power: string;
  curse?: string;
  bondedTo: string | null; // ID do personagem que o possui
  sacrificesRequired: number;
  timesActivated: number;
}

export interface Fragment {
  id: string;
  name: string;
  description: string;
  characteristics: string;
  technology_level: string;
  dominant_culture: string;
  dangers: string[];
  rulers: string[]; // NPCs que controlam
  laws: string[];
  connected_to: string[]; // IDs de outros fragmentos
}

export interface NPC {
  id: string;
  name: string;
  fragment: string; // Fragmento onde habita
  role: string;
  faction: string;
  description: string;
  personality: string;
  secrets: string[];
  motivations: string[];
  hidden_agenda: string | null;
  dialogue: DialogueTree;
  bond: BondMember | null; // Se vinculado ao protagonista
  trustScore: number; // -100 a 100
  deception_level: number; // 0-100, quanto dessa pessoa é mentira
}

export interface DialogueTree {
  nodes: DialogueNode[];
  currentNodeId: string;
  history: string[];
}

export interface DialogueNode {
  id: string;
  npcText: string;
  options: DialogueOption[];
  requiresKnowledge?: string;
  revealSecrets?: string[];
}

/**
 * Uma opção de diálogo JÁ ESCOLHIDA / resolvida: é o que o NPC reage,
 * o que muda o relacionamento e o que carrega as consequências.
 * É o formato que DialogueEngine.selectResponse recebe e devolve.
 */
export interface DialogueResponse {
  id: string;
  text: string;
  nextNodeId: string;
  moralWeight?: number; // Afeta corrupção da alma
  consequences: Consequence[];
}

/**
 * Opção de diálogo OFERECIDA ao jogador. Formato único e canônico:
 * é um DialogueResponse + um teste opcional de requisito.
 * (Antes havia dois formatos diferentes com o mesmo nome — um em
 * types.ts e outro local em dialogue-system.ts. Agora há só este.)
 */
export interface DialogueOption extends DialogueResponse {
  /** Teste opcional: exige que o valor informado (ex.: trustScore) supere o DC. */
  requirementsCheck?: { type: string; dc: number };
}

export interface World {
  name: string;
  fragments: Fragment[];
  time: {
    currentDay: number;
    currentHour: number;
    season: 'spring' | 'summer' | 'autumn' | 'winter';
  };
  factions: Faction[];
  deities: Deity[];
  events: WorldEvent[];
}

export interface Faction {
  id: string;
  name: string;
  description: string;
  leader: string; // NPC ID
  goals: string[];
  allies: string[];
  enemies: string[];
  playerReputation: number; // -100 a 100
  methods: 'diplomacy' | 'violence' | 'deception' | 'supernatural';
}

export interface Deity {
  id: string;
  name: string;
  description: string;
  domain: string[];
  worshippers: string[];
  isAlive: boolean;
  intervention_level: number; // 0-100
  alignment: 'good' | 'neutral' | 'evil' | 'alien';
  secrets: string[];
}

export interface WorldEvent {
  id: string;
  name: string;
  date: number;
  fragment: string;
  description: string;
  participants: string[];
  consequence: Consequence[];
  echoes: string[]; // Efeitos latentes
}

export interface Consequence {
  id: string;
  type: 'immediate' | 'latent';
  description: string;
  /**
   * Estatística afetada. Valores aplicados pelo motor:
   * health | sanity | corruption | soul_corruption (= corruption)
   * soul_binding | faction_reputation | world_state | emotional_resonance.
   */
  affectedStatistic: string;
  amount: number;
  trigger?: string; // Para latentes
  /** Facção afetada por `faction_reputation` (quando conhecida). */
  factionId?: string;
  /** Alvo humano/narrativo da consequência, quando houver. */
  target?: string;
}

export interface Decision {
  id: string;
  timestamp: number;
  description: string;
  option_chosen: string;
  immediate_effects: Consequence[];
  latent_effects: Consequence[];
  witnesses: string[];
}

export interface DeathRecord {
  id: string;
  victim_id: string;
  victim_name: string;
  cause: string;
  date: number;
  location: string;
  witnesses: string[];
  became_ghost: boolean;
  consequences: Consequence[];
}

export interface RelationshipShift {
  timestamp: number;
  character_id: string;
  shift: number;
  reason: string;
  bond_status: 'strengthened' | 'weakened' | 'broken' | 'transformed';
}

export interface GameState {
  protagonist: Character;
  world: World;
  session: {
    startTime: Date;
    playTime: number;
    currentFragment: string;
    narrator_notes: string[];
    immersion_score: number; // 0-100
  };
  continuity: {
    previousSessions: SessionRecord[];
    permanentConsequences: Consequence[];
    deads_that_stay_dead: string[]; // IDs de NPCs mortos definitivamente
  };
}

export interface SessionRecord {
  id: string;
  date: Date;
  summary: string;
  key_events: string[];
  decisions_made: string[];
  npcs_involved: string[];
  consequences_unlocked: string[];
}

export interface EngagementMetrics {
  emotional_investment: number; // 0-100
  narrative_tension: number; // 0-100
  relationship_depth: number; // 0-100
  world_coherence: number; // 0-100
  moral_complexity: number; // 0-100
}

// ---------------------------------------------------------------------------
// Quests (não existiam em types.ts, mas quest-system.ts as importava)
// ---------------------------------------------------------------------------

export interface QuestObjective {
  id: string;
  description: string;
  completed: boolean;
  optional?: boolean;
}

export interface QuestReward {
  experience: number;
  gold: number;
  items: Item[];
  relationshipModifiers: Map<string, number>;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  giver: string; // Nome de quem ofereceu a quest
  giverNpcId?: string;
  /** Facção afetada pelas consequências da quest, quando houver. */
  factionId?: string;
  objectives: QuestObjective[];
  reward: QuestReward;
}

// types.ts - FRAGMENTA Dark Fantasy RPG System
// Tipos e interfaces para o universo de FRAGMENTA

export interface Character {
  id: string;
  name: string;
  background: string; // Origem no mundo real antes da ruptura
  
  // Atributos Fundamentais
  attributes: {
    strength: number;      // Força física e imposição
    cunning: number;       // Inteligência estratégica
    presence: number;      // Carisma e influência
    resolve: number;       // Determinação e resistência mental
    vitality: number;      // Vitalidade e resistência ao dano
  };

  // Estados Narrativos - FRAGMENTA
  states: {
    body: 'inteiro' | 'ferido' | 'debilitado' | 'beira_colapso';
    mind: 'lúcida' | 'abalada' | 'fragmentada' | 'dominada';
    soul: 'íntegra' | 'manchada' | 'corrompida' | 'transcendida';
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

  // Vínculos - O Centro da Dinâmica Social
  bonds: {
    harem: BondMember[]; // Mulheres vinculadas
    allies: BondMember[]; // Homens leais
    enemies: string[];    // IDs de inimigos
    rivals: string[];     // IDs de rivais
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
};

export interface BondMember {
  id: string;
  name: string;
  role: string;
  bondType: 'romantic' | 'platonic' | 'servant' | 'vassal' | 'consort';
  intensity: number; // 0-100, força do vínculo
  vowtaken: boolean;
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

export interface DialogueOption {
  id: string;
  text: string;
  nextNodeId: string;
  moralWeight?: number; // Afeta corrupção da alma
  consequences: Consequence[];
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
  affectedStatistic: string;
  amount: number;
  trigger?: string; // Para latentes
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
  emotional_investment: number;     // 0-100
  narrative_tension: number;         // 0-100
  relationship_depth: number;        // 0-100
  world_coherence: number;           // 0-100
  moral_complexity: number;          // 0-100
}

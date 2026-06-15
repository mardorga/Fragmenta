// types.ts - Fragmenta RPG Game Types and Interfaces

export interface Toast {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

export interface Character {
  id: string;
  name: string;
  class: 'warrior' | 'mage' | 'rogue' | 'paladin' | 'ranger' | 'cleric';
  level: number;
  experience: number;
  backstory: string;
  personality: string;
  stats: {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
  };
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  inventory: Item[];
  skills: Skill[];
  relationships: Map<string, number>; // NPC ID -> relationship level
  completedQuests: string[];
  activeQuests: string[];
}

export interface Item {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  type: 'weapon' | 'armor' | 'consumable' | 'quest' | 'artifact';
  stats?: Partial<Character['stats']>;
  questItem?: boolean;
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  type: 'offensive' | 'defensive' | 'utility' | 'magic';
  cooldown: number; // seconds
  manaCost: number;
  damage?: number;
  scaleStat?: keyof Character['stats'];
}

export interface GameState {
  gameId: string;
  currentCharacter: Character;
  currentScene: Scene;
  worldState: WorldState;
  partyMembers: Character[];
  questLog: Quest[];
  turnCount: number;
  sessionData: SessionData;
}

export interface WorldState {
  currentLocation: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  weather: 'clear' | 'cloudy' | 'rainy' | 'stormy';
  season: 'spring' | 'summer' | 'autumn' | 'winter';
  dayCount: number;
  factions: Map<string, number>; // Faction ID -> reputation
  discoveredLocations: string[];
}

export interface Scene {
  id: string;
  title: string;
  description: string;
  imageDescription?: string;
  ambiance: string;
  choices: Choice[];
  npcs: NPC[];
  enemies?: Enemy[];
  items?: Item[];
  environmental: EnvironmentalEffect[];
}

export interface Choice {
  id: string;
  text: string;
  description?: string;
  requirementCheck?: AbilityCheck;
  consequenceSceneId: string;
  statsModifier?: Partial<Character['stats']>;
  relationshipModifiers?: Map<string, number>; // NPC ID -> relationship change
  questProgress?: Map<string, number>; // Quest ID -> progress
}

export interface AbilityCheck {
  type: 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma';
  dc: number; // Difficulty Class
  onSuccess: string;
  onFailure: string;
}

export interface NPC {
  id: string;
  name: string;
  role: string;
  faction: string;
  description: string;
  personality: string;
  dialogue: DialogueTree;
  relationship: number; // -100 to 100
  quests: string[]; // Quest IDs they offer
  canRecruit: boolean;
  secrets: string[];
}

export interface DialogueTree {
  nodes: DialogueNode[];
  currentNodeId: string;
  history: string[]; // Previously visited node IDs
}

export interface DialogueNode {
  id: string;
  npcText: string;
  playerResponses: DialogueResponse[];
  questTrigger?: string;
  relationshipThreshold?: number;
}

export interface DialogueResponse {
  id: string;
  text: string;
  nextNodeId: string;
  relationshipModifier: number;
  requirementsCheck?: AbilityCheck;
  statsModifier?: Partial<Character['stats']>;
}

export interface Enemy {
  id: string;
  name: string;
  description: string;
  level: number;
  health: number;
  maxHealth: number;
  stats: Character['stats'];
  loot: Item[];
  skills: Skill[];
  difficulty: 'easy' | 'medium' | 'hard' | 'boss';
  attitude: 'hostile' | 'neutral' | 'friendly';
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  giver: string; // NPC ID
  status: 'available' | 'active' | 'completed' | 'failed' | 'abandoned';
  reward: {
    experience: number;
    gold: number;
    items: Item[];
    relationshipModifiers: Map<string, number>;
  };
  objectives: QuestObjective[];
  timeLimit?: number; // seconds
  secret: boolean;
  questChain?: string; // Parent quest ID if part of chain
}

export interface QuestObjective {
  id: string;
  description: string;
  type: 'kill' | 'collect' | 'talk' | 'reach' | 'discover' | 'complete';
  targetId?: string;
  targetCount?: number;
  completed: boolean;
}

export interface EnvironmentalEffect {
  id: string;
  name: string;
  description: string;
  type: 'hazard' | 'beneficial' | 'neutral';
  effect: (character: Character) => Character;
}

export interface Combat {
  id: string;
  participantAllies: Character[];
  participantEnemies: Enemy[];
  currentTurn: 'player' | 'enemy';
  turnOrder: (Character | Enemy)[];
  round: number;
  isActive: boolean;
}

export interface SessionData {
  startTime: Date;
  totalPlayTime: number; // milliseconds
  saves: SaveData[];
  settings: GameSettings;
}

export interface SaveData {
  id: string;
  timestamp: Date;
  gameState: GameState;
  description: string;
}

export interface GameSettings {
  difficulty: 'easy' | 'normal' | 'hard' | 'ironman';
  autoSave: boolean;
  narrativeMode: boolean; // Focus on story over mechanics
  engagementLevel: 'casual' | 'moderate' | 'hardcore'; // Affects connection depth
  theme: 'dark' | 'light' | 'epic';
}

export interface EngagementMetrics {
  connectionScore: number; // 0-100
  immersionLevel: number; // 0-100
  emotionalResonance: number; // 0-100
  storyProgression: number; // 0-100
  characterDevelopment: number; // 0-100
}
// src/cli/save.ts — Save/load da CLI do Fragmenta (JSON em saves/).
//
// O que é salvo: tudo o que a continuação precisa — protagonista, mundo
// (tempo, facções e reputações), estágio da história, XP/ouro, confiança
// de Elara e Thorne, estado da quest do Tomo, consequências latentes
// adormecidas, mortos que permanecem mortos e as marcas do jogo.
// A quest em si é reconstruída na carga (buildTomeQuest) e seu progresso
// é reaplicado com initiateQuest/updateObjective/completeQuest — as
// consequências da conclusão NÃO são reaplicadas, porque já foram
// aplicadas quando a quest foi concluída de verdade.

import * as fs from 'fs';
import * as path from 'path';
import {
  Character,
  Consequence,
  EngagementMetrics,
  QuestRoute,
  World,
} from '../../types';

export type QuestStatus = 'not-started' | 'active' | 'completed' | 'failed';

export interface SavedQuestCompletion {
  questId: string;
  questName: string;
  completionTime: number;
  routeTaken: QuestRoute;
  consequences: Consequence[];
}

export interface SaveData {
  version: 1;
  savedAt: string;
  /** Estágio da história onde o jogo parou (ex.: 'acampamento', 'tomo'). */
  stage: string;
  protagonist: Character;
  world: World;
  currentFragment: string;
  xp: number;
  gold: number;
  elaraTrust: number;
  thorneTrust: number;
  tomeQuest: {
    status: QuestStatus;
    completedObjectives: string[];
    route: QuestRoute | null;
  };
  questHistory: SavedQuestCompletion[];
  /** Consequências latentes adormecidas (a CLI é dona desta lista). */
  latents: Consequence[];
  dead: string[];
  permanentConsequences: Consequence[];
  engagement: EngagementMetrics;
  flags: Record<string, boolean>;
}

export const SAVES_DIR = path.join(process.cwd(), 'saves');

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'estrangeiro';
}

export function ensureSavesDir(): void {
  if (!fs.existsSync(SAVES_DIR)) fs.mkdirSync(SAVES_DIR, { recursive: true });
}

export function saveFilePath(name: string): string {
  return path.join(SAVES_DIR, `${slugify(name)}.json`);
}

export function saveGame(save: SaveData): string {
  ensureSavesDir();
  const file = saveFilePath(save.protagonist.name);
  fs.writeFileSync(file, JSON.stringify(save, null, 2), 'utf-8');
  return file;
}

export interface SaveEntry {
  file: string;
  name: string;
  savedAt: string;
  stage: string;
}

export function listSaves(): SaveEntry[] {
  ensureSavesDir();
  const entries: SaveEntry[] = [];
  for (const file of fs.readdirSync(SAVES_DIR).filter((f) => f.endsWith('.json'))) {
    try {
      const data = JSON.parse(
        fs.readFileSync(path.join(SAVES_DIR, file), 'utf-8')
      ) as SaveData;
      entries.push({
        file: path.join(SAVES_DIR, file),
        name: data.protagonist?.name ?? file,
        savedAt: data.savedAt ?? '',
        stage: data.stage ?? '',
      });
    } catch {
      // Save corrompido: ignora na lista, sem quebrar o menu.
    }
  }
  entries.sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  return entries;
}

export function loadGame(file: string): SaveData {
  const data = JSON.parse(fs.readFileSync(file, 'utf-8')) as SaveData;
  if (data.version !== 1 || !data.protagonist || !data.world) {
    throw new Error('Save inválido ou de versão desconhecida.');
  }
  return data;
}

// code/world-state.ts - FRAGMENTA World State Manager
// Estado do mundo: facções, eventos, mortos que permanecem mortos,
// consequências latentes com gatilho e viagem entre fragmentos.
//
// Este arquivo NÃO existia no repositório original — era um dos
// arquivos prometidos no README (code/world-state.ts).

import { Consequence, Faction, GameState, World, WorldEvent } from '../types';

/** Consequência latente guardada com seu gatilho narrativo. */
export interface LatentEntry {
  consequence: Consequence;
  addedAt: number;
}

/**
 * WorldStateManager
 * Opera sobre o World e a continuidade do GameState. Não inventa
 * facções nem fragmentos: trabalha só com o que já existe no mundo.
 */
export class WorldStateManager {
  private world: World;
  private continuity: GameState['continuity'];
  private latents: LatentEntry[] = [];

  constructor(world: World, continuity: GameState['continuity']) {
    this.world = world;
    this.continuity = continuity;
  }

  // ------------------------------------------------------------------
  // Tempo
  // ------------------------------------------------------------------

  /** Avança o relógio do mundo (dias, horas e estação, em ciclo simples).
   * A estação só é recalculada quando o DIA muda — senão, avançar horas
   * no mesmo dia trocaria a estação sem sentido. */
  public advanceTime(hours: number): void {
    const time = this.world.time;
    const dayBefore = time.currentDay;
    time.currentHour += hours;
    while (time.currentHour >= 24) {
      time.currentHour -= 24;
      time.currentDay += 1;
    }
    if (time.currentDay !== dayBefore) {
      const seasons: World['time']['season'][] = ['spring', 'summer', 'autumn', 'winter'];
      const idx = Math.floor(time.currentDay / 90) % 4;
      time.season = seasons[idx];
    }
  }

  public getTime(): World['time'] {
    return { ...this.world.time };
  }

  // ------------------------------------------------------------------
  // Facções
  // ------------------------------------------------------------------

  public getFaction(factionId: string): Faction | undefined {
    return this.world.factions.find((f) => f.id === factionId);
  }

  public getReputation(factionId: string): number | null {
    const f = this.getFaction(factionId);
    return f ? f.playerReputation : null;
  }

  /** Ajusta a reputação com uma facção (limitada a -100..100). */
  public adjustReputation(factionId: string, amount: number): number | null {
    const f = this.getFaction(factionId);
    if (!f) return null;
    f.playerReputation = Math.max(-100, Math.min(100, f.playerReputation + amount));
    return f.playerReputation;
  }

  // ------------------------------------------------------------------
  // Eventos
  // ------------------------------------------------------------------

  public addEvent(event: WorldEvent): void {
    this.world.events.push(event);
  }

  public getEvents(fragmentId?: string): WorldEvent[] {
    if (!fragmentId) return [...this.world.events];
    return this.world.events.filter((e) => e.fragment === fragmentId);
  }

  // ------------------------------------------------------------------
  // Mortos permanecem mortos
  // ------------------------------------------------------------------

  /** True se o NPC já está definitivamente morto. */
  public isDead(npcId: string): boolean {
    return this.continuity.deads_that_stay_dead.includes(npcId);
  }

  /**
   * Registra uma morte. Retorna false se o NPC já estava morto
   * (mortos permanecem mortos — não há segunda morte nem retorno).
   */
  public recordDeath(npcId: string): boolean {
    if (this.isDead(npcId)) return false;
    this.continuity.deads_that_stay_dead.push(npcId);
    return true;
  }

  public getDead(): string[] {
    return [...this.continuity.deads_that_stay_dead];
  }

  // ------------------------------------------------------------------
  // Consequências latentes
  // ------------------------------------------------------------------

  public addLatent(consequence: Consequence): void {
    if (consequence.type !== 'latent') {
      consequence = { ...consequence, type: 'latent' };
    }
    this.latents.push({ consequence, addedAt: Date.now() });
  }

  public getLatents(): Consequence[] {
    return this.latents.map((l) => l.consequence);
  }

  /**
   * Verifica gatilhos contra um texto de contexto (o que acabou de
   * acontecer na narrativa). Heurística documentada: uma consequência
   * dispara quando alguma palavra significativa (>= 4 letras) do seu
   * gatilho aparece no contexto. Não é magia — é correspondência
   * de palavras, e o narrador sempre pode disparar manualmente.
   *
   * O disparo SÓ relata: quem aplica o efeito e registra a
   * permanência é o motor (FragmentaEngine.triggerLatentConsequence),
   * para não haver aplicação duplicada.
   */
  public checkTriggers(contextText: string): Consequence[] {
    const ctx = contextText.toLowerCase();
    const triggered: Consequence[] = [];
    this.latents = this.latents.filter((entry) => {
      const trigger = (entry.consequence.trigger ?? '').toLowerCase();
      const words = trigger.split(/[^a-zà-ú0-9]+/).filter((w) => w.length >= 4);
      const hit = words.some((w) => ctx.includes(w));
      if (hit) {
        triggered.push(entry.consequence);
        return false; // dispara uma vez e sai da lista de latentes
      }
      return true;
    });
    return triggered;
  }

  // ------------------------------------------------------------------
  // Viagem entre fragmentos
  // ------------------------------------------------------------------

  /**
   * Viaja para outro fragmento. Só é possível se houver conexão
   * (connected_to) a partir do fragmento atual — Sanctum conecta-se
   * a todos, conforme docs/WORLD-LORE.md. Retorna a descrição da
   * transição (cada fragmento tem física e magia próprias).
   */
  public travelToFragment(
    fromFragmentId: string,
    toFragmentId: string
  ): { success: boolean; message: string } {
    const from = this.world.fragments.find((f) => f.id === fromFragmentId);
    const to = this.world.fragments.find((f) => f.id === toFragmentId);
    if (!from) return { success: false, message: `Fragmento de origem desconhecido: ${fromFragmentId}.` };
    if (!to) return { success: false, message: `Fragmento de destino desconhecido: ${toFragmentId}.` };
    if (fromFragmentId === toFragmentId) {
      return { success: true, message: `Você já está em ${to.name}.` };
    }
    if (!from.connected_to.includes(toFragmentId)) {
      return {
        success: false,
        message:
          `Não há caminho conhecido de ${from.name} para ${to.name}. ` +
          `Conexões de ${from.name}: ${from.connected_to.join(', ') || 'nenhuma registrada'}.`,
      };
    }
    return {
      success: true,
      message:
        `Travessia de ${from.name} para ${to.name}. ${to.description} ` +
        `Tecnologia: ${to.technology_level}. Perigos: ${to.dangers.join('; ')}.`,
    };
  }
}

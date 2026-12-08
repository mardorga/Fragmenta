// src/cli.ts — FRAGMENTA: CLI jogável (campanha inicial, Ato 1 e início do Ato 2)
//
// Uso: npm run play   (compila e roda: node dist/src/cli.js)
//
// Regra (escolha do Abner, 07/12/2026): HÍBRIDO — narrativa sem dados
// como padrão; d20 só como Modo Épico, oferecido explicitamente ao
// jogador em cenas de risco extremo e nunca rolado sem ele escolher.
//
// Como a CLI usa o motor:
// - FragmentaEngine.resolveAction resolve ações livres e decisões.
// - DialogueEngine dá tom por confiança e filtra opções por requisito.
// - QuestEngine guarda progresso e recompensas das 4 rotas.
// - resolveConflict (narrativo) é o padrão; resolveConflictD20 só no
//   Modo Épico.
// - A CLI é dona da lista de consequências latentes adormecidas: ela
//   recolhe as latentes que o motor devolve, guarda-as no save e
//   dispara-as via WorldStateManager.checkTriggers + aplicação pelo
//   motor (uma única vez). O motor mantém sua própria cópia interna,
//   que a CLI nunca lê para exibição — ver TESTE-CLI.md.

import { IO } from './cli/io';
import {
  SaveData,
  listSaves,
  loadGame,
  saveGame,
} from './cli/save';
import {
  Character,
  Consequence,
  DialogueOption,
  NPC,
  QuestRoute,
} from '../types';
import { FragmentaEngine } from '../code/game-engine';
import { DialogueEngine, DialogueTone } from '../code/dialogue-system';
import { QuestEngine } from '../code/quest-system';
import {
  MoralityChoice,
  ProtagonistCreationInput,
  addBondMember,
  createProtagonist,
  deriveStates,
  summarizeProtagonist,
  TRAIT_OPTIONS,
  VALUE_OPTIONS,
} from '../code/character';
import {
  ConflictApproach,
  resolveConflict,
  resolveConflictD20,
} from '../code/combat-system';
import { WorldStateManager } from '../code/world-state';
import { buildElara, buildThorne, buildTomeQuest, buildWorld } from './world';

/** Sinal interno para encerrar o jogo com elegância (sair / EOF). */
class ExitGame extends Error {
  constructor(public save: boolean) {
    super('exit');
  }
}

const TONE_LABELS: Record<DialogueTone, string> = {
  hostile: 'hostil',
  cold: 'frio',
  wary: 'cauteloso',
  neutral: 'neutro',
  friendly: 'amigável',
  intimate: 'íntimo',
  devoted: 'devotado',
};

const STAGE_LABELS: Record<string, string> = {
  despertar: 'Ato 1 — O Despertar',
  elara: 'Ato 1 — Encontro com Elara',
  acampamento: 'Ato 1 — Primeiro Acampamento',
  noite: 'Ato 1 — Encontro Noturno',
  westmarch: 'Ato 1 — Westmarch',
  thorne: 'Ato 1 — Thorne',
  'primeira-morte': 'Ato 2 — A Primeira Morte',
  tomo: 'Ato 2 — O Tomo Estilhaçado',
  'pos-tomo': 'Ato 2 — Depois do Tomo',
};

const TRAITS: string[] = [...TRAIT_OPTIONS];
const VALUES: string[] = [...VALUE_OPTIONS];

const OBJECTIVES = [
  'Encontrar caminho de volta para casa',
  'Descobrir por que você foi trazido',
  'Aceitar novo destino',
  'Ganhar poder absoluto',
  'Salvar o mundo',
  'Destruir o mundo',
  'Recuperar alguém amado (ou vingar morte)',
  'Desvendar o mistério de FRAGMENTA',
  'Simplesmente sobreviver',
  'Buscar redenção',
];

const POWER_TYPES = [
  'Magia destrutiva',
  'Controle mental/emocional',
  'Imortalidade',
  'Conhecimento supremo',
  'Comando de outros',
  'Força bruta suprema',
  'Velocidade/mobilidade',
  'Cura e renascimento',
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function header(title: string): string {
  return '\n' + '='.repeat(70) + '\n' + title + '\n' + '='.repeat(70);
}

type MenuResult = { kind: 'choice'; index: number } | { kind: 'free'; text: string };

class Game {
  private io = new IO();
  private engine!: FragmentaEngine;
  private dialogue = new DialogueEngine();
  private quests = new QuestEngine();
  private worldState!: WorldStateManager;
  private protagonist!: Character;
  private elara = buildElara();
  private thorne = buildThorne();
  private xp = 0;
  private gold = 0;
  private stage = 'despertar';
  private flags: Record<string, boolean> = {};
  /** Consequências latentes adormecidas — a CLI é dona desta lista. */
  private latents: Consequence[] = [];
  private tomeStatus: 'not-started' | 'active' | 'completed' | 'failed' = 'not-started';
  private tomeCompleted: string[] = [];
  private tomeRoute: QuestRoute | null = null;
  private hasGame = false;

  // ------------------------------------------------------------------
  // Entrada
  // ------------------------------------------------------------------

  /** Pergunta de texto; `null` (EOF) encerra o jogo. */
  private async askText(question: string): Promise<string> {
    const answer = await this.io.ask(question);
    if (answer === null) throw new ExitGame(this.hasGame);
    return answer;
  }

  /** Pergunta um número inteiro dentro de [min, max]; repete com gentileza. */
  private async askInt(question: string, min: number, max: number): Promise<number> {
    for (;;) {
      const raw = await this.askText(question);
      const n = Number(raw.trim());
      if (Number.isInteger(n) && n >= min && n <= max) return n;
      this.io.print(`  Hmm — preciso de um número inteiro entre ${min} e ${max}. Tente de novo, sem pressa.`);
    }
  }

  /** Escolha numerada de uma lista; devolve o índice. */
  private async pickOne(prompt: string, options: string[]): Promise<number> {
    this.io.print(`\n${prompt}`);
    options.forEach((o, i) => this.io.print(`  ${i + 1}. ${o}`));
    const n = await this.askInt('Sua escolha (número): ', 1, options.length);
    return n - 1;
  }

  /** Escolha de vários itens por números separados por vírgula. */
  private async pickMany(prompt: string, options: string[], maxCount: number): Promise<string[]> {
    this.io.print(`\n${prompt}`);
    options.forEach((o, i) => this.io.print(`  ${i + 1}. ${o}`));
    for (;;) {
      const raw = await this.askText(`Escolha até ${maxCount}, com números separados por vírgula: `);
      const picked: string[] = [];
      let ok = true;
      for (const part of raw.split(',')) {
        const n = Number(part.trim());
        if (!Number.isInteger(n) || n < 1 || n > options.length) {
          ok = false;
          break;
        }
        const label = options[n - 1];
        if (!picked.includes(label)) picked.push(label);
      }
      if (ok && picked.length >= 1 && picked.length <= maxCount) return picked;
      this.io.print(`  Não entendi — escolha de 1 a ${maxCount} números da lista, separados por vírgula.`);
    }
  }

  // ------------------------------------------------------------------
  // Menu principal de cada turno (comandos dentro do jogo)
  // ------------------------------------------------------------------

  private printHelp(): void {
    this.io.print('\n— AJUDA —');
    this.io.print('  Digite o número de uma opção para escolhê-la.');
    this.io.print('  Ou escreva sua própria ação, com suas palavras — o mundo responde.');
    this.io.print('  Comandos, a qualquer momento:');
    this.io.print('    ajuda    — mostra esta ajuda');
    this.io.print('    estado   — mostra sua ficha, vida, vínculos e onde você está');
    this.io.print('    quests   — mostra suas quests e o progresso');
    this.io.print('    vinculos — mostra seus vínculos com Elara e Thorne');
    this.io.print('    salvar   — salva o jogo agora');
    this.io.print('    sair     — salva e sai do jogo');
  }

  private showState(): void {
    const p = this.protagonist;
    const fragment =
      this.engine.getGameState().world.fragments.find(
        (f) => f.id === this.engine.getGameState().session.currentFragment
      )?.name ?? 'desconhecido';
    const time = this.engine.getGameState().world.time;
    this.io.print(`\n—— ${p.name} ——`);
    this.io.print(summarizeProtagonist(p));
    this.io.print(`XP ${this.xp} · Ouro ${this.gold} · ${fragment} · Dia ${time.currentDay}, ${time.currentHour}h`);
    this.showBonds();
  }

  private showBonds(): void {
    const p = this.protagonist;
    this.io.print('Vínculos:');
    for (const m of [...p.bonds.harem, ...p.bonds.allies]) {
      this.io.print(`  - ${m.name} (${m.role}): intensidade ${m.intensity}/100 · lealdade ${m.loyaltyScore}`);
    }
    if (p.bonds.harem.length === 0 && p.bonds.allies.length === 0) {
      this.io.print('  (nenhum vínculo ainda — o mundo ainda não conhece você)');
    }
  }

  private showQuests(): void {
    const active = this.quests.getActiveQuests();
    this.io.print('\nQuests ativas:');
    if (active.length === 0) this.io.print('  (nenhuma quest ativa)');
    for (const q of active) {
      const prog = this.quests.getQuestProgress(q.id);
      this.io.print(`  - ${q.title} — ${prog ? `${prog.progress}% (${prog.completed}/${prog.total} objetivos)` : ''}`);
      for (const o of q.objectives) {
        this.io.print(`      [${o.completed ? 'x' : ' '}] ${o.description}`);
      }
    }
    const history = this.quests.getQuestHistory();
    if (history.length > 0) {
      this.io.print('Quests concluídas:');
      for (const h of history) this.io.print(`  - ${h.questName} (rota ${h.routeTaken})`);
    }
  }

  /**
   * Menu de um turno: opções numeradas + ação livre + comandos.
   * Devolve a escolha; comandos são resolvidos aqui dentro e o menu
   * reaparece — exceto "sair", que encerra o jogo.
   */
  private async menu(title: string, options: string[], allowFree = true): Promise<MenuResult> {
    for (;;) {
      this.io.print(`\n${title}`);
      options.forEach((o, i) => this.io.print(`  ${i + 1}. ${o}`));
      if (allowFree) {
        this.io.print('  (ou escreva sua própria ação — e use "ajuda", "estado", "quests", "vinculos", "salvar" ou "sair")');
      } else {
        this.io.print('  (comandos: ajuda, estado, quests, vinculos, salvar, sair)');
      }
      const raw = await this.io.ask('\nO que você faz? ');
      if (raw === null) throw new ExitGame(this.hasGame);
      const input = raw.trim();
      const cmd = input.toLowerCase();
      if (cmd === 'ajuda' || cmd === 'help' || cmd === 'comandos') {
        this.printHelp();
        continue;
      }
      if (cmd === 'estado') {
        this.showState();
        continue;
      }
      if (cmd === 'quests') {
        this.showQuests();
        continue;
      }
      if (cmd === 'vinculos' || cmd === 'vínculos') {
        this.showBonds();
        continue;
      }
      if (cmd === 'salvar') {
        this.saveNow();
        continue;
      }
      if (cmd === 'sair') throw new ExitGame(true);
      const n = Number(input);
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        return { kind: 'choice', index: n - 1 };
      }
      if (allowFree && input !== '') return { kind: 'free', text: input };
      this.io.print('Não entendi — digite o número de uma opção, escreva sua ação ou use um comando como "ajuda".');
    }
  }

  // ------------------------------------------------------------------
  // Motor: consequências, latentes, vínculos
  // ------------------------------------------------------------------

  private showConsequences(
    list: { description: string; affectedStatistic: string; amount: number; type: string }[],
    label: string
  ): void {
    if (list.length === 0) {
      this.io.print(`${label}: nenhuma.`);
      return;
    }
    this.io.print(`${label}:`);
    for (const c of list) {
      this.io.print(`  - (${c.type}) ${c.description} [${c.affectedStatistic} ${c.amount > 0 ? '+' : ''}${c.amount}]`);
    }
  }

  /** Recolhe latentes que o motor devolveu para a lista da CLI. */
  private recordLatents(list: Consequence[]): void {
    for (const c of list) {
      if (c.type !== 'latent') continue;
      this.latents.push(c);
      this.worldState.addLatent(c);
    }
  }

  /** Resolve uma ação livre digitada pelo jogador. */
  private resolveFreeAction(text: string): void {
    const r = this.engine.resolveAction(text);
    this.io.print(`\n${r.narrativeResult}`);
    this.io.print(r.worldReaction);
    this.showConsequences(r.immediateConsequences, 'Consequências imediatas');
    this.showConsequences(r.latentConsequences, 'Consequências latentes (adormecidas)');
    this.recordLatents(r.latentConsequences);
  }

  private changeTrust(npc: NPC, delta: number): void {
    npc.trustScore = clamp(npc.trustScore + delta, -100, 100);
  }

  private syncBond(npc: NPC, kind: 'harem' | 'allies'): void {
    const member = this.protagonist.bonds[kind].find((m) => m.id === npc.id);
    if (member) member.loyaltyScore = npc.trustScore;
  }

  private bumpBond(npcId: string, delta: number): void {
    const member =
      this.protagonist.bonds.harem.find((m) => m.id === npcId) ??
      this.protagonist.bonds.allies.find((m) => m.id === npcId);
    if (member) member.intensity = clamp(member.intensity + delta, 0, 100);
  }

  // ------------------------------------------------------------------
  // Save / load
  // ------------------------------------------------------------------

  private collectSave(): SaveData {
    const gs = this.engine.getGameState();
    return {
      version: 1,
      savedAt: new Date().toISOString(),
      stage: this.stage,
      protagonist: this.protagonist,
      world: this.world,
      currentFragment: gs.session.currentFragment,
      xp: this.xp,
      gold: this.gold,
      elaraTrust: this.elara.trustScore,
      thorneTrust: this.thorne.trustScore,
      tomeQuest: {
        status: this.tomeStatus,
        completedObjectives: [...this.tomeCompleted],
        route: this.tomeRoute,
      },
      questHistory: this.quests.getQuestHistory().map((h) => ({
        questId: h.questId,
        questName: h.questName,
        completionTime: h.completionTime,
        routeTaken: h.routeTaken,
        consequences: h.consequences,
      })),
      latents: [...this.latents],
      dead: [...gs.continuity.deads_that_stay_dead],
      permanentConsequences: [...gs.continuity.permanentConsequences],
      engagement: { ...this.engine.getEngagementMetrics() },
      flags: { ...this.flags },
    };
  }

  public saveNow(silent = false): void {
    if (!this.hasGame) return;
    const file = saveGame(this.collectSave());
    if (!silent) this.io.print(`\nProgresso salvo em ${file}`);
  }

  private get world(): import('../types').World {
    return this.engine.getGameState().world;
  }

  private restore(data: SaveData): void {
    this.protagonist = data.protagonist;
    this.engine = new FragmentaEngine(this.protagonist, data.world);
    const gs = this.engine.getGameState();
    gs.continuity.deads_that_stay_dead = [...data.dead];
    gs.continuity.permanentConsequences = [...data.permanentConsequences];
    gs.session.currentFragment = data.currentFragment;
    this.engine.updateEngagement(data.engagement);
    this.worldState = new WorldStateManager(data.world, gs.continuity);
    this.latents = [...data.latents];
    for (const l of this.latents) this.worldState.addLatent(l);
    this.xp = data.xp;
    this.gold = data.gold;
    this.stage = data.stage;
    this.flags = { ...data.flags };
    this.elara = buildElara();
    this.elara.trustScore = data.elaraTrust;
    this.thorne = buildThorne();
    this.thorne.trustScore = data.thorneTrust;
    this.tomeStatus = data.tomeQuest.status;
    this.tomeCompleted = [...data.tomeQuest.completedObjectives];
    this.tomeRoute = data.tomeQuest.route;
    // Reconstitui a quest do Tomo no motor (o progresso é reaplicado;
    // as consequências da conclusão NÃO são reaplicadas — já foram
    // aplicadas quando a quest foi concluída de verdade).
    if (this.tomeStatus !== 'not-started') {
      const q = buildTomeQuest();
      this.quests.initiateQuest(q);
      for (const id of this.tomeCompleted) {
        this.quests.updateObjective(q.id, id, true);
      }
      if (this.tomeStatus === 'completed' && this.tomeRoute) {
        this.quests.completeQuest(q, this.tomeRoute);
      } else if (this.tomeStatus === 'failed') {
        this.quests.failQuest(q.id);
      }
    }
    this.hasGame = true;
  }

  // ------------------------------------------------------------------
  // Criação de personagem (template, 11 partes — guiada, em português)
  // ------------------------------------------------------------------

  private async createCharacterFlow(): Promise<Character> {
    for (;;) {
      this.io.print(header('CRIAÇÃO DO PROTAGONISTA'));
      this.io.print('Responda com honestidade — suas respostas informam como o mundo reage a você.');
      this.io.print('Você pode deixar um campo vazio quando ele for opcional. Nada aqui é definitivo: o mundo muda você.\n');

      const name = await this.askText('Seu nome em FRAGMENTA (como quer ser chamado)? ');
      let finalName = name.trim();
      while (finalName === '') {
        this.io.print('  O nome é obrigatório — até o Estrangeiro precisa de um nome.');
        finalName = (await this.askText('Seu nome em FRAGMENTA? ')).trim();
      }
      const appearance = await this.askText('Aparência resumida (altura, cabelo, olhos, cicatrizes — opcional): ');
      const ageRaw = await this.askText('Idade que tinha no mundo real (opcional): ');
      const ageBefore = Number(ageRaw.trim()) || undefined;
      let background = (await this.askText('O que você fazia para viver no mundo real? ')).trim();
      if (background === '') background = 'Uma vida comum no mundo real.';
      const greatestJoy = await this.askText('Sua maior alegria — algo específico e verdadeiro (opcional): ');
      const greatestFear = await this.askText('Seu maior medo (opcional): ');
      const transitionIdx = await this.pickOne('Por que você estava naquele lugar quando foi esfaqueado?', [
        'Tentando salvar alguém',
        'Fugindo de algo',
        'Procurando alguém',
        'Apenas no lugar errado, na hora errada',
        'Escrever o meu próprio momento',
      ]);
      let transitionMoment = [
        'Tentando salvar alguém',
        'Fugindo de algo',
        'Procurando alguém',
        'Apenas no lugar errado, na hora errada',
      ][transitionIdx] ?? '';
      if (transitionIdx === 4) {
        transitionMoment = await this.askText('Seu momento de transição: ');
      }
      const lastThought = await this.askText('Seu último pensamento antes de acordar em FRAGMENTA (opcional): ');

      // Atributos: 15 pontos para distribuir entre 5 atributos, no máximo 5 em cada.
      this.io.print('\n— ATRIBUTOS —');
      this.io.print('Você tem 15 pontos para distribuir entre 5 atributos, no máximo 5 em cada.');
      this.io.print('Força é o corpo. Astúcia é a estratégia. Presença é o carisma. Resolução é a determinação. Vitalidade é a saúde.');
      const attrLabels: [string, keyof Character['attributes']][] = [
        ['Força', 'strength'],
        ['Astúcia', 'cunning'],
        ['Presença', 'presence'],
        ['Resolução', 'resolve'],
        ['Vitalidade', 'vitality'],
      ];
      let attributes: Character['attributes'] = {
        strength: 0,
        cunning: 0,
        presence: 0,
        resolve: 0,
        vitality: 0,
      };
      for (;;) {
        let remaining = 15;
        const chosen: Partial<Character['attributes']> = {};
        for (const [label, key] of attrLabels) {
          const maxHere = Math.min(5, remaining);
          const v = await this.askInt(`  ${label} (0 a ${maxHere}; restam ${remaining} pontos): `, 0, maxHere);
          chosen[key] = v;
          remaining -= v;
        }
        if (remaining === 0) {
          attributes = chosen as Character['attributes'];
          break;
        }
        this.io.print(`\nSobraram ${remaining} pontos sem distribuir.`);
        const again = await this.pickOne('O que você quer fazer?', [
          'Redistribuir os atributos do zero',
          `Continuar assim mesmo (os ${remaining} pontos se perdem)`,
        ]);
        if (again === 1) {
          attributes = chosen as Character['attributes'];
          break;
        }
      }

      const traits = await this.pickMany('Escolha até 3 traços de personalidade (seja honesto):', TRAITS, 3);
      const topValues = await this.pickMany('Escolha os 2 valores mais importantes para você:', VALUES, 2);
      const values: Record<string, number> = {};
      topValues.forEach((v, i) => {
        values[v] = 5 - i;
      });

      const moralityIdx = await this.pickOne('“Se um inocente fosse morto para salvar 10, você permitiria?”', [
        'Nunca (Puro)',
        'Apenas em absoluta necessidade (Pragmático)',
        'Talvez (Cinzento)',
        'Provavelmente (Sombrio)',
        'Sim, sempre (Cínico)',
      ]);
      const morality: MoralityChoice = ['puro', 'pragmatico', 'cinzento', 'sombrio', 'cinico'][moralityIdx] as MoralityChoice;
      const powerAnswerIdx = await this.pickOne('“Se oferecessem poder ilimitado com custo pessoal, você aceitaria?”', [
        'Nunca (Recusaria)',
        'Só se o custo fosse aceitável (Calculista)',
        'Possivelmente (Tentado)',
        'Provavelmente (Desejoso)',
        'Sim, sem questionar (Faminto)',
      ]);
      const powerAnswer = [
        'Nunca aceitaria poder ilimitado',
        'Só aceitaria poder se o custo fosse aceitável',
        'Possivelmente tentado pelo poder ilimitado',
        'Provavelmente desejoso de poder ilimitado',
        'Aceitaria poder ilimitado sem questionar',
      ][powerAnswerIdx];

      const objectives = await this.pickMany('Por que você está aqui? (escolha 1 ou 2)', OBJECTIVES, 2);
      const powerIdx = await this.pickOne('Que tipo de poder você busca?', POWER_TYPES);

      const input: ProtagonistCreationInput = {
        name: finalName,
        appearance: appearance.trim() || undefined,
        ageBefore,
        background,
        greatestJoy: greatestJoy.trim() || undefined,
        greatestFear: greatestFear.trim() || undefined,
        transitionMoment: transitionMoment.trim() || undefined,
        lastThought: lastThought.trim() || undefined,
        attributes,
        values,
        traits,
        morality,
        objectives,
        powerType: POWER_TYPES[powerIdx],
        relationshipType: 'Companheirismo profundo',
      };
      // A segunda pergunta moral fica registrada na história do personagem.
      input.background = `${background}\nDiante de poder ilimitado: ${powerAnswer}.`;

      const creation = createProtagonist(input);
      if (creation.errors.length > 0) {
        this.io.print(`\nProblemas na ficha: ${creation.errors.join(' ')}`);
        this.io.print('Vamos tentar de novo, com calma.');
        continue;
      }
      if (creation.warnings.length > 0) {
        this.io.print(`\nAvisos: ${creation.warnings.join(' ')}`);
      }
      const character = creation.character;
      this.io.print('\n— SUA FICHA —');
      this.io.print(summarizeProtagonist(character));
      this.io.print(`Traços: ${traits.join(', ')}`);
      this.io.print(`Valores: ${topValues.join(', ')}`);
      this.io.print(`Objetivos: ${objectives.join('; ')}`);
      this.io.print(`Poder buscado: ${POWER_TYPES[powerIdx]}`);
      const confirm = await this.pickOne('Esta ficha está certa?', [
        'Sim, começar a jornada',
        'Não, refazer a criação',
      ]);
      if (confirm === 0) return character;
      this.io.print('\nTudo bem — vamos refazer, sem pressa.');
    }
  }

  // ------------------------------------------------------------------
  // Diálogo com um NPC (DialogueEngine, com tom por confiança)
  // ------------------------------------------------------------------

  /** Opções visíveis de um nó: filtra por requisito de confiança e acrescenta "Encerrar". */
  private visibleOptions(npc: NPC, nodeId: string): DialogueOption[] {
    const node = npc.dialogue.nodes.find((n) => n.id === nodeId);
    if (!node) return [];
    const visible = node.options.filter(
      (o) => !o.requirementsCheck || npc.trustScore > o.requirementsCheck.dc
    );
    return [
      ...visible,
      {
        id: 'leave-dialogue',
        text: 'Encerrar a conversa',
        nextNodeId: nodeId,
        moralWeight: 0,
        consequences: [],
      },
    ];
  }

  /**
   * Conduz um diálogo até o nó final ou até o jogador encerrar.
   * Devolve o id da última opção escolhida (ou null).
   */
  private async runDialogue(npc: NPC): Promise<string | null> {
    const p = this.protagonist;
    const first = this.dialogue.initiateDialogue(npc, {
      soul: p.states.soul,
      body: p.states.body,
      mind: p.states.mind,
    });
    this.io.print(`\n${npc.name} — tom ${TONE_LABELS[first.tone]}, confiança ${npc.trustScore}`);
    this.io.print(first.initialText);
    let nodeId = npc.dialogue.nodes[0]?.id ?? 'start';
    let options = first.availableResponses;
    let lastOptionId: string | null = null;

    for (let round = 0; round < 5; round++) {
      if (options.length === 0) break;
      const res = await this.menu(`${npc.name} espera sua resposta:`, options.map((o) => o.text), false);
      if (res.kind !== 'choice') continue; // não acontece com allowFree=false; só para o tipador
      const chosen = options[res.index];
      lastOptionId = chosen.id;
      if (chosen.id === 'leave-dialogue') {
        this.io.print('Você encerra a conversa.');
        break;
      }
      const out = this.dialogue.selectResponse(npc, chosen.id, nodeId);
      this.changeTrust(npc, out.relationshipShift);
      this.io.print(`\n${npc.name}: ${out.npcReaction}`);
      if (out.relationshipShift !== 0) {
        this.io.print(
          `Mudança de relacionamento: ${out.relationshipShift > 0 ? '+' : ''}${out.relationshipShift} (confiança agora ${npc.trustScore})`
        );
      }
      this.engine.applyExternalConsequences(out.consequences);
      this.showConsequences(out.consequences, 'Consequências');
      const next = npc.dialogue.nodes.find((n) => n.id === out.nextNodeId);
      if (!next || next.options.length === 0) {
        if (next) this.io.print(`\n${npc.name}: ${next.npcText}`);
        break;
      }
      nodeId = next.id;
      this.io.print(`\n${npc.name}: ${next.npcText}`);
      options = this.visibleOptions(npc, nodeId);
    }
    return lastOptionId;
  }

  // ------------------------------------------------------------------
  // Conflito (narrativo por padrão; Modo Épico só se o jogador escolher)
  // ------------------------------------------------------------------

  private async fightScene(opts: {
    description: string;
    obstacle: string;
    difficulty: number;
    factionId?: string;
    allies: string[];
    allowEpic: boolean;
  }): Promise<string> {
    const approaches: { label: string; approach: ConflictApproach }[] = [
      { label: 'Lutar com força', approach: 'força' },
      { label: 'Lutar com astúcia', approach: 'astúcia' },
      { label: 'Lutar com presença', approach: 'presença' },
      { label: 'Fugir', approach: 'fuga' },
    ];
    const menuOptions = approaches.map((a) => a.label);
    if (opts.allowEpic) {
      menuOptions.push('Usar o Modo Épico (rolar 1d20) — só para este momento de risco extremo');
    }
    const res = await this.menu('Como você enfrenta isso?', menuOptions, false);
    if (res.kind !== 'choice') throw new Error('Escolha inválida no combate.');
    const useEpic = opts.allowEpic && res.index === menuOptions.length - 1;
    let approach: ConflictApproach = 'força';
    if (useEpic) {
      const aIdx = await this.pickOne('O Modo Épico usa sua capacidade como bônus no dado. Qual abordagem?', [
        'Força',
        'Astúcia',
        'Presença',
      ]);
      approach = (['força', 'astúcia', 'presença'] as ConflictApproach[])[aIdx];
    } else {
      approach = approaches[res.index].approach;
    }

    const intent = {
      description: opts.description,
      approach,
    };
    const obstacle = {
      description: opts.obstacle,
      difficulty: opts.difficulty,
      factionId: opts.factionId,
    };
    const context = { alliesPresent: opts.allies };

    if (useEpic) {
      const result = resolveConflictD20(this.protagonist, intent, obstacle, context);
      this.io.print(`\n${result.narrative}`);
      // Ajuste da CLI: numa vitória plena pelo dado, o custo do caminho
      // narrativo base não se aplica — o dado decidiu a cena.
      let cons = result.consequences;
      if (result.outcome === 'vitória plena') {
        cons = cons.filter((c) => c.description !== 'A vitória cobrou seu preço.');
      }
      this.io.print(`Resultado: ${result.outcome}. Custo: ${result.costDescription}`);
      this.engine.applyExternalConsequences(cons);
      this.showConsequences(cons, 'Consequências');
      return result.outcome;
    }

    const result = resolveConflict(this.protagonist, intent, obstacle, context);
    this.io.print(`\n${result.narrative}`);
    this.io.print(`Resultado: ${result.outcome} (capacidade ${result.capability} contra dificuldade ${result.difficulty}). Custo: ${result.costDescription}`);
    this.engine.applyExternalConsequences(result.consequences);
    this.showConsequences(result.consequences, 'Consequências');
    return result.outcome;
  }

  // ------------------------------------------------------------------
  // Cenas da campanha inicial ("O Despertar em FRAGMENTA")
  // ------------------------------------------------------------------

  private async sceneDespertar(): Promise<void> {
    this.io.print(header('ATO 1 — CENA 1: O DESPERTAR'));
    this.io.print('A faca. O escuro. O som distante de alguém gritando o seu nome — e depois, nada.');
    this.io.print('Você acorda num corpo que reconhece, mas não é exatamente o seu. Está ferido, mas curável.');
    this.io.print('À volta: ruínas de uma estrutura antiga, símbolos que você não reconhece e um silêncio profundo que dói nos ouvidos.');
    const wake = this.engine.resolveAction('acordar nas ruínas ferido e pedir ajuda');
    this.io.print(`\n${wake.narrativeResult}`);
    this.io.print(wake.worldReaction);
    this.showConsequences(wake.immediateConsequences, 'Consequências imediatas');
    this.showConsequences(wake.latentConsequences, 'Consequências latentes (adormecidas)');
    this.recordLatents(wake.latentConsequences);
    this.showState();

    const res = await this.menu('Você está ferido, deitado entre pedras frias.', [
      'Levantar-se devagar e olhar em volta',
      'Gritar por ajuda',
    ]);
    if (res.kind === 'choice' && res.index === 0) {
      this.resolveFreeAction('levantar-se devagar e observar as ruínas');
    } else if (res.kind === 'choice') {
      this.resolveFreeAction('gritar por ajuda nas ruínas');
    } else {
      this.resolveFreeAction(res.text);
    }
    this.stage = 'elara';
    this.saveNow(true);
  }

  private async sceneElara(): Promise<void> {
    this.io.print(header('ATO 1 — CENA 1 (cont.): ELARA'));
    this.io.print('Passos entre as pedras. Uma sombra se detém sobre você — e o fio de uma espada encontra a sua garganta.');
    this.io.print('Uma mulher de cabelos negros curtos, cicatriz na bochecha esquerda, olhos azuis que não piscam.');
    await this.runDialogue(this.elara);
    const hasBond = this.protagonist.bonds.harem.some((m) => m.id === 'elara');
    if (!hasBond) {
      addBondMember(
        this.protagonist,
        {
          id: 'elara', name: 'Elara', role: 'Paladina Abalada',
          bondType: 'romantic', intensity: 15, vowTaken: false,
          submissionLevel: 'partial', rituals: [],
          secrets: ['Foi ordenada a assassinar o protagonista, mas se recusou.'],
          loyaltyScore: this.elara.trustScore,
        },
        'harem'
      );
      this.io.print('\nVínculo inicial com Elara formado: intensidade 15/100. Ela escolhe te levar para um lugar seguro.');
    }
    this.syncBond(this.elara, 'harem');
    this.stage = 'acampamento';
    this.saveNow(true);
  }

  private async sceneAcampamento(): Promise<void> {
    this.io.print(header('ATO 1 — CENA 2: PRIMEIRO ACAMPAMENTO'));
    this.io.print('Uma clareira segura na Floresta Proibida. Elara acende uma fogueira pequena, que não faz fumaça.');
    this.io.print('Ela cura seus ferimentos com magia divina — e, ao tocar você, franze a testa: a magia não funciona normalmente em você.');
    this.io.print('Você percebe, então, que ela não é inteiramente humana. Há algo élfico no jeito como ela escuta a floresta.');

    // Decisão 1: revelar ou ocultar os fragmentos de memória.
    const d1 = await this.menu('Elara pergunta o que você lembra do momento em que foi esfaqueado.', [
      'Revelar os fragmentos de memória',
      'Ocultar os fragmentos de memória',
    ]);
    if (d1.kind === 'choice' && d1.index === 0) {
      this.resolveFreeAction('revelar fragmentos de memória a Elara');
      this.changeTrust(this.elara, 10);
      this.bumpBond('elara', 5);
      this.io.print(`Elara assente, devagar. Confiança: ${this.elara.trustScore}.`);
    } else if (d1.kind === 'choice') {
      this.resolveFreeAction('ocultar os fragmentos de memória');
      this.changeTrust(this.elara, -5);
      this.io.print(`Elara percebe o silêncio — e respeita, por enquanto. Confiança: ${this.elara.trustScore}.`);
    } else {
      this.resolveFreeAction(d1.text);
    }
    this.syncBond(this.elara, 'harem');

    // Decisão 2: confiar ou tentar escapar.
    const d2 = await this.menu('A noite cai. A floresta respira ao redor da clareira.', [
      'Confiar em Elara e ficar no acampamento',
      'Tentar escapar durante a noite',
    ]);
    if (d2.kind === 'choice' && d2.index === 0) {
      this.changeTrust(this.elara, 10);
      this.io.print(`Você fica. Elara relaxa quase imperceptivelmente. Confiança: ${this.elara.trustScore}.`);
    } else if (d2.kind === 'choice') {
      this.io.print('\nVocê se afasta na escuridão — mas a floresta não tem trilhas para quem não a conhece.');
      const outcome = await this.fightScene({
        description: 'fugir pela Floresta Proibida no escuro',
        obstacle: 'A floresta viva, sem trilhas, na escuridão',
        difficulty: 2,
        allies: [],
        allowEpic: false,
      });
      if (outcome === 'vitória plena' || outcome === 'vitória com custo') {
        this.io.print('Você se perde por horas e, ao amanhecer, volta ao acampamento por conta própria — exausto.');
        this.changeTrust(this.elara, -10);
      } else {
        this.io.print('Elara te encontra antes do amanhecer, sem uma palavra. O silêncio dela pesa mais que uma bronca.');
        this.changeTrust(this.elara, -5);
      }
      this.io.print(`Confiança: ${this.elara.trustScore}.`);
    } else {
      this.resolveFreeAction(d2.text);
    }
    this.syncBond(this.elara, 'harem');

    // Decisão 3: aceitar ou recusar a ajuda.
    const d3 = await this.menu('Elara estende a mão, com luz dourada na palma — a cura que ela oferece.', [
      'Aceitar a ajuda e deixar que ela cure você',
      'Recusar — cuidar dos próprios ferimentos',
    ]);
    if (d3.kind === 'choice' && d3.index === 0) {
      this.engine.applyExternalConsequences([
        { id: `cura-${Date.now()}`, type: 'immediate', description: 'Elara curou seus ferimentos com magia divina.', affectedStatistic: 'health', amount: 20 },
      ]);
      deriveStates(this.protagonist);
      this.changeTrust(this.elara, 5);
      this.bumpBond('elara', 5);
      this.io.print(`A luz dourada fecha os cortes. Vida +20. Confiança: ${this.elara.trustScore}.`);
    } else if (d3.kind === 'choice') {
      this.changeTrust(this.elara, -5);
      this.io.print(`Você recusa. Elara recolhe a mão — e algo no olhar dela se fecha um pouco. Confiança: ${this.elara.trustScore}.`);
    } else {
      this.resolveFreeAction(d3.text);
    }
    this.syncBond(this.elara, 'harem');

    // O segredo de Elara só se revela com confiança 60 ou mais.
    const secret = this.dialogue.attemptSecretReveal(this.elara, this.elara.trustScore);
    if (secret.success) {
      this.io.print(`\nElara baixa a voz e conta: ${secret.secret}`);
      if (secret.consequence) {
        this.engine.applyExternalConsequences([secret.consequence]);
      }
    } else {
      this.io.print('\nHá algo que Elara não conta — uma sombra atrás dos olhos dela. Ela ainda não confia o bastante para revelar.');
    }

    this.worldState.advanceTime(4);
    this.showState();
    this.stage = 'noite';
    this.saveNow(true);
  }

  private async sceneNoite(): Promise<void> {
    this.io.print(header('ATO 1 — ENCONTRO NOTURNO'));
    this.io.print('Criaturas vêm pela noite — manifestações da magia da floresta, com olhos que brilham entre as árvores.');
    this.io.print('Elara já está de pé, espada em punho. Ela olha para você — e espera.');
    await this.fightScene({
      description: 'lutar ao lado de Elara contra as criaturas da noite',
      obstacle: 'Criaturas manifestadas pela magia da Floresta Proibida',
      difficulty: 3,
      allies: ['Elara'],
      allowEpic: true,
    });
    this.changeTrust(this.elara, 10);
    this.bumpBond('elara', 10);
    this.syncBond(this.elara, 'harem');
    this.io.print(`\nA noite de vigília e a luta lado a lado aproximam vocês. Confiança de Elara: ${this.elara.trustScore}.`);
    this.worldState.advanceTime(6);
    this.showState();
    this.stage = 'westmarch';
    this.saveNow(true);
  }

  private async sceneWestmarch(): Promise<void> {
    this.io.print(header('ATO 1 — CENA 3: A ALDEIA DE WESTMARCH'));
    this.io.print('Vocês chegam a uma aldeia medieval de Castellora. Tudo é estranho, mas familiar: cheiro de pão, fumaça de chaminé, sinos ao longe.');
    this.io.print('Acolhimento inicial — e depois suspeita. As pessoas começam a falar sobre "o Estrangeiro".');
    this.io.print('Um homem musculoso, de olho direito de vidro mágico, atravessa a praça com a guarda: o capitão Thorne.');
    const res = await this.menu('Thorne vem questionar Elara. Elara quer partir imediatamente; Thorne oferece comida e descanso.', [
      'Ficar em Westmarch e aceitar a hospitalidade de Thorne',
      'Partir imediatamente com Elara',
    ]);
    if (res.kind === 'choice' && res.index === 0) {
      this.flags.stayedWestmarch = true;
      this.io.print('\nVocê fica. Thorne assente, satisfeito — um homem que sabe reconhecer uma decisão.');
    } else if (res.kind === 'choice') {
      this.flags.leftWestmarch = true;
      this.io.print('\nVocês partem — mas, na estrada, percebem que Thorne os segue discretamente, a distância. Ele quer saber o que você é.');
    } else {
      this.resolveFreeAction(res.text);
    }
    this.stage = 'thorne';
    this.saveNow(true);
  }

  private async sceneThorne(): Promise<void> {
    this.io.print(header('ATO 1 — THORNE, O CAPITÃO'));
    if (this.flags.leftWestmarch) {
      this.io.print('Na estrada, Thorne surge de trás de uma curva, sem disfarçar mais: "Em Westmarch, quem chega responde por si."');
    } else {
      this.io.print('Na taverna de Westmarch, Thorne senta-se à sua mesa sem pedir licença. "Em Westmarch, quem chega responde por si."');
    }
    const last = await this.runDialogue(this.thorne);
    if (last === 'trust') {
      const hasBond = this.protagonist.bonds.allies.some((m) => m.id === 'thorne');
      if (!hasBond) {
        addBondMember(
          this.protagonist,
          {
            id: 'thorne', name: 'Thorne', role: 'Capitão da Guarda',
            bondType: 'platonic', intensity: 20, vowTaken: false,
            submissionLevel: 'partial', rituals: [],
            secrets: ['Seu filho vive, mas foi corrompido pela Igreja.'],
            loyaltyScore: this.thorne.trustScore,
          },
          'allies'
        );
        this.io.print('\nVínculo com Thorne formado: intensidade 20/100. Ele oferece informação sobre este mundo — e proteção.');
      }
    } else {
      this.io.print('\nThorne não insiste. Mas você sente os olhos dele nas suas costas quando se afasta.');
    }
    this.syncBond(this.thorne, 'allies');
    this.stage = 'primeira-morte';
    this.saveNow(true);
  }

  private async scenePrimeiraMorte(): Promise<void> {
    this.io.print(header('ATO 2 — A PRIMEIRA MORTE'));
    this.io.print('Um inimigo aparece — uma criação do Inquisidor-Mor, enviada para "testar" você.');
    this.io.print('Ele não vem sozinho: o ataque alcança a aldeia. Um civil de Westmarch está no caminho.');
    const res = await this.menu('A criatura avança, com a lâmina erguida.', [
      'Enfrentar a criatura e matá-la',
      'Proteger os civis e deixar Elara lutar',
      'Usar o Modo Épico (rolar 1d20) no duelo',
    ]);
    let killedByYou = false;
    if (res.kind === 'choice' && res.index === 0) {
      const kill = this.engine.resolveAction('matar o soldado da Inquisição que atacou o acampamento');
      this.io.print(`\n${kill.narrativeResult}`);
      this.io.print(kill.worldReaction);
      this.showConsequences(kill.immediateConsequences, 'Consequências imediatas');
      this.showConsequences(kill.latentConsequences, 'Consequências latentes (adormecidas)');
      this.recordLatents(kill.latentConsequences);
      killedByYou = true;
    } else if (res.kind === 'choice' && res.index === 1) {
      const protect = this.engine.resolveAction('proteger os civis de Westmarch durante o ataque');
      this.io.print(`\n${protect.narrativeResult}`);
      this.io.print(protect.worldReaction);
      this.showConsequences(protect.immediateConsequences, 'Consequências imediatas');
      this.engine.applyExternalConsequences([
        { id: `culpa-${Date.now()}`, type: 'immediate', description: 'Você sente responsabilidade pelo que aconteceu, mesmo sem ter desferido o golpe.', affectedStatistic: 'sanity', amount: -10 },
      ]);
      this.io.print('Sanidade -10: a culpa pesa, mesmo sem sangue nas suas mãos.');
    } else if (res.kind === 'choice' && res.index === 2) {
      const outcome = await this.fightScene({
        description: 'duelar com a criatura do Inquisidor-Mor',
        obstacle: 'Criatura criada pelo Inquisidor-Mor para testar você',
        difficulty: 4,
        factionId: 'church',
        allies: ['Elara'],
        allowEpic: true,
      });
      if (outcome === 'vitória plena' || outcome === 'vitória com custo') {
        this.io.print('\nA criatura cai. Foi a sua lâmina — e o mundo viu.');
        const kill = this.engine.resolveAction('matar o soldado da Inquisição que atacou o acampamento');
        this.showConsequences(kill.immediateConsequences, 'Consequências imediatas do golpe final');
        this.showConsequences(kill.latentConsequences, 'Consequências latentes (adormecidas)');
        this.recordLatents(kill.latentConsequences);
        killedByYou = true;
      } else {
        this.io.print('\nVocê falha — e é Elara quem desfere o golpe final. O sangue não é seu, mas a culpa é.');
        this.engine.applyExternalConsequences([
          { id: `culpa-${Date.now()}`, type: 'immediate', description: 'Elara matou por você. A culpa pesa.', affectedStatistic: 'sanity', amount: -10 },
        ]);
        this.io.print('Sanidade -10.');
      }
    } else if (res.kind === 'free') {
      this.resolveFreeAction(res.text);
      killedByYou = res.text.toLowerCase().includes('matar');
    }

    this.io.print('\nUm civil de Westmarch morre no ataque — culpa do Inquisidor. Você sente responsabilidade.');
    this.engine.recordDeath('civil-westmarch', 'Civil de Westmarch', 'Morto durante o ataque do Inquisidor', 'Westmarch');
    this.io.print(`Mortos que permanecem mortos: ${this.engine.getGameState().continuity.deads_that_stay_dead.join(', ')}`);
    if (killedByYou) {
      this.io.print('Você matou hoje. O mundo não vai esquecer — e nem você.');
    }
    this.showState();
    this.stage = 'tomo';
    this.saveNow(true);
  }

  private async sceneTomo(): Promise<void> {
    this.io.print(header('ATO 2 — A QUEST DO TOMO ESTILHAÇADO'));
    this.io.print('Nas ruínas pré-Fratura de Castellora, uma presença antiga se faz sentir.');
    this.io.print('Sylvaine, a Rainha Élfica, entra em comunicação: ela sabe o que é a Fratura — e sabe algo sobre o seu despertar.');
    this.io.print('Ela oferece conhecimento perigoso — e pede ajuda numa missão ambígua: recuperar o Tomo Estilhaçado.');
    const accept = await this.menu('Sylvaine oferece a quest "Recover the Shattered Tome".', [
      'Aceitar a quest',
      'Recusar a quest',
    ]);
    if (accept.kind === 'choice' && accept.index === 1) {
      this.io.print('\nSylvaine não insiste — mas o olhar dela diz que o tomo vai te encontrar de qualquer jeito.');
      const again = await this.menu('Ela aguarda sua resposta final.', [
        'Aceitar mesmo assim',
        'Recusar de vez',
      ]);
      if (again.kind === 'choice' && again.index === 1) {
        this.flags.tomeRefused = true;
        this.tomeStatus = 'failed';
        this.io.print('\nVocê recusa. O tomo permanece nas ruínas — e a verdade sobre você, também.');
        this.stage = 'pos-tomo';
        this.saveNow(true);
        return;
      }
    }
    if (accept.kind === 'free') {
      this.resolveFreeAction(accept.text);
    }
    const tomeQuest = buildTomeQuest();
    this.quests.initiateQuest(tomeQuest);
    this.tomeStatus = 'active';
    this.io.print(`\nQuest aceita: ${tomeQuest.title} — ${tomeQuest.description}`);
    this.showQuests();

    const objectiveScenes: { id: string; text: string; difficulty: number }[] = [
      { id: 'find-tome', text: 'Você entra nas ruínas pré-Fratura. Símbolos antigos pulsam nas paredes, como se respirassem.', difficulty: 2 },
      { id: 'survive-guardian', text: 'O guardião do templo desperta — pedra, magia e ódio antigo em forma de sentinela.', difficulty: 3 },
      { id: 'return-tome', text: 'Com o tomo em mãos, o caminho de volta se fecha atrás de você. A floresta quer o livro de volta.', difficulty: 2 },
    ];
    for (const obj of objectiveScenes) {
      this.io.print(`\n${obj.text}`);
      for (;;) {
        const outcome = await this.fightScene({
          description: `superar o desafio: ${tomeQuest.objectives.find((o) => o.id === obj.id)?.description ?? obj.id}`,
          obstacle: obj.id === 'survive-guardian' ? 'O guardião do templo pré-Fratura' : 'As ruínas pré-Fratura e seus perigos',
          difficulty: obj.difficulty,
          allies: ['Elara', 'Thorne'],
          allowEpic: true,
        });
        if (outcome === 'vitória plena' || outcome === 'vitória com custo') {
          const upd = this.quests.updateObjective(tomeQuest.id, obj.id, true);
          this.tomeCompleted.push(obj.id);
          this.io.print(`\n${upd.progressMessage}`);
          break;
        }
        this.io.print('\nVocê falha — e a falha deixa marca. O objetivo continua ali, esperando.');
        const retry = await this.menu('O que você faz?', [
          'Tentar de novo',
          'Abandonar a quest',
        ]);
        if (retry.kind === 'choice' && retry.index === 1) {
          const fail = this.quests.failQuest(tomeQuest.id);
          this.io.print(`\n${fail.failure}`);
          this.engine.applyExternalConsequences(fail.consequences);
          this.showConsequences(fail.consequences, 'Consequências');
          this.tomeStatus = 'failed';
          this.stage = 'pos-tomo';
          this.saveNow(true);
          return;
        }
      }
    }

    const routeIdx = await this.pickOne('O tomo está em suas mãos. Como você conclui a quest?', [
      'Caminho padrão — entregar o tomo como combinado',
      'Caminho alternativo — ler o tomo antes de entregar',
      'Caminho nobre — entregar o tomo e proteger quem precisa',
      'Traição — ficar com o tomo e mentir para Sylvaine',
    ]);
    const route: QuestRoute = (['standard', 'alternate', 'noble', 'betrayal'] as QuestRoute[])[routeIdx];
    const done = this.quests.completeQuest(tomeQuest, route);
    this.tomeStatus = 'completed';
    this.tomeRoute = route;
    this.xp += done.reward.experience;
    this.gold += done.reward.gold;
    this.protagonist.inventory.push(...tomeQuest.reward.items);
    this.io.print(`\nQuest concluída pela rota ${route}: ${done.reward.experience} XP, ${done.reward.gold} de ouro, itens: ${done.reward.items.join(', ')}`);
    this.engine.applyExternalConsequences(done.consequences);
    this.showConsequences(done.consequences, 'Consequências da conclusão');
    this.showConsequences(done.latentConsequences, 'Consequências latentes');
    this.recordLatents(done.latentConsequences);
    this.showState();
    this.stage = 'pos-tomo';
    this.saveNow(true);
  }

  private async scenePosTomo(): Promise<void> {
    this.io.print(header('ATO 3 — A PERSEGUIÇÃO (início)'));
    this.io.print('O Inquisidor-Mor descobre a sua existência — e envia um exército para capturá-lo.');
    this.io.print('Na fuga, Elara revela o que guardava: ela foi ordenada a matá-lo. Mas se recusou. Agora, ela é herege — e vocês dois fogem da Igreja.');
    this.io.print('À frente, entre as brumas, ergue-se Sanctum: o refúgio secreto, as montanhas flutuantes — e The Wanderer, o monge sem nome, que observa tudo.');
    this.io.print('A escolha fundamental se aproxima: Poder ou Humanidade?');

    if (this.latents.length > 0) {
      this.io.print('\nSemanas depois, na estrada: uma mulher se aproxima — a irmã do soldado morto. Ela reconhece você.');
      const triggered = this.worldState.checkTriggers(
        'A irmã do soldado morto aparece na estrada e reconhece você'
      );
      if (triggered.length > 0) {
        this.io.print('\nUma consequência latente desperta:');
        this.engine.applyExternalConsequences(triggered);
        this.showConsequences(triggered, 'Consequências latentes DISPARADAS');
        for (const t of triggered) {
          this.latents = this.latents.filter((l) => l.id !== t.id);
          this.engine.getGameState().continuity.permanentConsequences.push(t);
        }
      }
    }
    this.showState();

    const end = await this.menu('A primeira parte da sua jornada termina aqui — por enquanto.', [
      'Salvar e encerrar por aqui',
      'Continuar explorando livremente (ações livres, até você dizer "sair")',
    ]);
    if (end.kind === 'choice' && end.index === 1) {
      this.io.print('\n— EXPLORAÇÃO LIVRE —');
      this.io.print('Escreva o que você quer fazer. Comandos: ajuda, estado, quests, vinculos, salvar, sair.');
      for (;;) {
        const line = await this.io.ask('\nO que você faz? ');
        if (line === null) throw new ExitGame(true);
        const cmd = line.trim().toLowerCase();
        if (cmd === 'sair') break;
        if (cmd === 'salvar') {
          this.saveNow();
          continue;
        }
        if (cmd === 'ajuda') {
          this.printHelp();
          continue;
        }
        if (cmd === 'estado') {
          this.showState();
          continue;
        }
        if (cmd === 'quests') {
          this.showQuests();
          continue;
        }
        if (cmd === 'vinculos' || cmd === 'vínculos') {
          this.showBonds();
          continue;
        }
        if (line.trim() === '') continue;
        this.resolveFreeAction(line.trim());
      }
    }
    this.saveNow();
    this.io.print('\nObrigado por jogar. FRAGMENTA espera por você.');
  }

  // ------------------------------------------------------------------
  // Fluxo da história e menu inicial
  // ------------------------------------------------------------------

  private async runStory(): Promise<void> {
    for (;;) {
      switch (this.stage) {
        case 'despertar':
          await this.sceneDespertar();
          break;
        case 'elara':
          await this.sceneElara();
          break;
        case 'acampamento':
          await this.sceneAcampamento();
          break;
        case 'noite':
          await this.sceneNoite();
          break;
        case 'westmarch':
          await this.sceneWestmarch();
          break;
        case 'thorne':
          await this.sceneThorne();
          break;
        case 'primeira-morte':
          await this.scenePrimeiraMorte();
          break;
        case 'tomo':
          await this.sceneTomo();
          break;
        case 'pos-tomo':
          await this.scenePosTomo();
          return;
        default:
          return;
      }
    }
  }

  private async newGame(): Promise<void> {
    this.dialogue = new DialogueEngine();
    this.quests = new QuestEngine();
    this.elara = buildElara();
    this.thorne = buildThorne();
    this.xp = 0;
    this.gold = 0;
    this.stage = 'despertar';
    this.flags = {};
    this.latents = [];
    this.tomeStatus = 'not-started';
    this.tomeCompleted = [];
    this.tomeRoute = null;

    const character = await this.createCharacterFlow();
    character.health.current = 50; // O despertar: ferido, mas curável (campanha inicial).
    deriveStates(character);
    this.protagonist = character;
    this.engine = new FragmentaEngine(this.protagonist, buildWorld());
    this.worldState = new WorldStateManager(
      this.engine.getGameState().world,
      this.engine.getGameState().continuity
    );
    this.hasGame = true;
    this.io.print(header('O DESPERTAR EM FRAGMENTA'));
    this.io.print('Você vivia uma vida normal no mundo real. Naquela noite, foi esfaqueado tentando impedir um crime.');
    this.io.print('Você acordou aqui. Em FRAGMENTA. Ninguém sabe como você chegou. Ninguém sabe por quê. Você não sabe.');
    await this.runStory();
  }

  private async continueGame(): Promise<void> {
    const saves = listSaves();
    if (saves.length === 0) {
      this.io.print('\nAinda não há nenhum save. Comece um novo jogo primeiro.');
      return;
    }
    this.io.print('\nSaves encontrados:');
    saves.forEach((s, i) => {
      this.io.print(`  ${i + 1}. ${s.name} — ${STAGE_LABELS[s.stage] ?? s.stage} — salvo em ${s.savedAt}`);
    });
    const idx = await this.pickOne('Qual save você quer continuar?', saves.map((s) => `${s.name} (${STAGE_LABELS[s.stage] ?? s.stage})`));
    const data = loadGame(saves[idx].file);
    this.dialogue = new DialogueEngine();
    this.quests = new QuestEngine();
    this.restore(data);
    this.io.print(`\nBem-vindo de volta, ${this.protagonist.name}.`);
    this.io.print(`Você parou em: ${STAGE_LABELS[this.stage] ?? this.stage}.`);
    this.showState();
    await this.runStory();
  }

  public async run(): Promise<void> {
    this.io.print('============================================================');
    this.io.print('  FRAGMENTA — O Despertar em FRAGMENTA');
    this.io.print('  Um RPG narrativo de dark fantasy. Você decide. O mundo reage.');
    this.io.print('  Resolução narrativa, sem dados — o d20 só entra no Modo Épico,');
    this.io.print('  quando VOCÊ escolher usá-lo.');
    this.io.print('============================================================');
    for (;;) {
      this.io.print('\n— MENU INICIAL —');
      this.io.print('  1. Novo jogo');
      this.io.print('  2. Continuar (carregar save)');
      this.io.print('  3. Sair');
      const raw = await this.io.ask('\nSua escolha: ');
      if (raw === null) throw new ExitGame(false);
      const choice = raw.trim();
      if (choice === '1') {
        await this.newGame();
      } else if (choice === '2') {
        await this.continueGame();
      } else if (choice === '3') {
        this.io.print('\nAté logo, viajante.');
        return;
      } else {
        this.io.print('  Digite 1, 2 ou 3, por favor.');
      }
    }
  }

  public close(): void {
    this.io.close();
  }
}

async function main(): Promise<void> {
  const game = new Game();
  try {
    await game.run();
  } catch (e) {
    if (e instanceof ExitGame) {
      if (e.save) {
        try {
          game.saveNow(true);
        } catch {
          // Salvar na saída é melhor esforço; nunca deve quebrar a saída.
        }
      }
      console.log('\nA jornada pausa aqui. FRAGMENTA espera por você.');
    } else {
      throw e;
    }
  } finally {
    game.close();
  }
}

main().catch((err) => {
  console.error('Erro inesperado:', err);
  process.exit(1);
});

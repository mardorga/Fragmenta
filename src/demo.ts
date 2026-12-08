// src/demo.ts - FRAGMENTA Demo Jogável (roteirizado, sem interação)
// Roda a campanha inicial "O Despertar em FRAGMENTA":
// despertar nas ruínas -> encontro com Elara -> acampamento -> Westmarch
// e Thorne -> primeira morte -> quest "Recover the Shattered Tome".
//
// As decisões são roteirizadas (não há entrada do jogador) para que o
// demo rode sozinho e sirva como teste do motor. Resolução padrão:
// narrativa, sem dados. O modo d20 existe em combat-system.ts, mas
// NÃO é usado aqui.
//
// Uso: npm run demo   (compila e roda)
// Saída: console + save-demo.json na raiz do projeto.

import * as fs from 'fs';
import * as path from 'path';
import { Character, Faction, Fragment, NPC, Quest, World } from '../types';
import { FragmentaEngine } from '../code/game-engine';
import { DialogueEngine } from '../code/dialogue-system';
import { QuestEngine } from '../code/quest-system';
import {
  addBondMember,
  createProtagonist,
  deriveStates,
  summarizeProtagonist,
  validateProtagonist,
} from '../code/character';
import { resolveConflict } from '../code/combat-system';
import { WorldStateManager } from '../code/world-state';
import { buildElara, buildThorne, buildTomeQuest, buildWorld } from './world';

function header(title: string): void {
  console.log('\n' + '='.repeat(70));
  console.log(title);
  console.log('='.repeat(70));
}

function showState(engine: FragmentaEngine, label: string): void {
  const p = engine.getGameState().protagonist;
  console.log(`\n[${label}]`);
  console.log(summarizeProtagonist(p));
}

function showConsequences(list: { description: string; affectedStatistic: string; amount: number; type: string }[], label: string): void {
  if (list.length === 0) {
    console.log(`${label}: nenhuma.`);
    return;
  }
  console.log(`${label}:`);
  for (const c of list) {
    console.log(`  - (${c.type}) ${c.description} [${c.affectedStatistic} ${c.amount > 0 ? '+' : ''}${c.amount}]`);
  }
}

// ---------------------------------------------------------------------------
// Demo
// ---------------------------------------------------------------------------

function main(): void {
  console.log('FRAGMENTA — Demo Jogável (campanha inicial: "O Despertar em FRAGMENTA")');
  console.log('Resolução narrativa, sem dados. Decisões roteirizadas.');

  // --- Protagonista (template) ---
  const creation = createProtagonist({
    name: 'Rafael',
    appearance: 'Homem de 28 anos, estatura média, cabelos escuros, cicatriz recente no peito.',
    ageBefore: 28,
    gender: 'masculino',
    background: 'Vivia uma vida normal no mundo real. Naquela noite, foi esfaqueado tentando impedir um assalto.',
    relationships: 'Ninguém esperando por ele em casa — só a lembrança de uma vida que estava finalmente dando certo.',
    greatestJoy: 'A sensação de que a vida, enfim, estava dando certo.',
    greatestFear: 'Morrer sem que ninguém saiba o que aconteceu com ele.',
    transitionMoment: 'Tentando salvar alguém durante um assalto.',
    lastThought: '"Não pode terminar assim. Não agora."',
    attributes: { strength: 3, cunning: 3, presence: 3, resolve: 4, vitality: 3 },
    values: { Honra: 5, Verdade: 4, Sobrevivência: 4, Liberdade: 3, Poder: 2 },
    traits: ['Leal', 'Curioso', 'Cautioso'],
    morality: 'pragmatico',
    objectives: ['Descobrir por que você foi trazido', 'Encontrar caminho de volta para casa'],
    trauma: 'A faca. O momento em que a vida estava dando certo — e acabou.',
    secret: 'Não sabe dizer se tentou impedir o assalto por coragem ou por impulso.',
    guilt: 'Culpa-se por não ter sido rápido o bastante.',
    relationshipType: 'Companheirismo profundo',
    attachmentPattern: 'Balanceado (a perda dói, mas não quebra)',
    powerType: 'Conhecimento supremo',
    playStyle: 'Exploração e descoberta',
    tone: 'Balanceado',
    motto: '"O que aconteceu, aconteceu. O que eu faço agora é escolha minha."',
  });
  const protagonist: Character = creation.character;
  if (creation.errors.length > 0) console.log('ERROS NA FICHA:', creation.errors);
  if (creation.warnings.length > 0) console.log('AVISOS NA FICHA:', creation.warnings);
  console.log('Validação da ficha:', validateProtagonist(protagonist).length === 0 ? 'OK (sem erros)' : validateProtagonist(protagonist));

  // O despertar: ferido, mas curável (campanha inicial).
  // 50 de vida = estado "ferido" pela tabela de MECHANICS.md (< 60).
  protagonist.health.current = 50;
  deriveStates(protagonist);

  const world = buildWorld();
  const engine = new FragmentaEngine(protagonist, world);
  const dialogue = new DialogueEngine();
  const quests = new QuestEngine();
  const worldState = new WorldStateManager(world, engine.getGameState().continuity);
  const elara = buildElara();
  const thorne = buildThorne();

  showState(engine, 'FICHA INICIAL');

  // --- Cena 1: O Despertar ---
  header('ATO 1 — CENA 1: O DESPERTAR (ruínas entre Castellora e Aethermoor)');
  console.log('Você acorda num corpo que reconhece, mas não é exatamente o seu. Está ferido, mas curável.');
  console.log('À volta: ruínas de uma estrutura antiga, símbolos que você não reconhece e um silêncio profundo que dói nos ouvidos.');
  const wake = engine.resolveAction('acordar nas ruínas ferido e pedir ajuda');
  console.log('\n' + wake.narrativeResult);
  console.log(wake.worldReaction);
  showConsequences(wake.immediateConsequences, 'Consequências imediatas');
  showConsequences(wake.latentConsequences, 'Consequências latentes');

  // --- Cena 2a: Encontro com Elara (diálogo 1) ---
  header('ATO 1 — CENA 1 (cont.): ENCONTRO COM ELARA');
  const p = engine.getGameState().protagonist;
  const firstTalk = dialogue.initiateDialogue(elara, {
    soul: p.states.soul,
    body: p.states.body,
    mind: p.states.mind,
  });
  console.log(`Tom do diálogo (confiança ${elara.trustScore}): ${firstTalk.tone}`);
  console.log('\nElara: ' + firstTalk.initialText);
  console.log('\nOpções disponíveis:');
  firstTalk.availableResponses.forEach((o) => console.log(`  - [${o.id}] ${o.text}`));
  console.log('  (A opção "ask-secret" NÃO aparece: exige confiança > 50 e a confiança é 0. O filtro de requisitos funciona.)');

  console.log('\nDECISÃO 1: responder com honestidade.');
  const answer = dialogue.selectResponse(elara, 'honest', 'start');
  console.log('\nElara: ' + answer.npcReaction);
  console.log(`Mudança de relacionamento: ${answer.relationshipShift > 0 ? '+' : ''}${answer.relationshipShift} (tom: ${answer.tone})`);
  elara.trustScore += answer.relationshipShift;
  console.log(`Confiança de Elara agora: ${elara.trustScore}`);
  showConsequences(answer.consequences, 'Consequências do diálogo');

  addBondMember(protagonist, {
    id: 'elara', name: 'Elara', role: 'Paladina Abalada',
    bondType: 'romantic', intensity: 15, vowTaken: false,
    submissionLevel: 'partial', rituals: [],
    secrets: ['Foi ordenada a assassinar o protagonista, mas se recusou.'],
    loyaltyScore: elara.trustScore,
  }, 'harem');
  console.log('Vínculo inicial com Elara formado: intensidade 15/100 (campanha inicial).');

  const secretTry = dialogue.attemptSecretReveal(elara, elara.trustScore);
  console.log(`Tentativa de revelar segredo de Elara (confiança ${elara.trustScore} < 60): ${secretTry.success ? 'revelado' : 'FALHOU — confiança insuficiente. Correto.'}`);

  // --- Cena 2b: Acampamento ---
  header('ATO 1 — CENA 2: PRIMEIRO ACAMPAMENTO (clareira na Floresta Proibida)');
  console.log('Elara cura seus ferimentos com magia divina. Você descobre que ela não é inteiramente humana — herança élfica.');
  console.log('Ela descobre que a magia não funciona normalmente em você.');
  console.log('\nDECISÃO 2: prometer a Elara que vai descobrir a verdade sobre a Fratura.');
  const vow = engine.resolveAction('prometer a Elara que vai descobrir a verdade sobre a Fratura');
  console.log('\n' + vow.narrativeResult);
  showConsequences(vow.immediateConsequences, 'Consequências imediatas');
  showConsequences(vow.latentConsequences, 'Consequências latentes');
  showState(engine, 'APÓS O VOTO (Ligação deve ser 10: só o juramento imediato; o voto latente só surge com voto formal)');

  console.log('\n— Encontro noturno: criaturas vêm pela noite. —');
  const fight = resolveConflict(
    protagonist,
    { description: 'lutar ao lado de Elara contra as criaturas da noite', approach: 'força' },
    { description: 'Criaturas manifestadas pela magia da Floresta Proibida', difficulty: 3 },
    { alliesPresent: ['Elara'] }
  );
  console.log(`\nConflito narrativo (sem dados): ${fight.outcome} (capacidade ${fight.capability} vs. dificuldade ${fight.difficulty}, margem ${fight.margin})`);
  console.log(fight.narrative);
  console.log('Custo: ' + fight.costDescription);
  engine.applyExternalConsequences(fight.consequences);
  engine.updateBond('elara', 10, 'Lutaram lado a lado contra as criaturas da noite.');
  elara.trustScore = 55; // A noite de vigília e a luta lado a lado (narrativa, não uma só opção).
  console.log('A noite de vigília e a luta lado a lado elevam a confiança de Elara para 55.');
  showState(engine, 'APÓS A LUTA NOTURNA');

  // Diálogo 2 com Elara — mesmo NPC, tom DIFERENTE (o tom agora altera o texto).
  console.log('\n— Conversa profunda junto à fogueira (mesma Elara, confiança 55) —');
  const secondTalk = dialogue.initiateDialogue(elara, {
    soul: p.states.soul,
    body: p.states.body,
    mind: p.states.mind,
  });
  console.log(`Tom do diálogo (confiança ${elara.trustScore}): ${secondTalk.tone}`);
  console.log('\nElara: ' + secondTalk.initialText);
  console.log('Opções agora disponíveis (a pergunta sobre a Igreja APARECE, pois a confiança superou 50):');
  secondTalk.availableResponses.forEach((o) => console.log(`  - [${o.id}] ${o.text}`));

  // --- Cena 3: Westmarch e Thorne ---
  header('ATO 1 — CENA 3: A ALDEIA DE WESTMARCH (primeira cidade de Castellora)');
  console.log('Vocês chegam a uma aldeia medieval. Acolhimento inicial, depois suspeita. Começam a falar sobre "o Estrangeiro".');
  const thorneTalk = dialogue.initiateDialogue(thorne, {
    soul: p.states.soul,
    body: p.states.body,
    mind: p.states.mind,
  });
  console.log(`\nTom do diálogo com Thorne (confiança ${thorne.trustScore}): ${thorneTalk.tone}`);
  console.log('\nThorne: ' + thorneTalk.initialText);
  console.log('\nDECISÃO 3: confiar em Thorne e aceitar comida e descanso.');
  const thorneAnswer = dialogue.selectResponse(thorne, 'trust', 'start');
  console.log('\nThorne: ' + thorneAnswer.npcReaction);
  thorne.trustScore += thorneAnswer.relationshipShift;
  addBondMember(protagonist, {
    id: 'thorne', name: 'Thorne', role: 'Capitão da Guarda',
    bondType: 'platonic', intensity: 20, vowTaken: false,
    submissionLevel: 'partial', rituals: [],
    secrets: ['Seu filho vive, mas foi corrompido pela Igreja.'],
    loyaltyScore: thorne.trustScore,
  }, 'allies');
  console.log(`Vínculo com Thorne formado: intensidade 20/100. Confiança: ${thorne.trustScore}.`);

  // --- Ato 2: Primeira Morte + Quest ---
  header('ATO 2 — A PRIMEIRA MORTE E A QUEST "RECOVER THE SHATTERED TOME"');
  console.log('Um inimigo criado pelo Inquisidor-Mor aparece para "testar" você.');
  const kill = engine.resolveAction('matar o soldado da Inquisição que atacou o acampamento');
  console.log('\n' + kill.narrativeResult);
  console.log(kill.worldReaction);
  showConsequences(kill.immediateConsequences, 'Consequências imediatas');
  showConsequences(kill.latentConsequences, 'Consequências latentes (adormecidas)');
  showState(engine, 'APÓS A PRIMEIRA MORTE');

  console.log('\nUm civil de Westmarch morre no ataque (culpa do Inquisidor). Você sente responsabilidade.');
  engine.recordDeath('civil-westmarch', 'Civil de Westmarch', 'Morto durante o ataque do Inquisidor', 'Westmarch');
  const secondDeathTry = worldState.recordDeath('civil-westmarch');
  console.log(`Registrar a mesma morte de novo: ${secondDeathTry ? 'registrou (ERRO!)' : 'recusado — mortos permanecem mortos. Correto.'}`);
  console.log('Mortos que permanecem mortos:', engine.getGameState().continuity.deads_that_stay_dead.join(', '));

  const tomeQuest: Quest = buildTomeQuest();
  console.log('\nSylvaine oferece a quest: "Recover the Shattered Tome".');
  quests.initiateQuest(tomeQuest);
  console.log(`Quests ativas (getActiveQuests corrigido): ${quests.getActiveQuests().map((q) => q.title).join(', ')}`);
  for (const objId of ['find-tome', 'survive-guardian', 'return-tome']) {
    const upd = quests.updateObjective('quest-tome', objId, true);
    console.log(`  Objetivo "${objId}": ${upd.progressMessage}`);
  }
  const done = quests.completeQuest(tomeQuest, 'noble');
  console.log(`\nQuest concluída pela rota NOBRE: ${done.reward.experience} XP (100 x 1,5), ${done.reward.gold} de ouro (50 x 0,8), itens: ${done.reward.items.join(', ')}`);
  showConsequences(done.consequences, 'Consequências da conclusão');
  showConsequences(done.latentConsequences, 'Consequências latentes da quest');
  engine.applyExternalConsequences(done.consequences);
  showState(engine, 'APÓS A QUEST (a rota nobre reduz a corrupção em 5)');

  // --- Travessia e gatilho latente ---
  header('ATO 3 — TRAVESSIA E CONSEQUÊNCIA LATENTE');
  const travel = worldState.travelToFragment('castellora', 'aethermoor');
  console.log(travel.message);
  const blocked = worldState.travelToFragment('castellora', 'neoncor');
  console.log('Tentativa sem conexão (Castellora -> Neoncor): ' + blocked.message);
  worldState.advanceTime(6);
  console.log(`Tempo do mundo: dia ${world.time.currentDay}, ${world.time.currentHour}h, estação ${world.time.season}.`);

  const latents = engine.getLatentConsequences();
  console.log(`\nConsequências latentes adormecidas: ${latents.length}`);
  for (const l of latents) {
    console.log(`  - ${l.description} (gatilho: "${l.trigger}") [facção: ${l.factionId ?? '—'}]`);
    worldState.addLatent(l);
  }
  console.log('\nSemanas depois, na estrada: a irmã do soldado morto aparece e reconhece você.');
  const triggered = worldState.checkTriggers('A irmã do soldado morto aparece na estrada e reconhece você');
  showConsequences(triggered, 'Consequências latentes DISPARADAS pelo gatilho');
  // O disparo é aplicado PELO MOTOR (triggerLatentConsequence): ele aplica
  // o efeito, tira a consequência da lista de latentes e a registra como
  // permanente — uma única vez, sem duplicar.
  for (const t of triggered) {
    engine.triggerLatentConsequence(t.id);
  }
  console.log(`Consequências latentes restantes no motor: ${engine.getLatentConsequences().length} (era 1; o gatilho consumiu a vingança).`);
  const church = world.factions.find((f) => f.id === 'church')!;
  console.log(`Reputação com a Igreja da Chama Eterna agora: ${church.playerReputation} (era 0; a vingança latente aplicou -30).`);

  // --- Final ---
  header('FIM DO DEMO — ESTADO FINAL');
  showState(engine, 'ESTADO FINAL');
  console.log(`\nDecisões registradas no motor: ${engine.getDecisionHistory().length}`);
  engine.getDecisionHistory().forEach((d, i) => console.log(`  ${i + 1}. ${d.description}`));
  console.log(`Consequências latentes restantes: ${engine.getLatentConsequences().length}`);
  console.log(`Histórico de quests: ${quests.getQuestHistory().map((q) => `${q.questName} (${q.routeTaken})`).join(', ')}`);
  console.log(`Memória de Elara: ${dialogue.getNpcMemory('elara').join(' | ')}`);
  console.log(`Métricas de engajamento (narrador): investimento emocional ${engine.getEngagementMetrics().emotional_investment}, coerência do mundo ${engine.getEngagementMetrics().world_coherence}.`);

  const save = {
    savedAt: new Date().toISOString(),
    protagonist,
    world: {
      name: world.name,
      time: world.time,
      factions: world.factions.map((f) => ({ id: f.id, name: f.name, playerReputation: f.playerReputation })),
      currentFragment: engine.getGameState().session.currentFragment,
    },
    decisions: engine.getDecisionHistory(),
    latentConsequences: engine.getLatentConsequences(),
    deadThatStayDead: engine.getGameState().continuity.deads_that_stay_dead,
    questHistory: quests.getQuestHistory(),
    engagementMetrics: engine.getEngagementMetrics(),
  };
  const savePath = path.join(process.cwd(), 'save-demo.json');
  fs.writeFileSync(savePath, JSON.stringify(save, null, 2), 'utf-8');
  console.log(`\nEstado salvo em: ${savePath}`);
  console.log('\nBem-vindo a FRAGMENTA. Sua jornada acaba de começar.');
}

main();

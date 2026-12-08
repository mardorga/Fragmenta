// src/world.ts — FRAGMENTA: construção do mundo e dos NPCs iniciais
//
// Os construtores aqui são os mesmos do demo roteirizado (src/demo.ts),
// extraídos para um módulo compartilhado para que a CLI jogável use
// exatamente o mesmo mundo, as mesmas facções e as mesmas árvores de
// diálogo. Fonte dos dados: docs/WORLD-LORE.md e
// original/examples/npcs/main-npcs.md.

import { Faction, Fragment, NPC, Quest, World } from '../types';

export function buildWorld(): World {
  const fragments: Fragment[] = [
    {
      id: 'castellora', name: 'Castellora',
      description: 'Reino feudal de castelos de pedra cinzenta, onde a magia funciona plenamente e a Igreja da Chama Eterna manda.',
      characteristics: 'Feudal, medieval, hierarquia rígida',
      technology_level: 'Espadas, cavalos, castelos, feitiçaria clássica',
      dominant_culture: 'Monarquias e Igreja da Chama Eterna',
      dangers: ['Inquisição', 'Bandidos nas estradas', 'Ruínas pré-Fratura'],
      rulers: ['aurelius', 'cassius'],
      laws: ['A magia sem aprovação da Igreja é heresia.'],
      connected_to: ['aethermoor', 'dusthaven', 'sanctum'],
    },
    {
      id: 'aethermoor', name: 'Aethermoor',
      description: 'Mundo puramente mágico: florestas vivas, cidades cristalinas, magia como lei física.',
      characteristics: 'Mágico, florestas vivas, luz fluorescente',
      technology_level: 'Nenhuma tecnologia, só encantamentos',
      dominant_culture: 'Elfos antigos e fae',
      dangers: ['Fae caprichosos', 'Magia instável'],
      rulers: ['sylvaine'],
      laws: ['A magia é sagrada e não se vende.'],
      connected_to: ['castellora', 'sanctum'],
    },
    {
      id: 'neoncor', name: 'Neoncor',
      description: 'Cidade cyberpunk sob chuva constante, onde corporações controlam tudo e a magia é fraca.',
      characteristics: 'Urbano, neo-noir, desigualdade extrema',
      technology_level: 'Computadores, armas de plasma, implantes',
      dominant_culture: 'Corporações e submundo',
      dangers: ['Syndicate', 'OmniTech', 'IAs renegadas'],
      rulers: ['ghost'],
      laws: ['A Lower City não tem lei.'],
      connected_to: ['dusthaven', 'sanctum'],
    },
    {
      id: 'chronus', name: 'Chronus',
      description: 'Zona de tempo instável: dias se repetem, décadas passam em horas.',
      characteristics: 'Temporal, loops, envelhecimento aleatório',
      technology_level: 'Máquinas temporais instáveis',
      dominant_culture: 'Nômades temporais e Cronos Keepers',
      dangers: ['Loops temporais', 'Envelhecimento súbito'],
      rulers: [],
      laws: ['O tempo não obedece a ninguém aqui.'],
      connected_to: ['umbral-deep', 'sanctum'],
    },
    {
      id: 'umbral-deep', name: 'Umbral Deep',
      description: 'Oceano escuro infinito, cidades submarinas bioluminescentes e entidades abissais.',
      characteristics: 'Abissal, pressão extrema, frio constante',
      technology_level: 'Magia abissal e bioluminescência',
      dominant_culture: 'Sereias ascendentes',
      dangers: ['Entidades abissais', 'A Rainha Sereia'],
      rulers: ['thalassa'],
      laws: ['O abismo cobra tudo.'],
      connected_to: ['chronus', 'sanctum'],
    },
    {
      id: 'dusthaven', name: 'Dusthaven',
      description: 'Deserto infinito de ruínas, tecnologia antiga semifuncional e radiação leve.',
      characteristics: 'Deserto, ruínas, mutações',
      technology_level: 'Tecnologia pré-Fratura semienterrada',
      dominant_culture: 'Catadores e mutantes',
      dangers: ['Radiação', 'Guardiões robóticos'],
      rulers: ['cipher'],
      laws: ['Quem acha, guarda. Quem guarda, defende.'],
      connected_to: ['castellora', 'neoncor', 'sanctum'],
    },
    {
      id: 'sanctum', name: 'Sanctum',
      description: 'Dimensão semifísica sagrada, montanhas flutuantes e templos de várias religiões. Conecta-se a todos os fragmentos.',
      characteristics: 'Sagrado, semi-físico, neutro',
      technology_level: 'Magia forte, mas controlada',
      dominant_culture: 'Monges ascetas e peregrinos',
      dangers: ['A neutralidade tem preço'],
      rulers: ['wanderer'],
      laws: ['Nenhuma violência dentro do Sanctum.'],
      connected_to: ['castellora', 'aethermoor', 'neoncor', 'chronus', 'umbral-deep', 'dusthaven'],
    },
  ];

  const factions: Faction[] = [
    {
      id: 'church', name: 'Igreja da Chama Eterna',
      description: 'Religião dominante de Castellora. O deus não fala há 200 anos; o Inquisidor-Mor manda de fato.',
      leader: 'cassius',
      goals: ['Controlar a magia', 'Manter a Igreja no poder', 'Eliminar a magia suja'],
      allies: [], enemies: ['void', 'syndicate'],
      playerReputation: 0, methods: 'deception',
    },
    {
      id: 'syndicate', name: 'The Syndicate',
      description: 'Crime organizado de Neoncor, liderado pelo misterioso Ghost.',
      leader: 'ghost',
      goals: ['Derrotar a OmniTech', 'Libertar a Lower City'],
      allies: [], enemies: ['omnitech'],
      playerReputation: 0, methods: 'violence',
    },
    {
      id: 'omnitech', name: 'OmniTech',
      description: 'Corporação monopolista de Neoncor. Sua IA principal pode estar se tornando consciente.',
      leader: 'omnitech-director',
      goals: ['Controlar Neoncor', 'Explorar a magia tecnológica'],
      allies: [], enemies: ['syndicate'],
      playerReputation: 0, methods: 'deception',
    },
    {
      id: 'cronos', name: 'Cronos Keepers',
      description: 'Estudiosos que tentam estabilizar o tempo em Chronus.',
      leader: 'cronos-keeper',
      goals: ['Estabilizar Chronus', 'Compreender a Fratura'],
      allies: [], enemies: [],
      playerReputation: 0, methods: 'diplomacy',
    },
    {
      id: 'void', name: 'Cult of the Void',
      description: 'Culto crescente em toda parte: a Fratura foi uma libertação; o vazio é o destino.',
      leader: 'void-prophet',
      goals: ['Acelerar o colapso de FRAGMENTA'],
      allies: [], enemies: ['church'],
      playerReputation: 0, methods: 'supernatural',
    },
  ];

  return {
    name: 'FRAGMENTA',
    fragments,
    time: { currentDay: 1, currentHour: 6, season: 'autumn' },
    factions,
    deities: [
      {
        id: 'chama-eterna', name: 'Chama Eterna',
        description: 'Deus supremo da Igreja. Não fala há 200 anos.',
        domain: ['Fogo', 'Fé', 'Ordem'],
        worshippers: ['church'],
        isAlive: false, intervention_level: 0,
        alignment: 'neutral',
        secrets: ['O deus pode nunca ter existido — ou pode estar morto.'],
      },
    ],
    events: [],
  };
}

export function buildElara(): NPC {
  return {
    id: 'elara',
    name: 'Elara',
    fragment: 'castellora',
    role: 'Paladina Abalada',
    faction: 'church',
    description: 'Mulher de 28 anos, cabelos negros curtos, cicatriz na bochecha esquerda, olhos azuis que não piscam.',
    personality: 'Força aparente absoluta, solidão profunda, humor seco, honra pessoal acima de ordens.',
    secrets: ['Foi ordenada a assassinar o protagonista, mas se recusou no último momento.'],
    motivations: ['Descobrir a verdade sobre a morte de sua família', 'Derrotar o Inquisidor-Mor'],
    hidden_agenda: 'A Igreja matou sua família',
    dialogue: {
      currentNodeId: 'start',
      history: [],
      nodes: [
        {
          id: 'start',
          npcText: 'Quem é você? Você não deveria estar aqui. Fale — e pense bem antes de mentir, porque eu sei reconhecer uma mentira.',
          options: [
            {
              id: 'honest',
              text: 'Eu não sei como cheguei aqui. Acordei ferido nestas ruínas — no meu mundo, fui esfaqueado tentando impedir um assalto.',
              nextNodeId: 'trust',
              moralWeight: 10,
              consequences: [],
            },
            {
              id: 'hide',
              text: 'Não é da sua conta. Afaste a espada.',
              nextNodeId: 'wary',
              moralWeight: -5,
              consequences: [],
            },
            {
              id: 'ask-secret',
              text: 'O que a Igreja esconde sobre a minha chegada?',
              nextNodeId: 'trust',
              moralWeight: 5,
              consequences: [],
              requirementsCheck: { type: 'trust', dc: 50 },
            },
          ],
        },
        {
          id: 'trust',
          npcText: 'Eu sinto algo em você... uma marca que não sei ler. Vou te levar a um lugar seguro — mas se me trair, a lâmina decide.',
          options: [
            {
              id: 'accept',
              text: 'Aceito sua proteção. Não vou traí-la.',
              nextNodeId: 'end',
              moralWeight: 10,
              consequences: [],
            },
          ],
        },
        {
          id: 'wary',
          npcText: 'Então guarde seus segredos. Mas não espere que eu guarde você.',
          options: [
            {
              id: 'leave',
              text: 'Recuar em silêncio.',
              nextNodeId: 'end',
              moralWeight: 0,
              consequences: [],
            },
          ],
        },
        {
          id: 'end',
          npcText: 'O caminho é longo. Ande atrás de mim — e não toque em nada.',
          options: [],
        },
      ],
    },
    bond: null,
    trustScore: 0,
    deception_level: 10,
  };
}

export function buildThorne(): NPC {
  return {
    id: 'thorne',
    name: 'Thorne',
    fragment: 'castellora',
    role: 'Capitão da Guarda de Westmarch',
    faction: 'church',
    description: 'Homem de 35 anos, musculoso, cicatrizes de combate, olho direito de vidro mágico.',
    personality: 'Obediente mas inteligente. Nunca questionou ordens — até agora. Respira honra.',
    secrets: ['Seu filho vive, mas foi corrompido pela Igreja.'],
    motivations: ['Servir o Rei', 'Descobrir por que seu filho desapareceu'],
    hidden_agenda: 'Seu filho foi usado em experimentos da Igreja',
    dialogue: {
      currentNodeId: 'start',
      history: [],
      nodes: [
        {
          id: 'start',
          npcText: 'A paladina responde por você, estrangeiro? Em Westmarch, quem chega responde por si. Diga: veio em paz ou veio para morrer?',
          options: [
            {
              id: 'trust',
              text: 'Vim em paz — e Elara pode confirmar. Só quero entender onde estou.',
              nextNodeId: 'welcome',
              moralWeight: 15,
              consequences: [],
            },
            {
              id: 'refuse',
              text: 'Não devo explicações a um capitão de aldeia.',
              nextNodeId: 'cold',
              moralWeight: -10,
              consequences: [],
            },
          ],
        },
        {
          id: 'welcome',
          npcText: 'Paz, então. Comida e descanso, e depois conversamos sobre este lugar que você chama de "Fragmenta" — embora ninguém aqui use esse nome.',
          options: [],
        },
        {
          id: 'cold',
          npcText: 'Então seguirá seu caminho sozinho — e eu seguirei o seu, discretamente, até saber o que você é.',
          options: [],
        },
      ],
    },
    bond: null,
    trustScore: 0,
    deception_level: 5,
  };
}

export function buildTomeQuest(): Quest {
  return {
    id: 'quest-tome',
    title: 'Recover the Shattered Tome',
    description: 'Um livro antigo que contém verdades sobre a sua origem, guardado numa zona hostil de Castellora.',
    giver: 'Sylvaine, Rainha Élfica',
    giverNpcId: 'sylvaine',
    objectives: [
      { id: 'find-tome', description: 'Encontrar o Tomo Estilhaçado nas ruínas pré-Fratura', completed: false },
      { id: 'survive-guardian', description: 'Sobreviver ao guardião do templo', completed: false },
      { id: 'return-tome', description: 'Entregar o tomo a Sylvaine', completed: false },
    ],
    reward: {
      experience: 100,
      gold: 50,
      items: [
        {
          id: 'tome', name: 'Tomo Estilhaçado',
          description: 'Livro antigo com verdades sobre a origem do protagonista.',
          rarity: 'artifact', type: 'arcane', weight: 1, value: 500,
          properties: [{ name: 'Verdade', effect: 'Revela fragmentos do passado.' }],
          cursed: false, owner: null,
        },
      ],
      relationshipModifiers: new Map([['sylvaine', 20]]),
    },
  };
}

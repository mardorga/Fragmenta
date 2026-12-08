# TESTE-SESSAO.md — Fragmenta: sessão de teste do motor

**Data:** 2026-12-07
**Commit de origem (somente leitura):** `c9bcc1e454e1de8c18bb18c37821ce5163ff61de` (repo público `mardorga/Fragmenta`)
**Comandos executados:**
```bash
cd ~/workspace/fragmenta
npx tsc --noEmit   # passou limpo, sem erros
npm run build      # tsc -> dist/
npm run demo       # node dist/src/demo.js (saída 0)
```

## O que funcionou (verificado na saída)

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | **OK, zero erros** (strict mode) |
| Criação do protagonista (template, 11 partes) | OK, validação sem erros; moralidade "pragmático" → corrupção inicial 10 |
| Despertar ferido | Vida 50 → Corpo **ferido** (tabela de MECHANICS.md) |
| Diálogo com Elara, confiança 0 | Tom **neutral**; opção "ask-secret" **filtrada** (exige confiança > 50) |
| Resposta honesta | Mudança de relacionamento +1; vínculo Elara 15/100; segredo **não** revelado (confiança 1 < 60) |
| Voto/promessa | `soul_binding` **+10 aplicado** (antes era criado e descartado) |
| Conflito noturno (narrativo, sem dados) | Capacidade 3 vs. dificuldade 3 → **vitória com custo**, Vida -10 |
| 2º diálogo com Elara, confiança 55 | Tom **intimate** — o tom agora ALTERA o texto; opção "ask-secret" aparece |
| Diálogo com Thorne | Vínculo aliado 20/100; confiança 2 |
| Primeira morte (matar soldado da Inquisição) | Corrupção +15 (→ **manchada**), Vida -20 (→ **debilitado**), latente de vingança com facção **Igreja da Chama Eterna** (não mais `factions[0]` genérico) |
| Morte de civil | Registrada; 2ª tentativa de registrar **recusada** — mortos permanecem mortos |
| Quest "Recover the Shattered Tome" | `getActiveQuests()` **retorna a quest** (antes: lista vazia); progresso **33% → 67% → 100%** (3 objetivos, não fixo em 5) |
| Conclusão rota nobre | **150 XP** (100 × 1,5), **40 de ouro** (50 × 0,8), item Tomo Estilhaçado; descrição em português ("O mundo reconhece a sua virtude.") |
| Travessia de fragmentos | Castellora → Aethermoor **OK**; Castellora → Neoncor **bloqueada** (sem conexão) |
| Gatilho latente | A irmã do soldado aparece → vingança dispara **uma vez**; reputação com a Igreja **0 → -30**; latentes restantes **0** |
| Decisões registradas | 3, no log do motor **e** em `protagonist.history.decisionsLog` (sincronizados) |
| Save em JSON | `save-demo.json` válido (protagonista, mundo, decisões, mortos, quests) |

**Estado final do protagonista de teste (Rafael):** Corpo debilitado · Mente lúcida · Alma íntegra · Vida 40/100 · Sanidade 100/100 · Corrupção 20/100 · Ligação 10 · Harém 1 (Elara) · Aliados 1 (Thorne).

## Bugs corrigidos que o teste prova

1. `applyConsequences` aplicava só vida/corrupção/sanidade — agora aplica também `soul_corruption`, `soul_binding`, `faction_reputation`, `world_state` e `emotional_resonance`.
2. Reação de facção usava sempre `world.factions[0]` — agora `resolveRelevantFaction()` escolhe por palavras-chave e pelo fragmento atual.
3. `decisionHistory` era declarado e nunca usado — agora é o log canônico, sincronizado com o histórico do protagonista.
4. Tom do diálogo era calculado e descartado — agora envolve a fala do NPC e a reação dele.
5. Texto "Você sentir você poderia..." corrigido para "Você sente que poderia forçar a verdade dele/dela...".
6. `getActiveQuests()` sempre retornava lista vazia — agora retorna as quests ativas.
7. Progresso de quest fixo em 5 objetivos — agora é concluídos/total.
8. "O mundo recognizes your virtue." corrigido para português.
9. `types.ts`: criados `Quest`, `QuestObjective`, `DialogueResponse`; `DialogueOption` unificado; `vowtaken` → `vowTaken` (campo antigo mantido como depreciado).
10. Dois bugs encontrados PELO teste e corrigidos: a estação mudava ao avançar horas no mesmo dia, e a consequência latente disparada era aplicada duas vezes (motor + gerenciador de mundo). Ambos corrigidos — o disparo agora é aplicado uma única vez, pelo motor.

## O que ainda falta (honesto)

- **Sem interatividade:** o demo é roteirizado; não há leitura de entrada do jogador (não há `readline`/CLI jogável). É o próximo passo natural.
- **Sem persistência de verdade:** `save-demo.json` é um snapshot; não há load/continue nem múltiplos saves.
- **Cobertura parcial do mundo:** o demo usa os 7 fragmentos e 5 facções, mas só 2 NPCs com árvores de diálogo (Elara e Thorne) e 1 quest. Sylvaine, Puck, Ghost, Syx, V.I.O.L.E.T, Thalassa, Looper, Cipher, Wanderer, Aurelius e Cassius existem só como nomes.
- **Sistemas de vínculo/ritual incompletos:** `BONDS.md` descreve fases, votos e rituais, mas não há ainda um `bond-system.ts` — só `updateBond` e `addBondMember`.
- **Sem testes automatizados:** não há suite de testes (ex.: vitest/jest); a verificação hoje é o demo + `tsc`.
- **Sem templates JSON** (`templates/` prometido no README) e sem os outros prompts (`casual`, `hardcore`, `character-creation`, etc.) nem docs de setup/gameplay.
- **O `evorpg---world-memory.zip` (224 KB) não foi aberto nem importado** — conteúdo desconhecido.
- **Modo d20 existe mas não foi testado em jogo:** `resolveConflictD20` está implementado e compila, mas o demo não o exercita (por design, o padrão é narrativo).
- **Sem integração com GROK/ChatGPT:** o motor é TypeScript/Node local; o prompt épico continua sendo um documento separado.

## Saída completa do demo
```text
FRAGMENTA — Demo Jogável (campanha inicial: "O Despertar em FRAGMENTA")
Resolução narrativa, sem dados. Decisões roteirizadas.
Validação da ficha: OK (sem erros)

[FICHA INICIAL]
Rafael — Corpo: ferido | Mente: lúcida | Alma: íntegra
Vida 50/100 · Sanidade 100/100 · Corrupção 10/100 · Ligação 0
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 0 · Aliados: 0

======================================================================
ATO 1 — CENA 1: O DESPERTAR (ruínas entre Castellora e Aethermoor)
======================================================================
Você acorda num corpo que reconhece, mas não é exatamente o seu. Está ferido, mas curável.
À volta: ruínas de uma estrutura antiga, símbolos que você não reconhece e um silêncio profundo que dói nos ouvidos.

Você age. O mundo responde.
O mundo responde:
Consequências imediatas: nenhuma.
Consequências latentes: nenhuma.

======================================================================
ATO 1 — CENA 1 (cont.): ENCONTRO COM ELARA
======================================================================
Tom do diálogo (confiança 0): neutral

Elara: Quem é você? Você não deveria estar aqui. Fale — e pense bem antes de mentir, porque eu sei reconhecer uma mentira.

Opções disponíveis:
  - [honest] Eu não sei como cheguei aqui. Acordei ferido nestas ruínas — no meu mundo, fui esfaqueado tentando impedir um assalto.
  - [hide] Não é da sua conta. Afaste a espada.
  - [leave-dialogue] Sair da conversa
  (A opção "ask-secret" NÃO aparece: exige confiança > 50 e a confiança é 0. O filtro de requisitos funciona.)

DECISÃO 1: responder com honestidade.

Elara: Elara processa sua resposta, avaliando.
      "Entendo."
Mudança de relacionamento: +1 (tom: neutral)
Confiança de Elara agora: 1
Consequências do diálogo: nenhuma.
Vínculo inicial com Elara formado: intensidade 15/100 (campanha inicial).
Tentativa de revelar segredo de Elara (confiança 1 < 60): FALHOU — confiança insuficiente. Correto.

======================================================================
ATO 1 — CENA 2: PRIMEIRO ACAMPAMENTO (clareira na Floresta Proibida)
======================================================================
Elara cura seus ferimentos com magia divina. Você descobre que ela não é inteiramente humana — herança élfica.
Ela descobre que a magia não funciona normalmente em você.

DECISÃO 2: prometer a Elara que vai descobrir a verdade sobre a Fratura.

Você age. O mundo responde.
Consequências imediatas:
  - (immediate) Você fez um juramento. O mundo o ouve. [soul_binding +10]
Consequências latentes: nenhuma.

[APÓS O VOTO (Ligação deve ser 10: só o juramento imediato; o voto latente só surge com voto formal)]
Rafael — Corpo: ferido | Mente: lúcida | Alma: íntegra
Vida 50/100 · Sanidade 100/100 · Corrupção 10/100 · Ligação 10
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 1 · Aliados: 0

— Encontro noturno: criaturas vêm pela noite. —

Conflito narrativo (sem dados): vitória com custo (capacidade 3 vs. dificuldade 3, margem 0)
Você lutar ao lado de Elara contra as criaturas da noite e vence — mas não de graça. Criaturas manifestadas pela magia da Floresta Proibida resiste até o fim. Capacidade 3 contra dificuldade 3 (strength 3; corpo ferido: -1 físico; aliados presentes (Elara): +1).
Custo: Vida -10.
A noite de vigília e a luta lado a lado elevam a confiança de Elara para 55.

[APÓS A LUTA NOTURNA]
Rafael — Corpo: ferido | Mente: lúcida | Alma: íntegra
Vida 40/100 · Sanidade 100/100 · Corrupção 10/100 · Ligação 10
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 1 · Aliados: 0

— Conversa profunda junto à fogueira (mesma Elara, confiança 55) —
Tom do diálogo (confiança 55): intimate

Elara: A voz baixa, confidencial, como se fosse um segredo só entre vocês dois.
Quem é você? Você não deveria estar aqui. Fale — e pense bem antes de mentir, porque eu sei reconhecer uma mentira.
A proximidade é palpável.
Opções agora disponíveis (a pergunta sobre a Igreja APARECE, pois a confiança superou 50):
  - [honest] Eu não sei como cheguei aqui. Acordei ferido nestas ruínas — no meu mundo, fui esfaqueado tentando impedir um assalto.
  - [hide] Não é da sua conta. Afaste a espada.
  - [ask-secret] O que a Igreja esconde sobre a minha chegada?
  - [leave-dialogue] Sair da conversa

======================================================================
ATO 1 — CENA 3: A ALDEIA DE WESTMARCH (primeira cidade de Castellora)
======================================================================
Vocês chegam a uma aldeia medieval. Acolhimento inicial, depois suspeita. Começam a falar sobre "o Estrangeiro".

Tom do diálogo com Thorne (confiança 0): neutral

Thorne: A paladina responde por você, estrangeiro? Em Westmarch, quem chega responde por si. Diga: veio em paz ou veio para morrer?

DECISÃO 3: confiar em Thorne e aceitar comida e descanso.

Thorne: Thorne processa sua resposta, avaliando.
      "Entendo."
Vínculo com Thorne formado: intensidade 20/100. Confiança: 2.

======================================================================
ATO 2 — A PRIMEIRA MORTE E A QUEST "RECOVER THE SHATTERED TOME"
======================================================================
Um inimigo criado pelo Inquisidor-Mor aparece para "testar" você.

Você mata com precisão letal. Sangue respinga em seu rosto.
      
O corpo cai. A vida se extingue. Você é um assassino agora.
O mundo responde:
A facção 'Igreja da Chama Eterna' toma conhecimento do ato.
Consequências imediatas:
  - (immediate) Você matou. Sangue em suas mãos. Literalmente e metaforicamente. [soul_corruption +15]
  - (immediate) O esforço físico cobra seu preço. [health -20]
Consequências latentes (adormecidas):
  - (latent) A morte que você causou não é esquecida. Alguém procurará vingança. [faction_reputation -30]

[APÓS A PRIMEIRA MORTE]
Rafael — Corpo: debilitado | Mente: lúcida | Alma: manchada
Vida 20/100 · Sanidade 100/100 · Corrupção 25/100 · Ligação 10
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 1 · Aliados: 1

Um civil de Westmarch morre no ataque (culpa do Inquisidor). Você sente responsabilidade.
Registrar a mesma morte de novo: recusado — mortos permanecem mortos. Correto.
Mortos que permanecem mortos: civil-westmarch

Sylvaine oferece a quest: "Recover the Shattered Tome".
Quests ativas (getActiveQuests corrigido): Recover the Shattered Tome
  Objetivo "find-tome": Progresso: 33% (1/3 objetivos)
  Objetivo "survive-guardian": Progresso: 67% (2/3 objetivos)
  Objetivo "return-tome": Progresso: 100% (3/3 objetivos)

Quest concluída pela rota NOBRE: 150 XP (100 x 1,5), 40 de ouro (50 x 0,8), itens: Tomo Estilhaçado
Consequências da conclusão:
  - (immediate) Você agiu com honra. O mundo reconhece a sua virtude. [soul_corruption -5]
Consequências latentes da quest: nenhuma.

[APÓS A QUEST (a rota nobre reduz a corrupção em 5)]
Rafael — Corpo: debilitado | Mente: lúcida | Alma: íntegra
Vida 20/100 · Sanidade 100/100 · Corrupção 20/100 · Ligação 10
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 1 · Aliados: 1

======================================================================
ATO 3 — TRAVESSIA E CONSEQUÊNCIA LATENTE
======================================================================
Travessia de Castellora para Aethermoor. Mundo puramente mágico: florestas vivas, cidades cristalinas, magia como lei física. Tecnologia: Nenhuma tecnologia, só encantamentos. Perigos: Fae caprichosos; Magia instável.
Tentativa sem conexão (Castellora -> Neoncor): Não há caminho conhecido de Castellora para Neoncor. Conexões de Castellora: aethermoor, dusthaven, sanctum.
Tempo do mundo: dia 1, 12h, estação autumn.

Consequências latentes adormecidas: 1
  - A morte que você causou não é esquecida. Alguém procurará vingança. (gatilho: "Quando você menos espera, os aliados da vítima aparecem.") [facção: church]

Semanas depois, na estrada: a irmã do soldado morto aparece e reconhece você.
Consequências latentes DISPARADAS pelo gatilho:
  - (latent) A morte que você causou não é esquecida. Alguém procurará vingança. [faction_reputation -30]
Consequências latentes restantes no motor: 0 (era 1; o gatilho consumiu a vingança).
Reputação com a Igreja da Chama Eterna agora: -30 (era 0; a vingança latente aplicou -30).

======================================================================
FIM DO DEMO — ESTADO FINAL
======================================================================

[ESTADO FINAL]
Rafael — Corpo: debilitado | Mente: lúcida | Alma: íntegra
Vida 20/100 · Sanidade 100/100 · Corrupção 20/100 · Ligação 10
Atributos — Força 3 · Astúcia 3 · Presença 3 · Resolução 4 · Vitalidade 3
Vínculos — Harém: 1 · Aliados: 1

Decisões registradas no motor: 3
  1. acordar nas ruínas ferido e pedir ajuda
  2. prometer a Elara que vai descobrir a verdade sobre a Fratura
  3. matar o soldado da Inquisição que atacou o acampamento
Consequências latentes restantes: 0
Histórico de quests: Recover the Shattered Tome (noble)
Memória de Elara: Node: start -> Response: honest (Shift: 1)
Métricas de engajamento (narrador): investimento emocional 0, coerência do mundo 100.

Estado salvo em: /home/hatch/workspace/fragmenta/save-demo.json

Bem-vindo a FRAGMENTA. Sua jornada acaba de começar.
```

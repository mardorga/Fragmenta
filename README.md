# FRAGMENTA — Motor local (cópia de trabalho)

RPG narrativo de dark fantasy do Abner. **Cópia local de trabalho** a partir do
repositório público `mardorga/Fragmenta`, commit `c9bcc1e454e1de8c18bb18c37821ce5163ff61de`.
**Nada aqui é enviado ao GitHub** — não há push, fork ou commit remoto.

## Regra de resolução

**Híbrido — escolha do Abner em 07/12/2026.** Narrativa, sem dados, como padrão
(docs/MECHANICS.md): o motor resolve conflitos por lógica interna — atributos +
estados + reputação + vínculos. O d20 existe como **Modo Épico opcional**
(`resolveConflictD20` em `code/combat-system.ts`): a CLI o oferece
explicitamente em cenas de risco extremo, e ele só rola se o jogador escolher.

## Como jogar (CLI)

```bash
cd ~/workspace/fragmenta
npm install          # instala typescript + @types/node (dev)
npm run play         # compila e abre a CLI: node dist/src/cli.js
```

No menu inicial: **1. Novo jogo** (criação guiada do protagonista, 11 partes do
template), **2. Continuar** (carrega um save de `saves/`) ou **3. Sair**.
Durante o jogo, digite o número de uma opção, escreva sua própria ação com
suas palavras, ou use os comandos: `ajuda`, `estado`, `quests`, `vinculos`,
`salvar`, `sair`. O jogo salva sozinho a cada cena importante e em `saves/`.

Testes com entrada simulada: `bash scripts/test-cli.sh` (usa `node` direto —
ver o comentário no script sobre por que não `npm run play` com pipe).
Registro do teste: `TESTE-CLI.md`.

## Estrutura

```
types.ts                    # Tipos corrigidos (Quest, QuestObjective, DialogueResponse, DialogueOption único)
code/
  game-engine.ts            # FragmentaEngine + DialogueManager (corrigidos)
  dialogue-system.ts        # DialogueEngine — o tom AGORA altera o texto (corrigido)
  quest-system.ts           # QuestEngine — getActiveQuests e progresso corrigidos
  character.ts              # NOVO: criação/validação do protagonista + estados Corpo/Mente/Alma
  combat-system.ts          # NOVO: conflito narrativo sem dados (+ modo d20 opcional)
  world-state.ts            # NOVO: facções, eventos, mortos, latentes, viagem entre fragmentos
src/
  demo.ts                   # Demo roteirizado da campanha inicial
  world.ts                  # NOVO: mundo, Elara, Thorne e quest do Tomo (compartilhado com a CLI)
  cli.ts                    # NOVO: CLI jogável — criação, Ato 1, início do Ato 2, save/load
  cli/
    io.ts                   # NOVO: entrada readline com fila de linhas (ver comentário no arquivo)
    save.ts                 # NOVO: save/load em JSON (saves/)
saves/                      # Saves da CLI (um JSON por protagonista)
scripts/
  test-cli.sh               # NOVO: teste da CLI com entrada simulada
  test-cli-input1.txt       # NOVO: novo jogo completo
  test-cli-input2.txt       # NOVO: continuar (load) + comandos
  test-cli-input3.txt       # NOVO: novo jogo com Modo Épico (d20)
original/                   # Originais baixados do GitHub, INTACTOS (não editar)
save-demo.json              # Estado salvo pela última execução do demo
TESTE-SESSAO.md             # Registro da sessão de teste do motor
TESTE-CLI.md                # NOVO: registro da sessão de teste da CLI
```

## Como compilar e rodar

```bash
cd ~/workspace/fragmenta
npm install          # instala typescript + @types/node (dev)
npx tsc --noEmit     # verificação de tipos (strict) — deve passar limpo
npm run build        # compila para dist/
npm run demo         # compila e roda o demo (campanha inicial, roteirizado)
npm start            # roda o demo já compilado: node dist/src/demo.js
```

## O que foi corrigido (resumo)

- `types.ts`: faltavam `Quest`, `QuestObjective`, `DialogueResponse`; `DialogueOption`
  existia em dois formatos; `vowtaken` → `vowTaken`; 5 atributos do template
  confirmados (o README prometia 6 clássicos diferentes — decisão documentada
  no cabeçalho do arquivo).
- `game-engine.ts`: `applyConsequences` agora aplica `soul_corruption`,
  `soul_binding`, `faction_reputation`, `world_state` e `emotional_resonance`;
  facção relevante por contexto (não mais `factions[0]`); `decisionHistory`
  usado de fato e sincronizado com o histórico do protagonista.
- `dialogue-system.ts`: tom (hostile…devoted) envolve o texto do NPC;
  texto "Você sentir você poderia..." corrigido; opções dinâmicas com
  `nextNodeId` e consequências reais.
- `quest-system.ts`: `getActiveQuests()` retornava sempre vazio; progresso
  era fixo em 5 objetivos; "O mundo recognizes your virtue." corrigido.

## O que ainda falta

Ver a lista honesta em `TESTE-CLI.md` (a CLI cobre o Ato 1 e o início do Ato 2;
faltam: perseguição da Inquisição e Sanctum/The Wanderer como cenas jogáveis,
os outros 11 NPCs, `bond-system.ts`, testes automatizados, templates JSON,
e abrir o `evorpg---world-memory.zip`).

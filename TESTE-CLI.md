# TESTE-CLI.md — Fragmenta: sessão de teste da CLI jogável

**Data:** 2026-12-07
**Regra em vigor:** híbrido — narrativa sem dados como padrão; d20 só no Modo Épico, quando o jogador escolhe (decisão do Abner, 07/12/2026).
**Comandos executados:**
```bash
cd ~/workspace/fragmenta
npx tsc --noEmit          # passou limpo, zero erros (strict)
npm run build             # tsc -> dist/
bash scripts/test-cli.sh  # 3 roteiros com entrada simulada (ver abaixo)
npm run demo              # demo roteirizado continua funcionando (saída 0)
```

## Os 3 roteiros de teste

| Roteiro | Entrada | O que cobre |
|---|---|---|
| `scripts/test-cli-input1.txt` | Novo jogo completo (38 linhas) | Criação, Ato 1 inteiro, início do Ato 2, save, sair |
| `scripts/test-cli-input2.txt` | Continuar (9 linhas) | Load do save, comandos `estado`/`quests`/`vinculos`, ação livre, salvar e sair |
| `scripts/test-cli-input3.txt` | Novo jogo com Modo Épico (39 linhas) | Mesmo que o 1, mas com 1d20 no encontro noturno |

**Atenção ao rodar os testes:** os roteiros usam `node dist/src/cli.js`
diretamente, e não `npm run play`. Com entrada vinda de um pipe, o `npm run`
consome/fecha o stdin antes do jogo ler — a CLI morria na segunda pergunta.
Para jogar de verdade no terminal, `npm run play` funciona normalmente.
O script `test-cli.sh` documenta isso no cabeçalho.

## O que funcionou (verificado nas saídas)

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | **OK, zero erros** (strict mode) |
| Menu inicial | Novo jogo / Continuar / Sair; "Continuar" sem saves avisa com gentileza |
| Criação do protagonista | 20 perguntas guiadas (nome, aparência, idade, profissão, alegria, medo, transição, último pensamento, 5 atributos com **15 pontos e teto 5**, 3 traços, 2 valores, 2 perguntas morais, objetivos, poder buscado, confirmação da ficha) |
| Atributos 3/3/3/4/2 | Soma 15, dentro do limite; moralidade "pragmático" → corrupção inicial 10 |
| Despertar | Vida 50 → Corpo **ferido**; ação livre e opções numeradas funcionam |
| Diálogo com Elara, confiança 0 | Tom **neutro**; resposta honesta → relacionamento **+1**; aceitar proteção → **+1**; vínculo Elara **15/100** |
| Acampamento (3 decisões) | Revelar memória → confiança **+10**; confiar → **+10**; aceitar a cura → Vida **+20**, confiança **+5**; vínculo sobe para **35/100** |
| Segredo de Elara | Tentativa com confiança 37 < 60 **falha corretamente** ("ela ainda não confia o bastante") |
| Encontro noturno (narrativo) | Capacidade 4 vs. dificuldade 3 → **vitória com custo**, Vida -10 |
| Westmarch + Thorne | Ficar na aldeia; diálogo com Thorne → relacionamento **+2**; vínculo aliado **20/100** |
| Primeira morte | Matar o soldado → Corrupção **+15** (→ manchada), Vida **-20**, latente de vingança com a **Igreja da Chama Eterna**; civil morto registrado; 2ª tentativa de registrar recusada — mortos permanecem mortos |
| Quest "Recover the Shattered Tome" | Objetivos com conflitos narrativos; progresso **33% → 67% → 100%**; rota nobre → **150 XP, 40 de ouro**, item Tomo Estilhaçado |
| Consequência latente | Na estrada, a irmã do soldado aparece → vingança dispara **uma única vez**; reputação com a Igreja **0 → -30**; latentes restantes **0** |
| Save | `saves/rafael.json` criado a cada cena e ao sair; conteúdo verificado: protagonista, mundo, XP 150, ouro 40, mortos `['civil-westmarch']`, reputação -30, 4 decisões |
| Load (roteiro 2) | "Bem-vindo de volta, Rafael. Você parou em: Ato 2 — Depois do Tomo." Estado restaurado: Vida 30, Corrupção 20, XP 150, Ouro 40, vínculos 1+1, quest concluída na rota nobre; comandos `estado`, `quests`, `vinculos` funcionam; ação livre ("O que há além de Sanctum?") resolvida pelo motor; novo save ao sair |
| Modo Épico (roteiro 3) | Oferecido como opção explícita; rolagem mostrada: **"18 + capacidade 4 = 22 vs. DC 14 ... Resultado: vitória plena"**; jogo continua normalmente até o fim |
| Estado final (roteiro 1) | Corpo **ferido** · Mente lúcida · Alma íntegra · Vida 30/100 · Sanidade 100/100 · Corrupção 20/100 · Ligação 0 · Harém 1 (Elara, 35/100) · Aliados 1 (Thorne, 20/100) |
| Demo antigo | `npm run demo` continua com saída 0 — nada do motor foi quebrado |

## Um bug encontrado PELO teste e corrigido

**A CLI morria na segunda pergunta com entrada de pipe.** Causa: `rl.question()`
combinado com `once('close')` — com stdin vindo de um pipe, o readline emite
'close' assim que o pipe termina, mesmo com linhas ainda no buffer interno, e
a pergunta seguinte recebia EOF. Correção: `src/cli/io.ts` reescrito com fila
própria de linhas (evento `'line'` + espera), de modo que o fechamento da
entrada só devolve `null` quando não há mais linhas na fila. Em terminal
interativo o comportamento é idêntico ao de antes.

## O que ainda falta (honesto)

- **Ato 3 como cenas jogáveis:** a perseguição da Inquisição e Sanctum/The
  Wanderer hoje são só um epílogo narrado em `scenePosTomo`, não cenas com
  escolhas. Depois do Tomo, só há exploração livre com ações digitadas.
- **Cobertura parcial de NPCs:** só Elara e Thorne têm árvores de diálogo.
  Sylvaine aparece só como quem oferece a quest; os outros 11 NPCs
  (Puck, Ghost, Syx, V.I.O.L.E.T, Thalassa, Looper, Cipher, Wanderer,
  Aurelius, Cassius e a própria Sylvaine como interlocutora) são só nomes.
- **Sem `bond-system.ts`:** fases de vínculo, votos e rituais do `BONDS.md`
  ainda não são um sistema — a CLI usa `addBondMember`/`updateBond` e
  ajusta intensidade e lealdade diretamente.
- **Sem testes automatizados:** a verificação é `tsc` + os 3 roteiros de
  entrada simulada; não há suite (vitest/jest).
- **Modo Épico com texto inconsistente:** em `resolveConflictD20`, a
  narrativa vem do resultado narrativo base — numa vitória plena pelo dado,
  a frase pode dizer "vence — mas não de graça" mesmo sem custo aplicado
  (a CLI já filtra a consequência de custo nesse caso, então o efeito
  mecânico está certo; só o texto destoa). Correção futura em
  `code/combat-system.ts`, não na CLI.
- **O `evorpg---world-memory.zip` (224 KB) não foi aberto nem importado.**
- **Sem integração com GROK/ChatGPT:** a CLI é Node local; o prompt épico
  continua sendo um documento separado.

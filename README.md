# 🌌 Fragmenta - Sistema de RPG Narrativo para GROK/ChatGPT

Um sistema completo e imersivo de RPG projetado para criar experiências épicas e memoráveis em **GROK** e **ChatGPT**, com foco absoluto em **conexão emocional** e **narrativa significativa**.

## 🎯 O Que é Fragmenta?

**Fragmenta** é um framework de RPG narrativo que transforma conversas em aventuras épicas. Cada decisão importa, cada personagem tem profundidade, e a história evolui de acordo com seus desejos.

```
Fragmenta = Fragmentos de histórias épicas conectadas em um sistema vivo
```

## ✨ Características Principais

### 🎭 Imersão Narrativa Profunda
- **Descrições Atmosféricas**: Ambientações que você pode quase tocar
- **Diálogos Dinâmicos**: NPCs que lembram, aprendem e evoluem com você
- **Personagens Vivos**: Motivações complexas, segredos, desejos pessoais
- **Consequências Significativas**: Suas ações moldam permanentemente o mundo

### 🔗 Máxima Conexão Emocional
- **Sistema de Relacionamentos**: Desenvolva conexões profundas com NPCs
- **Ramificações Narrativas**: Histórias que se adaptam ao seu playstyle
- **Métricas de Imersão**: Acompanhe sua conexão com o jogo em tempo real
- **Impacto Emocional**: Cada escolha afeta relacionamentos, reputação e destino

### 🎮 Sistema de Jogo Elegante
- **6 Classes Únicas**: Warrior, Mage, Rogue, Paladin, Ranger, Cleric
- **Atributos Dinâmicos**: Força, Destreza, Constituição, Inteligência, Sabedoria, Carisma
- **Testes de Habilidade**: Mecânicas simples mas significativas
- **Combate Tático**: Turnos, habilidades especiais, inimigos com IA

### 🌍 Mundo Vivo e Descobrível
- **Localizações Várias**: Cada lugar tem história e segredos
- **Sistema de Tempo**: Ciclos dia/noite, estações, progressão temporal
- **Facções com Reputação**: Sua ação afeta quem você é visto
- **Quests Encadeadas**: Histórias que se conectam de formas inesperadas

### 🎨 Prompts Otimizados
- Sistema prompt testado para GROK e ChatGPT
- Instruções claras para máxima imersão
- Modo casual, épico ou hardcore disponível

## 📁 Estrutura do Projeto

```
Fragmenta/
├── README.md                       # Este arquivo
├── types.ts                        # Tipos TypeScript completos
├── prompts/
│   ├── system-prompt-epic.md      # Modo épico (recomendado)
│   ├── system-prompt-casual.md    # Modo casual/relaxado
│   ├── system-prompt-hardcore.md  # Modo desafiador
│   ├── character-creation.md      # Guia criação de personagem
│   ├── engagement-rules.md        # Regras de imersão
│   └── npc-generator.md           # Como criar NPCs memoráveis
├── code/
│   ├── game-engine.ts             # Motor principal do jogo
│   ├── character.ts               # Sistema de personagem
│   ├── dialogue-system.ts         # Sistema de diálogo
│   ├── quest-system.ts            # Sistema de quests
│   ├── combat-system.ts           # Sistema de combate
│   └── world-state.ts             # Gerenciador do mundo
├── templates/
│   ├── character-sheet.json       # Template de ficha de personagem
│   ├── world-state.json           # Template do estado do mundo
│   ├── npc-template.json          # Template de NPC
│   ├── quest-template.json        # Template de quest
│   └── combat-template.json       # Template de combate
├── docs/
│   ├── SETUP.md                   # Como começar
│   ├── GAMEPLAY.md                # Regras e mecânicas
│   ├── PROMPTS.md                 # Guia de prompts
│   ├── API.md                     # Referência técnica
│   └── TIPS.md                    # Dicas para melhor imersão
└── examples/
    ├── campaign-the-lost-kingdom/ # Campanha de exemplo
    │   ├── overview.md
    │   ├── scenes.md
    │   ├── npcs.md
    │   └── quests.md
    ├── characters/                # Personagens pré-criados
    │   ├── rogue-assassin.json
    │   ├── mage-scholar.json
    │   └── warrior-noble.json
    └── npc-library/               # Biblioteca de NPCs
        ├── allies.md
        ├── enemies.md
        └── merchants.md
```

## 🚀 Início Rápido

### 1️⃣ Acesse GROK ou ChatGPT

- **GROK**: https://grok.com
- **ChatGPT**: https://chat.openai.com

### 2️⃣ Cole um dos System Prompts

Abra `prompts/system-prompt-epic.md` e copie o conteúdo completo.

Cole na sua conversa com GROK/ChatGPT.

### 3️⃣ Crie Seu Personagem

Responda com uma das opções:

```
"Quero criar um personagem para uma aventura épica de fantasia."

Ou simplesmente:

"Começar"
```

### 4️⃣ Comece Sua Aventura

A partir daí, tudo é narrativa. Descreva suas ações, tome decisões, explore, evolua.

## 🎮 Exemplo de Sessão

```
VOCÊ:
"Sou Elara, uma maga que acaba de chegar à cidade portuária de Nassau. 
Nunca estive aqui antes. O que vejo?"

MESTRE DE JOGO (GROK/ChatGPT):
"A noite cai sobre Nassau em tons de púrpura e ouro. As ruas 
pavimentadas de pedra cinzenta brilham com o orvalho da noite...

O cheiro salgado do mar se mistura com aromas de especiarias, fumaça 
de tabaco e... algo estranho. Quase metálico. Elara sente seu mana 
comçar a formigar - há magia em uso por aqui, algo obscuro.

À frente, três caminhos se abrem:
- Uma taberna barulhenta (O Dragão Adormecido)
- Ruelas sombrias que descem para o porto
- Uma torre com luz mágica azul no topo

O que você faz?"

VOCÊ:
"Vou para a taberna. Quero entender o que está acontecendo nesta cidade."

...e a história continua
```

## 🎯 Métricas de Imersão

Fragmenta rastreia sua conexão com o jogo:

| Métrica | O Que Significa |
|---------|----------|
| **Connection Score** | Quanto você se importa com a história (0-100) |
| **Immersion Level** | Profundidade do seu envolvimento (0-100) |
| **Emotional Resonance** | Ressonância com personagens e eventos (0-100) |
| **Story Progression** | Avanço narrativo pessoal (0-100) |
| **Character Development** | Crescimento do seu personagem (0-100) |

## 💡 Dicas para Máxima Imersão

1. **Leia Tudo Completamente** - Não pule descrições
2. **Tome Decisões Autênticas** - Escolha com base na sua personalidade
3. **Explore Consequências** - Veja como suas ações moldam o mundo
4. **Desenvolva Relacionamentos** - Invista tempo em NPCs
5. **Mantenha Um Diário** - Registre sua jornada pessoal
6. **Use Criatividade** - Tente ações não listadas
7. **Rale com o Mundo** - Deixe-se surpreender

## 📖 Documentação Completa

- **[SETUP.md](docs/SETUP.md)** - Guia passo a passo
- **[GAMEPLAY.md](docs/GAMEPLAY.md)** - Regras e sistemas
- **[PROMPTS.md](docs/PROMPTS.md)** - Como usar prompts
- **[API.md](docs/API.md)** - Referência técnica
- **[TIPS.md](docs/TIPS.md)** - Segredos e dicas

## 🎨 Exemplos Práticos

- **[The Lost Kingdom](examples/campaign-the-lost-kingdom/)** - Campanha completa
- **[Pre-built Characters](examples/characters/)** - Personagens prontos
- **[NPC Library](examples/npc-library/)** - NPCs para usar

## 🔮 Os 5 Pilares de Fragmenta

### 1️⃣ **Narrativa Viva**
Histórias que respiram, evoluem e surpreendem.

### 2️⃣ **Conexão Emocional**
Você se importa com personagens porque eles são reais.

### 3️⃣ **Liberdade Total**
Faça o que quiser. As consequências são genuínas.

### 4️⃣ **Mecânicas Elegantes**
Simples o suficiente para não atrapalhar, profundas o suficiente para importar.

### 5️⃣ **Mundo Consistente**
O mundo lembra suas ações. Nada é esquecido.

## 🤝 Como Contribuir

Fragmenta é um projeto vivo! Contribuições bem-vindas:

- **Novas Campanhas**: Suas histórias originais
- **NPCs Memoráveis**: Personagens únicos
- **Prompts Melhorados**: Refinamentos do sistema
- **Ideias Mecânicas**: Novos sistemas de jogo
- **Relatórios**: Bug reports e feedback
- **Traduções**: Outros idiomas

## 📝 Licença

MIT License - Use, modifique e compartilhe livremente!

## 🌟 Comunidade

Compartilhe suas aventuras:

- Crie **issues** com histórias memoráveis
- Adicione suas **campanhas personalizadas**
- Colabore com outros **Game Masters**
- Inspire a comunidade com **descobertas épicas**

## 🎬 O Que Torna Fragmenta Especial?

Fragmenta não é apenas um jogo. É um **companheiro narrativo** que:

✅ Lembra cada decisão que você toma  
✅ Adapta a história aos seus valores  
✅ Cria NPCs com personalidades genuínas  
✅ Oferece consequências significativas  
✅ Gera emoção autêntica  
✅ Reconhece sua criatividade  
✅ Respeita seu tempo e imersão  

---

## 🚀 Pronto Para Começar?

1. **Leia** `docs/SETUP.md`
2. **Escolha** um prompt em `prompts/`
3. **Crie** seu personagem
4. **Viva** sua aventura
5. **Compartilhe** sua história

### Comece Agora

Copie o System Prompt Épico de `prompts/system-prompt-epic.md` e digite em GROK/ChatGPT:

```
"Vou usar um sistema de RPG chamado Fragmenta. 
Aqui está o System Prompt:"

[Cole o conteúdo de system-prompt-epic.md]

"Começar"
```

---

**Bem-vindo a Fragmenta. Sua história aguarda.** 🌌✨

*Fragmenta - Onde fragmentos de histórias se tornam lendas.*
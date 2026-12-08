#!/usr/bin/env bash
# Teste da CLI do Fragmenta com entrada simulada (não interativo).
#
# IMPORTANTE: os testes rodam `node dist/src/cli.js` diretamente, e
# não `npm run play`. Com entrada vinda de um pipe, o `npm run`
# consome/fecha o stdin antes do jogo ler — e a CLI morria na segunda
# pergunta. Para jogar de verdade no terminal, `npm run play`
# funciona normalmente.
#
# Roteiros:
#   input1 — novo jogo completo (criação, Ato 1, Ato 2, save, sair)
#   input2 — continuar a partir do save (load, comandos, ação livre)
#   input3 — novo jogo com Modo Épico (d20) no encontro noturno
set -u
cd "$(dirname "$0")/.."

npm run build >/dev/null 2>&1 || { echo "FALHA no build"; exit 1; }

run() {
  local input="$1" label="$2"
  echo "=== $label ==="
  timeout 90 node dist/src/cli.js < "$input" 2>&1
  echo "EXIT:$?"
}

rm -rf saves
run scripts/test-cli-input1.txt "NOVO JOGO (input1)"
run scripts/test-cli-input2.txt "CONTINUAR / LOAD (input2)"
rm -rf saves
run scripts/test-cli-input3.txt "NOVO JOGO COM MODO ÉPICO (input3)"

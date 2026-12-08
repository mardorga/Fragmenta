// src/cli/io.ts — Entrada e saída da CLI do Fragmenta (Node readline).
//
// Por que NÃO usar `rl.question()`:
// com entrada vinda de um pipe (ex.: testes com `printf ... | node ...`),
// o readline emite 'close' assim que o pipe termina — mesmo que ainda
// haja linhas no buffer interno esperando para serem entregues. Um
// `once('close')` dentro de cada pergunta tratava isso como EOF e a
// CLI morria na segunda pergunta. A solução é uma fila própria:
// o evento 'line' enfileira as linhas (ou entrega direto a quem está
// esperando), e o fechamento da entrada só devolve `null` quando não
// há mais linhas na fila. Em terminal interativo o comportamento é
// o mesmo de antes.

import * as readline from 'readline';

export class IO {
  private rl: readline.Interface;
  private lineQueue: string[] = [];
  private waiters: ((line: string | null) => void)[] = [];
  private closed = false;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    this.rl.on('line', (line: string) => {
      const waiter = this.waiters.shift();
      if (waiter) {
        waiter(line);
      } else {
        this.lineQueue.push(line);
      }
    });
    this.rl.on('close', () => {
      this.closed = true;
      // Só devolve null a quem está esperando — e só há espera com
      // a fila vazia, porque linha que chega com espera vai direto.
      while (this.waiters.length > 0) {
        const waiter = this.waiters.shift();
        if (waiter) waiter(null);
      }
    });
  }

  /** Pergunta e devolve a resposta; `null` se a entrada acabou de verdade (EOF). */
  public ask(question: string): Promise<string | null> {
    process.stdout.write(question);
    if (this.lineQueue.length > 0) {
      return Promise.resolve(this.lineQueue.shift() as string);
    }
    if (this.closed) {
      return Promise.resolve(null);
    }
    return new Promise<string | null>((resolve) => {
      this.waiters.push(resolve);
    });
  }

  public print(line = ''): void {
    console.log(line);
  }

  public close(): void {
    this.rl.close();
  }
}

# Testes de navegador

Os testes usam o servidor Vite de desenvolvimento, Chrome e Playwright. Neste ambiente o Playwright está no cache local `.npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright`; em outro ambiente, defina `WOOD_PLAYWRIGHT_PATH` para o módulo instalado. Defina `WOOD_CHROME_PATH` se o Chrome não estiver no caminho padrão do Windows. Crie `.verification` para as capturas dos percursos.

Inicie `npm.cmd run dev -- --port 5182 --configLoader runner` em um terminal e aguarde a URL informada pelo Vite. Em outro terminal, use essa URL real:

```powershell
$env:WOOD_TEST_URL = 'http://127.0.0.1:5182/' # substituir pela URL exibida
node tests/movement.cjs
node tests/systems.cjs
node tests/checkpoints.cjs
node tests/combat9.cjs
node tests/optional-log.cjs
node tests/arcade.cjs
node tests/arcade-encounters.cjs
node tests/arcade-polish.cjs
node tests/arcade-layout.cjs
node tests/arcade-cover.cjs
node tests/arcade-collisions.cjs
node tests/arcade-boss.cjs
node tests/arcade-route.cjs
node tests/campaign-state.cjs
node tests/campaign-features.cjs
node tests/campaign-route.cjs
node tests/forest-route.cjs
$env:WOOD_SKIP = '1,2,3' # ou 1, 2, 3, 1,2
node tests/forest-forgotten.cjs
```

`forest-route`, `forest-forgotten` e `arcade-route` usam teclado, sem reposicionar o personagem ou modificar vida, inimigos ou obstáculos. `arcade-cover` prepara apenas a posição inicial e o índice do encontro, mantendo IA, dano, colisões e entradas reais; os demais testes de geometria e colisão usam preparação controlada. `checkpoints` e `systems` usam reposicionamento para isolar quedas e sistemas. As melhorias temporárias conservam sua duração. Execute testes de navegador sequencialmente para evitar perda de foco e medições inválidas. `arcade-route` informa o tempo da cena por categoria e o tempo de relógio do controlador; as categorias de movimento e repouso da cena são contadas apenas fora dos encontros. A estimativa total de movimento e repouso, inclusive durante encontros, é amostrada aproximadamente a cada 100 ms. O tempo do minichefe é subconjunto do tempo de combate e inclui a destruição; o teste encerra na primeira morte, portanto uma vitória registra zero mortes.

`campaign-route` usa entrada de teclado e física sem alterar vida, posições, inimigos ou vitória; `campaign-features` prepara o estado para isolar demonstração, Game Over, checkpoint e conclusão. `campaign-state` verifica a lógica de progressão com fases simuladas. O tempo medido pelo controlador não é tempo de jogador humano.

Etapa 16: inicie o servidor conforme acima e execute `node tests/stage16-audio.cjs`. O teste usa Web Audio real em Chrome automatizado, transicoes de cena preparadas e entradas de teclado; nao substitui escuta humana.

Etapa 16.1: `node tests/stage16-1-wav.cjs` verifica formato, picos e fronteiras dos WAVs; `node tests/stage16-1-lifecycle.cjs` usa o servidor Vite para verificar cache, efeitos e ciclos de cena. O teste de Gamepad aguarda o jogo consumir cada estado do controle simulado.

# Etapa 17.2 — inventário de animações

## Complemento — arte das armadilhas

Os arquivos `hazard-saw-art-v1.png`, `hazard-press-art-v1.png`, `hazard-emitter-art-v1.png` e `hazard-belt-art-v1.png`, em `public/assets/sprites/objects`, foram produzidos com a ferramenta integrada de geração de imagens. A captura da Serraria do próprio projeto serviu de referência visual para serra, prensa e emissor; a esteira foi gerada a partir de descrição textual. A imagem do emissor recebeu uma edição posterior para remover o fundo. Não foram usados recursos comerciais adicionais. Licença de distribuição não definida neste documento.

As imagens são camadas de apresentação: a serra acompanha o sprite físico, a cabeça da prensa acompanha a extensão existente e os emissores e a esteira não substituem as regras de funcionamento. As imagens não acrescentam corpos físicos. A aprovação visual e a legibilidade em todas as situações de jogo dependem de avaliação humana.

Prompts usados:

- Serra: “Create ONE isolated circular industrial saw blade game sprite, transparent background, side-on perfectly centered, symmetrical round silhouette with sharp metal teeth, aged dark steel, wooden hub and tiny cyan circuitry, 16-bit pixel art consistent with reference game. No frame, no shadow, no text, no background. Blade fills most of canvas with transparent margins.”
- Prensa: “Create ONE isolated hydraulic press striking head for 2D platformer, transparent background, front-on symmetrical, square-ish heavy industrial wood and dark metal reinforced block with rivets, pistons, cogs, warm amber warning lamp and subtle cyan circuitry; detailed 16-bit pixel art matching reference game. Complete object, centered, transparent margins, no background, no text, no extra pieces.”
- Emissor: “Create ONE isolated small biomechanical energy emitter pylon for 2D platformer, transparent background, front view symmetrical, tall upright wood roots wrapped around dark steel with copper gears and a glowing cyan energy eye at the center, detailed 16-bit pixel art matching reference game. Complete object, centered, transparent margins, no background, no text.” A edição pediu remover integralmente fundo, brilho e halos, preservando o objeto.
- Esteira: “Create ONE isolated horizontal conveyor belt section for a 2D side-view platform game, seamless-looking compact industrial timber and metal platform with clearly visible rotating end gears, wooden slats and dark steel tread, copper bolts and restrained cyan circuits, crafted detailed 16-bit pixel art; no characters, no text, no environment, transparent alpha surrounding the entire object. Wide horizontal silhouette with no protrusions above the walking surface.”

## Origem

Os PNGs listados nesta página foram produzidos para WOOD-01 com a ferramenta integrada de geração de imagens, usando como referência os recursos gráficos já existentes no projeto. As correções de transparência também foram feitas pela mesma ferramenta. Não foram incorporadas imagens comerciais adicionais. A licença de distribuição dos recursos do projeto não foi definida aqui. A semelhança artística e a fluidez precisam de avaliação humana.

Cada spritesheet nova tem 2172 × 724 pixels, com quatro células de 543 × 724 pixels e fundo transparente. O carregamento usa `PreloadScene`; as apresentações reutilizam uma imagem por entidade e selecionam quadros conforme o relógio e o estado da IA. Não criam temporizadores por quadro nem alteram atributos, hitboxes ou tempos de ataque.

## WOOD-01

| Arquivo em `public/assets/sprites/player` | Uso |
| --- | --- |
| `wood-plasma-fire-v1.png` | Disparo horizontal, produzido na etapa anterior. |
| `wood-plasma-up-v1.png` | Disparo vertical. |
| `wood-plasma-diagonal-v1.png` | Disparo diagonal; uma segunda edição removeu o fundo indesejado. |

Durante corrida e salto, a parte superior da pose de disparo é combinada com os quadros inferiores existentes. Combo, dano, dash e deslize têm prioridade sobre a apresentação de disparo. Na ausência de um recurso, a apresentação anterior permanece ativa. A mira é selecionada a partir dos mesmos comandos usados pelo projétil. A sobrecarga usa um gráfico reutilizado junto ao personagem durante o carregamento.

A janela de dano do combo utiliza os tempos e quadros ativos configurados para os golpes, contados pelo relógio do jogador, sem depender de a animação visual estar em reprodução. Os quatro quadros dos inimigos são compartilhados entre estados; não há uma animação exclusiva de dano ou destruição para cada arquétipo. As cenas de teste dos chefes, dos inimigos e de estabilidade usam preparação controlada e não substituem uma partida integral nem avaliação artística humana.

Prompt-base das duas novas direções, com a direção substituída por `straight vertically upward` ou `45 degrees upward toward the right`:

> A game-ready four-frame 16-bit pixel-art spritesheet, one row of four equal cells. Reproduce the exact wooden guardian WOOD-01 from the reference: identical wooden layered head, cyan visor, green foliage, shoulder, brown armor, proportions and palette, facing right. Its plasma blaster is aimed [direção] in ALL four poses. Animate the arms and blaster in a subtle four-frame trigger/recoil/recovery sequence, preserving the legs and feet. Baseline, body position and scale must match across cells. Each complete figure fits within the central 70% of its quarter-cell, with transparent gutters, no overlap. Transparent alpha outside the figures, no effects, no smoke, no text, no border, no extra characters.

Edição da diagonal: “Edit this exact four-frame sprite sheet. Remove the entire white background, gray halos and shadows, so that all pixels outside the four wooden characters are fully transparent with alpha zero. Keep all four character poses, pixel details, colors, relative placement, equal cells and spacing exactly as they are. Do not change the gun direction. Do not add outlines, effects, text, background or any new objects.”

## Inimigos

Os arquivos estão em `public/assets/sprites/enemies`. As posições visuais de contato são configuradas em `src/config/enemyMotion.js`; a seleção por repouso, perseguição/voo, preparação, ataque e dano fica em `syncEnemyArt`. A destruição continua usando o evento de dano existente e os emissores limitados. Os mesmos quatro quadros são reutilizados entre estados: isso não equivale a clipes exclusivos para cada ação.

| Arquétipo | Arquivo | Referência e movimento solicitado |
| --- | --- | --- |
| Perseguidor | `forest-chaser-motion-v1.png` | Primeiro robô da folha da floresta; passos alternados e braço da ferramenta. |
| Saltador | `forest-jumper-motion-v1.png` | Segundo robô da floresta; pernas recolhidas e estendidas. |
| Drone da floresta | `forest-drone-motion-v1.png` | Terceiro personagem da floresta; rotores em posições diferentes. |
| Atirador | `forest-shooter-motion-v1.png` | Quarto robô da floresta; passos e braço da arma. |
| Blindado | `forest-armored-motion-v1.png` | Quinto robô da floresta; passo pesado e braços blindados. |
| Lenhador | `mill-lumber-motion-v1.png` | Robô superior esquerdo da folha da serraria; pernas e braço da serra. |
| Drone da serraria | `mill-drone-flight-v1.png` | Drone superior direito da serraria; quatro posições das hélices. |
| Prensa móvel | `mill-press-motion-v1.png` | Robô inferior esquerdo da serraria; pernas e braços hidráulicos. |
| Triturador | `mill-crusher-motion-v1.png` | Veículo inferior direito da serraria; posições das rodas e serras. |
| Sentinela | `core-sentinel-motion-v1.png` | Cavaleiro superior esquerdo do núcleo; pernas, espada e escudo. |
| Vigia | `core-watcher-motion-v1.png` | Drone superior direito do núcleo; rotores. |
| Corrompido | `core-corrupt-motion-v1.png` | Criatura inferior esquerda do núcleo; patas de raiz. |
| Executor | `core-executor-motion-v1.png` | Robô inferior direito do núcleo; pernas e braços hidráulicos. |

Prompt-base usado para os conjuntos, substituindo os campos pelos referentes e movimentos da tabela:

> Create a production-ready transparent 2D pixel-art game spritesheet. Match ONLY [referente] in the reference image; preserve its distinctive wooden biomechanical anatomy, palette, silhouette and equipment. Four equal cells in one horizontal row: [movimento]. The four figures must be the same character, centered with identical baseline and scale. Put the whole figure inside the central 75% of each quarter-cell with wide transparent gutters; never cross cell boundaries. No background, grid, text, smoke, extra objects or other characters from the reference. Four distinct component poses, not merely a tilted still image.

Nos conjuntos da floresta e serraria foi usada a mesma estrutura, pedindo explicitamente aparência de madeira e tecnologia. O drone da serraria foi produzido na execução anterior com quatro posições de hélice. Para o perseguidor e o drone da floresta, o fundo inicial foi rejeitado e removido por edição posterior que pediu preservar as figuras e tornar transparentes os pixels externos.

Template literal para floresta e serraria: “Create a production-ready transparent 2D pixel-art game spritesheet. Match ONLY [subject] in the reference image; preserve its exact distinctive wood-and-technology appearance, palette, equipment and silhouette, facing the same direction. Four equal cells in one horizontal row: [action]. The four pictures must depict the same single character consistently, each centered with identical baseline and scale. Put the ENTIRE figure inside the central 75% of each quarter-cell with wide transparent gutters; no crossing cell boundaries. No background, grid, text, smoke, extra objects, or other reference characters. Four distinct component poses, not merely a tilted still image.”

| Conjunto | `[subject]` literal | `[action]` literal |
| --- | --- | --- |
| forest-chaser | the FIRST character from the left, a small wood-and-metal forest robot with cutting tool | alternate stepping legs and move its tool arm |
| forest-jumper | the SECOND character from the left, a small nimble wood-and-metal forest robot | alternate bent and extended mechanical legs as if bounding |
| forest-drone | the CENTER THIRD character from the left, a small flying wood-and-metal forest drone | rotate its actual rotor blades through four distinct positions while keeping the body fixed |
| forest-shooter | the FOURTH character from the left, a slender wood-and-metal robot with a long ranged weapon | alternate stepping legs and articulate the ranged weapon arm |
| forest-armored | the FIFTH RIGHTMOST character, a heavy armored wood-and-metal forest robot | move its heavy legs and armored arms through a slow deliberate step |
| mill-lumber | the UPPER LEFT lumberjack robot with red hardhat, wood armor and a chainsaw | alternate the mechanical legs and lift the chainsaw arm |
| mill-press | the LOWER LEFT heavy hydraulic robot with orange pistons and large hands | move its legs and articulate its heavy piston arms |
| mill-crusher | the LOWER RIGHT wheeled wood-and-metal saw vehicle | rotate the actual wheels and saws through four distinct positions while chassis stays fixed |
| core-sentinel | the UPPER LEFT armored knight with antlers, sword and shield | alternate legs and articulate its sword arm while maintaining shield |
| core-watcher | the UPPER RIGHT hovering wooden drone with red eye and three rotors | rotate its rotor blades through four distinct positions while keeping the body fixed |
| core-corrupt | the LOWER LEFT corrupted root beast with red eye and four root legs | alternate the forelegs and hind legs in a coherent stalking gait |
| core-executor | the LOWER RIGHT massive wooden and metal robot with orange pistons | move its heavy legs and articulate its hydraulic arms through a deliberate step |

Prompt literal do drone da serraria: “Game-ready 2D pixel art animation sprite sheet. Match ONLY the flying wooden mechanical drone in the upper-right of the reference image: same wood body, cyan eye at left, twin propeller engines and metal arms, side view facing left, same silhouette and color palette. Draw exactly four equally spaced animation frames in one single horizontal row, each centered in precisely one quarter of the full image. The four frames form a seamless rotor-flight cycle: visibly rotate the twin propeller blades to different angles while keeping the body and engine mounts fixed and identical, no movement of the entire character. Genuine transparent alpha background, no halo, no smoke, no additional subjects, no text, no border, no grid, no shadows. No blank frames, no overlap, consistent size and perfectly aligned center. Suitable for Phaser spritesheet.”

Edição literal do perseguidor: “Edit this exact four-frame pixel-art animation sheet. Remove the entire white and gray background, floor shadows and halos, making every pixel outside the four wooden robotic figures completely transparent with true alpha zero. Preserve all four characters, their positions, component poses, colors, outlines, sizes and quarter-cell alignment exactly. No redesign, no added effects, no text, no shadows, no background. Keep transparent empty gutters between the figures.”

Edição literal do drone da floresta: “Edit this exact four-frame drone sprite sheet. Remove the entire white background, gray clouds, halos and shadows. Every pixel outside the four flying wooden drones must be fully transparent with true alpha zero, including the empty gutters. Preserve all four drones and their rotor poses, pixel details, colors, alignment and scale exactly. Do not redesign anything, no background, text, effects or extra objects.”

## Chefes

| Arquivo em `public/assets/sprites/boss` | Uso |
| --- | --- |
| `forest-saw-anim-v1.png` | Posições da serra e pistão durante a preparação do minichefe. |
| `mill-02-anim-v1.png` | Posições dos braços e serras de MILL-02 durante a preparação. |
| `nexus-defense-anim-v1.png` | Garra e raízes na defesa do núcleo. |
| `nexus-manifest-anim-v1.png` | Garra e raízes na manifestação. |
| `nexus-collapse-anim-v1.png` | Variante danificada para a terceira fase. |

As folhas dos chefes usam as imagens anteriores correspondentes como referência. Foram solicitados quatro quadros horizontais, com torso e base fixos, movimento dos componentes indicados, fundo transparente e margens sem cruzamento entre células. Para o colapso foram solicitadas armadura rachada, raízes quebradas e circuitos danificados. A primeira tentativa de MILL-02 foi rejeitada por cruzar os limites das células; a primeira tentativa de colapso foi rejeitada por resíduos no fundo. As folhas integradas passaram na checagem das bordas. As janelas de vulnerabilidade, padrões e duração continuam na lógica dos chefes.

Prompts literais dos recursos integrados:

- Defesa de NEXUS: “Create a transparent 2D game animation sprite sheet in modern 16-bit pixel art. Use the reference NEXUS guardian as the exact design: huge biomechanical ancient tree guardian with the same wooden mask, forest canopy, roots, metal legs, cyan circuits and amber core, facing left. Four equal-width horizontally arranged cells, precisely centered and consistent size, same transparent baseline. A seamless four-frame mechanical preparation cycle with actual movement of its left claw and roots: claw relaxed, claw lifting, claw extended, claw retracting. Keep entire body fixed in place, preserve the original silhouette, colors and components, no background, no ground, no effects, no text, no border. Do not redesign or add subjects.”
- Manifestação: “Create a transparent 2D game animation sprite sheet in 16-bit pixel art, four equally spaced cells in one horizontal row. Reproduce the exact biomechanical NEXUS manifestation in the reference: skull-like wooden head, red roots, dark metal, orange central core, clawed arms and cyan circuitry. The four poses animate the left claw and roots: hanging down, drawing back, extending forward, returning. The main torso, head, legs and feet remain aligned. Each figure must fit entirely inside 80% of its own quarter-cell, with large transparent margins around all sides, clear empty gutters, no overlap or clipping at cell boundaries. Transparent background, no text, no smoke, no interface, no added subjects, no redesign.”
- Colapso: “Four-frame horizontal spritesheet, pixel art, true transparent background. Match exactly the reference NEXUS manifestation, a wooden root and dark metal skull guardian with red circuits and amber core. This is the damaged final collapse phase: fractured wooden armor, broken root tips, exposed mechanical pieces, glowing red cracks, visibly more damaged than reference. Keep the same silhouette, baseline, palette, body, identity. Four poses change the left claw and root tendrils from lowered to drawn back to extended to recovering; torso and feet remain fixed. Every complete figure must fit inside the central 75% of its equal quarter-cell with wide empty gutters. Absolutely no grey backdrop, no haze, no smoke, no aura, no drop shadow; alpha must be fully zero in all empty space and between limbs. No text, grid, border or extra figures.”
- MILL-02: “Four-frame 2D sprite sheet, transparent background, one row of four equal cells, 16-bit pixel art. Reproduce the reference MILL-02 wooden industrial boss exactly, with the same skull helmet, roots, metal body, amber core and two circular saw arms. Four different arm positions in one hydraulic attack preparation cycle: lowered, lift, extend, recover. The same torso and baseline in every frame. CRITICAL layout: each entire boss, including both saws in every pose, must fit inside the CENTER 70% of its own equal quarter-cell, leaving at least 15% empty transparent space on both sides of each cell. Do not let any saw or limb touch or cross any cell boundary. Large blank gutters, no grid, no background, no smoke, no text, no added objects.”
- Máquina da floresta: “2D game sprite sheet in 16-bit pixel art, four equal cells in one horizontal row on transparent background. Reproduce the reference forest saw machine exactly: low horizontal wooden and steel industrial chassis, vines, cyan circuits, central large circular saw and amber core. The four frames animate the central saw rotation and the articulated upper piston at distinct mechanical positions, while chassis, size, baseline and all other parts stay exactly aligned. Each whole machine fits in central 80% of its cell with wide transparent gutters; no frame crosses boundaries. No background, no smoke, no glow, no extra elements, no text or grid.”

As transições e destruições usam os recursos de partículas e áudio já existentes. A terceira fase de NEXUS acrescenta pequenas descargas periódicas e, na derrota, três emissões limitadas de fragmentos; os temporizadores pertencem à cena. As poses continuam curtas e a qualidade cinematográfica e a legibilidade devem ser avaliadas em jogo.

## Limites

Os sprites são gerados e não foram desenhados quadro a quadro por um animador humano. As poses de voo, corrida e ataque reutilizam conjuntos curtos; não há clipes independentes completos de morte para cada inimigo. O encaixe da parte superior de WOOD durante movimento, as direções de mira, o tamanho visual em relação às hitboxes, as mudanças de fase dos chefes e o desempenho em computadores comuns exigem revisão humana. Testes controlados não equivalem a uma campanha completa.

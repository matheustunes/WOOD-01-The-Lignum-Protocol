# Recursos visuais — provisórios

Etapa 12.6: `backgrounds/menu/forest-guardian-title-v1.png` é uma ilustração original de conceito gerada pela ferramenta de imagens incorporada, a partir de um pedido de floresta biomecânica, madeira, estruturas industriais e luz ciano. O arquivo é local; a imagem de apresentação ainda precisa ser harmonizada com o sprite de WOOD em avaliação artística. Os parágrafos históricos abaixo descrevem as etapas indicadas.

A Etapa 06 adicionou `sprites/player/wood-test.png`: uma spritesheet PNG real, RGBA transparente, com 34 frames úteis. É arte procedural autoral de teste exportada do Phaser, não um spritesheet artístico definitivo. O jogador usa esse PNG por padrão; o restante do cenário mantém gráficos procedurais. Não há download de imagens externas durante a execução.

| Pasta reservada | Substituições futuras | Implementação provisória |
| --- | --- | --- |
| backgrounds/ | Floresta distante, árvores intermediárias, elementos próximos | src/systems/ForestParallax.js |
| tilesets/ | Solo, tábuas, vigas, caixas reforçadas | src/systems/ForestTextures.js: forest-ground, forest-wood, forest-crate |
| sprites/player/ | PNG artístico final de WOOD, mantendo CHARACTER.md | wood-test.png + PlayerVisual/AnimationController; fallback em ProceduralPlayerSheet.js |
| sprites/enemies/ | PNGs finais de robô e drone | Frames em memória, gerados em ObjectAnimations.js |
| sprites/objects/ | PNGs finais de baú, terminal, serra, plataforma e portão | Frames em memória ou tweens nos objetos existentes |
| sprites/effects/ | PNGs finais de poeira, faíscas e serragem | CombatEffects.js e textura procedural debris |
| sprites/props/ | Árvores, máquinas, troncos, sensores, terminais e portão | ForestDecorations.js, Terminal.js, ForestGate.js |
| ui/ | Ícones, painéis e fontes definitivos | HUD.js e ui.js |

As coordenadas físicas pertencem a cyberForest.js e LevelManager.js. Ao substituir imagens, preserve os limites dos corpos físicos, as posições das bases dos interativos e as chaves de texturas ou atualize seus adaptadores. Decorações e parallax não recebem corpos físicos.

Serragem e faíscas usam a pequena textura procedural debris com emissores de baixa frequência. Música e efeitos sonoros permanecem pendentes.

A Etapa 04A reutiliza WOOD e os elementos gráficos da floresta em IntroScene.js. Os marcadores de registros em StoryManager.js e as caixas de DialogueManager.js são desenhados pelo Phaser. Ilustrações cinematográficas, ícones de arquivos e acabamento definitivo das caixas ainda podem receber PNGs; nenhum desses recursos provisórios é um spritesheet original.

A 04B reorganiza os mesmos elementos: HUD nos cantos, notificações em NotificationManager.js e registros compactos paginados. Não adiciona imagens ou recursos externos.

A Etapa 05 acrescenta `GameplayTextures.js` para solo rochoso, robô, drone, serra e piso elétrico. Baús e checkpoints são formas procedurais; TerrainManager.js compõe montanha, caverna, vigas, árvores e máquinas. Substituições futuras: sprites/enemies/ para robôs/drones; sprites/props/ para baús, perigos, plataformas e checkpoints; tilesets/ para terreno multinível. Nenhum recurso é um spritesheet original. A identidade de WOOD continua definida em CHARACTER.md.

Contrato atual completo: [ANIMATIONS.md](../../ANIMATIONS.md). WOOD usa frames de 160 × 112, folha 1280 × 560, oito colunas/cinco linhas, pivô (80,58) e pés em y=96. Os nomes e FPS das sete animações ficam em animationConfig.js. Os seis espaços finais da folha são transparentes e não pertencem a animações. Os arquivos artísticos pendentes estão enumerados no contrato e não são carregados enquanto inexistentes.

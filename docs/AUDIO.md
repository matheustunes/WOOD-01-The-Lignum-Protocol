# Audio do WOOD-01 — etapa 16

Todos os arquivos abaixo foram produzidos para este projeto pelo Codex por sintese procedural, usando `tools/generate-audio.cjs`; nenhuma amostra externa ou musica comercial foi usada. Origem: gerador local do projeto. Licenca: recurso original do projeto, nenhuma licenca de terceiros aplicavel; a definicao de licenca de distribuicao permanece com o responsavel pelo projeto. Os arquivos sao WAV PCM mono, 22.050 Hz, em `public/assets/audio/`. O gerador e deterministico e pode ser executado com `node tools/generate-audio.cjs`.

| Arquivo | Finalidade |
| --- | --- |
| music-menu.wav | Menu principal |
| music-intro.wav | Introducao narrativa |
| music-forest.wav | Floresta e versoes de teste |
| music-sawmill.wav | Serraria Mecanica |
| music-core.wav | Nucleo da IA |
| music-boss.wav | Minichefes |
| music-nexus.wav | Confronto contra LIGNUM; nome interno histórico preservado |
| music-victory.wav | Conclusao de fase |
| music-defeat.wav | Derrota |
| music-ending.wav | Encerramento e creditos |
| sfx-step.wav | Passos |
| sfx-jump.wav | Salto |
| sfx-land.wav | Aterrissagem |
| sfx-dash.wav | Dash |
| sfx-slide.wav | Deslizamento |
| sfx-cut1.wav, sfx-cut2.wav, sfx-cut3.wav | Tres golpes do combo |
| sfx-plasma.wav | Disparo |
| sfx-charge.wav, sfx-release.wav | Carregamento e liberacao da sobrecarga |
| sfx-impact.wav | Impactos e dano |
| sfx-enemy.wav | Destruicao de inimigos e chefes |
| sfx-wood.wav, sfx-break.wav | Acerto e destruicao de troncos |
| sfx-chest.wav, sfx-upgrade.wav | Bau e melhoria |
| sfx-checkpoint.wav | Checkpoint |
| sfx-hazard.wav | Inicio da queda de tronco perigoso na floresta original |
| sfx-saw.wav, sfx-belt.wav | Serra proxima e esteira sob o personagem |
| sfx-press.wav, sfx-energy.wav | Prensa e perigo energetico proximos |
| sfx-boss.wav, sfx-transform.wav | Dano e transformacao de chefe |
| sfx-ui_move.wav, sfx-ui_confirm.wav, sfx-ui_back.wav | Navegacao e confirmacao/volta nas interfaces |
| sfx-narrative.wav, sfx-notice.wav | Transmissao e notificacao |

As faixas sao loops sintetizados curtos com melodias e timbres programaticos; nao substituem composicao, mixagem e masterizacao profissional. A qualidade artistica, clareza em alto-falantes e fones, e equilibrio por cena exigem avaliacao auditiva humana. Os efeitos de ambiente sao curtos e limitados por distancia e cadencia. A trilha de chefe e comum aos minichefes, com faixa separada para NEXUS; mudancas de fase usam efeito, nao uma camada musical adaptativa. Nao ha captacao de instrumentos reais nem vozes.

O AudioManager usa o cache do Phaser, limita efeitos simultaneos e aplica transicao de volume entre faixas. As configuracoes anteriores de volume sao migradas com volume geral padrao. A pausa reduz a musica sem reinicia-la. Navegadores podem exigir primeiro gesto para liberar audio; reproducoes antes do desbloqueio sao ignoradas.

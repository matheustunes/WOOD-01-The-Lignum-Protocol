/* Ponto de entrada do navegador. Os imports abaixo trazem a biblioteca Phaser,
 * o CSS, a configuração e as classes de cena: importar uma classe não inicia
 * uma fase por si só; o gerenciador de cenas do jogo faz isso posteriormente. */
import Phaser from 'phaser';
import './styles/main.css';
import { gameConfig } from './config/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import IntroScene from './scenes/IntroScene.js';
import GameScene from './scenes/GameScene.js';
import PauseScene from './scenes/PauseScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import VictoryScene from './scenes/VictoryScene.js';
import ArcadeScene from './scenes/ArcadeScene.js';
import CampaignForestScene from './scenes/CampaignForestScene.js';
import CampaignPauseScene from './scenes/CampaignPauseScene.js';
import SawmillScene from './scenes/SawmillScene.js';
import CoreScene from './scenes/CoreScene.js';
import EndingScene from './scenes/EndingScene.js';
import {installSessionTrace} from './systems/SessionTrace.js';

// new cria a instância principal do Phaser. O objeto passado ao construtor usa
// ...gameConfig para copiar as opções configuradas e define a lista de classes
// de cena. export permite que diagnósticos e testes importem a mesma instância.
export const game = new Phaser.Game({ ...gameConfig, scene: [BootScene, PreloadScene, MenuScene, IntroScene, GameScene, PauseScene, GameOverScene, VictoryScene, ArcadeScene, CampaignForestScene, SawmillScene, CoreScene, EndingScene, CampaignPauseScene] });
// Instala a instrumentação de sessão, cuja ativação depende da própria implementação.
installSessionTrace(game);
// import.meta.hot existe no modo de desenvolvimento com atualização de módulos.
// A flag adia uma recarga completa até o menu, para não interromper a partida.
// poststep é um evento do ciclo do Phaser; o callback verifica a cena por quadro.
if(import.meta.hot){
  // let permite mudar a flag: false significa nenhuma recarga pendente; o
  // callback do evento personalizado passa a true quando o servidor solicita.
  let reloadPending=false;
  import.meta.hot.on('wood:reload-pending',()=>{reloadPending=true;console.info('[WOOD] Atualização aguardando retorno ao menu.');});
  // poststep ocorre após um passo do jogo. A condição exige a flag e MenuScene
  // ativa; só então limpa a flag e chama location.reload para recarregar a página.
  game.events.on('poststep',()=>{if(reloadPending&&game.scene.isActive('MenuScene')){reloadPending=false;location.reload();}});
}

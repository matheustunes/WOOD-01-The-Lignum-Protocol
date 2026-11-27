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

export const game = new Phaser.Game({ ...gameConfig, scene: [BootScene, PreloadScene, MenuScene, IntroScene, GameScene, PauseScene, GameOverScene, VictoryScene, ArcadeScene, CampaignForestScene, SawmillScene, CoreScene, EndingScene, CampaignPauseScene] });
installSessionTrace(game);
if(import.meta.hot){
  let reloadPending=false;
  import.meta.hot.on('wood:reload-pending',()=>{reloadPending=true;console.info('[WOOD] Atualização aguardando retorno ao menu.');});
  game.events.on('poststep',()=>{if(reloadPending&&game.scene.isActive('MenuScene')){reloadPending=false;location.reload();}});
}

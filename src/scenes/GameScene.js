import Phaser from 'phaser';
import Player from '../entities/Player.js';
import TrainingDummy from '../entities/TrainingDummy.js';
import LevelManager from '../systems/LevelManager.js';
import HUD from '../systems/HUD.js';
import ForestParallax from '../systems/ForestParallax.js';
import TerrainManager from '../systems/TerrainManager.js';
import ForestInteractions from '../systems/ForestInteractions.js';
import MissionManager from '../systems/MissionManager.js';
import DialogueManager from '../systems/DialogueManager.js';
import StoryManager from '../systems/StoryManager.js';
import NotificationManager from '../systems/NotificationManager.js';
import HazardManager from '../systems/HazardManager.js';
import CheckpointManager from '../systems/CheckpointManager.js';
import EnemyManager from '../systems/EnemyManager.js';
import MovingPlatform from '../entities/MovingPlatform.js';
import Chest from '../entities/Chest.js';
import CombatEffects from '../systems/CombatEffects.js';
import DestructibleLog from '../entities/DestructibleLog.js';
import PlasmaWeapon from '../systems/PlasmaWeapon.js';
import { MISSIONS } from '../config/StoryData.js';

export default class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }
  create() {
    this.cameras.main.fadeIn(350, 5, 15, 18);
    this.cameras.main.setBackgroundColor(0x102529);
    this.levelManager = new LevelManager(this);
    const level = this.levelManager.createCyberForest();
    this.score=0;
    this.parallax = new ForestParallax(this, level.width, level.height);
    this.decorations = new TerrainManager(this, level);
    this.player = new Player(this, level.spawn.x, level.spawn.y);
    this.physics.add.collider(this.player, this.levelManager.platforms);
    this.dummy = new TrainingDummy(this, level.dummy.x, level.dummy.y);
    // Guardar o emissor: o plugin de física limpa scene.physics.world no shutdown.
    const physicsWorld = this.physics.world;
    physicsWorld.on(Phaser.Physics.Arcade.Events.WORLD_STEP, this.checkAttack, this);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setDeadzone(180,120);
    this.missions = new MissionManager();
    MISSIONS.forEach(objective => this.missions.register(objective));
    this.notifications = new NotificationManager(this);
    this.effects=this.add.particles(0,0,'debris',{emitting:false,lifespan:650,speed:{min:35,max:140},gravityY:180,scale:{start:.8,end:0},tint:[0x9ce7ff,0xa97643],maxAliveParticles:100}).setDepth(4);
    this.combatEffects=new CombatEffects(this);
    this.chests=level.chests.map((data,i)=>new Chest(this,data,i));
    this.moving=level.moving.map(data=>new MovingPlatform(this,data));
    this.moving.forEach(platform=>this.physics.add.collider(this.player,platform,undefined,(player,surface)=>player.body.bottom<=surface.body.top+18&&player.body.velocity.y>=surface.body.velocity.y-5));
    this.hazards=new HazardManager(this,level,this.player);
    this.checkpoints=new CheckpointManager(this,level,this.player);
    this.enemies=new EnemyManager(this,level,this.player);
    this.logs=level.destructibleLogs.map(data=>new DestructibleLog(this,data));
    this.plasma=new PlasmaWeapon(this,this.player);
    this.logs.forEach(log=>this.physics.add.collider(this.plasma.group,log,shot=>this.plasma.impact(shot)));
    this.interactions = new ForestInteractions(this, level, this.player, this.missions);
    this.dialogue = new DialogueManager(this);
    this.story = new StoryManager(this, this.player, this.dialogue);
    this.hud = new HUD(this, this.player);
    this.input.keyboard.on('keydown-ESC', this.pauseGame, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.pauseGame, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard.off('keydown-ESC', this.pauseGame, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pauseGame, this);
      physicsWorld.off(Phaser.Physics.Arcade.Events.WORLD_STEP, this.checkAttack, this);
      this.hud.destroy();
      this.dialogue.destroy();
      this.notifications.destroy();
      this.missions.destroy();
    });
  }
  pauseGame(event) {
    if (event?.repeat || !this.scene.isActive('GameScene')) return;
    this.player.setVelocityX(0);
    this.player.setAccelerationX(0);
    this.scene.launch('PauseScene');
    this.scene.pause();
  }
  checkAttack() {
    this.player.syncAttack();
    if (this.dummy.active && this.player.attackBox.body.enable) {
      this.physics.overlap(this.player.attackBox, this.dummy, () => this.player.hit(this.dummy));
    }
    for(const log of this.logs)if(log.active&&this.player.attackBox.body.enable)this.physics.overlap(this.player.attackBox,log,()=>this.player.hit(log));
    this.enemies.collide();this.hazards.collide();
  }
  update(time, delta) {
    if(this.player.inputActions.just('pause')){this.pauseGame();return;}
    this.player.update(delta);
    this.plasma.update();
    this.combatEffects.update(this.player);
    this.moving.forEach(platform=>platform.update());
    this.hazards.update(delta);this.enemies.update(delta);this.checkpoints.update();
    if(this.player.isDead()){
      this.hud.update(delta);
      if(this.player.visual.controller.isComplete('DEATH'))this.scene.start('GameOverScene');
      return;
    }
    if(this.player.x>=2300&&this.player.x<3600&&this.player.body.bottom>1100)this.missions.complete('tunnel');
    this.interactions.update(delta);
    this.story.update();
    this.dialogue.update(delta);
    this.notifications.update(delta, Boolean(this.dialogue.active));
    this.hud.update(delta);
  }
}

// Define o obstáculo de madeira, seu corpo físico, resistência e destruição.
import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';

// O contêiner Phaser combina desenho, vida e colisão com o jogador.
export default class DestructibleLog extends Phaser.GameObjects.Container {
  // Recebe posição e vida inicial e registra um corpo estático na cena.
  constructor(scene, {x,y,hp=60}) {
    // super inicializa o contêiner herdado. add.existing o inclui na cena e
    // physics.add.existing(..., true) cria um corpo estático para colisões.
    super(scene,x,y);scene.add.existing(this);scene.physics.add.existing(this,true);
    // maxHP preserva a resistência inicial para comparar as rachaduras com a
    // vida restante. A propriedade isWood permite identificar o material.
    this.maxHP=this.hp=hp;this.isWood=true;
    // includes verifica se a cena usa a arte da campanha; exists impede pedir
    // uma textura não carregada. Sem imagem, draw cria uma representação gráfica.
    if(['CampaignForestScene','SawmillScene','CoreScene'].includes(scene.sys.settings.key)&&scene.textures.exists('forest-log-v1')){this.picture=scene.add.image(0,0,'forest-log-v1').setOrigin(.5,1).setDisplaySize(48,100);this.add(this.picture);}
    this.art=scene.add.graphics();this.add(this.art);this.draw();
    // setSize e setOffset definem a área física relativa ao contêiner. collider
    // registra a colisão entre o corpo do jogador e o obstáculo no Arcade.
    this.body.setSize(48,100).setOffset(8,-68);this.setDepth(2);
    scene.physics.add.collider(scene.player,this);
  }
  // Redesenha rachaduras progressivas conforme a vida restante.
  draw() {
    // clear remove o desenho anterior antes de redesenhar. A primeira condição
    // cria a forma de reserva somente quando não há imagem pronta.
    const g=this.art;g.clear();if(!this.picture){g.fillStyle(0x80532e).fillRoundedRect(-24,-100,48,100,10);g.lineStyle(3,0xc8955a).strokeRoundedRect(-24,-100,48,100,10);}
    // O primeiro dano acrescenta uma rachadura; com metade da vida ou menos,
    // são desenhados mais segmentos para mostrar visualmente o desgaste.
    if(this.hp<this.maxHP){g.lineStyle(3,0x30241c).lineBetween(-9,-82,5,-62).lineBetween(5,-62,-8,-40);}
    if(this.hp<=this.maxHP/2)g.lineBetween(5,-62,17,-49).lineBetween(-8,-40,5,-16);
  }
  // Reduz a vida, toca efeitos e remove o corpo quando a resistência chega a zero.
  takeDamage(amount) {
    if(!this.active||this.hp<=0)return;
    // Math.max impede vida negativa. O som e os efeitos de madeira são emitidos
    // na posição do tronco; se a vida zerar, o corpo é desabilitado e destruído.
    soundEvent(this.scene,'wood');this.hp=Math.max(0,this.hp-amount);this.scene.combatEffects.wood(this.x,this.y-50);
    if(!this.hp){soundEvent(this.scene,'break');this.body.enable=false;this.scene.effects.emitParticleAt(this.x,this.y-50,12);this.destroy();}
    else this.draw();
  }
}

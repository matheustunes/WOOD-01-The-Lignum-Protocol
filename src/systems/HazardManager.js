/* Gerencia serras, perigos elétricos e troncos suspensos da floresta original.
 * Os dados de posição e tipo vêm do mapa; a cena fornece física, relógio e áudio. */
import Phaser from 'phaser';
import {soundEvent} from './AudioManager.js';
// Componente associado à cena e ao jogador. items reúne o estado lógico e os
// objetos Phaser de cada perigo; clock acumula o tempo recebido em update.
export default class HazardManager {
  // Recebe a cena, o nível com a lista hazards e o jogador que pode ser atingido.
  // map cria uma entrada de estado para cada descrição sem alterar o array do mapa.
  constructor(scene,level,player) {
    this.scene=scene;this.player=player;this.clock=0;
    this.items=level.hazards.map(data=>{
      // O ternário escolhe a textura por tipo. physics.add.sprite cria corpo
      // Arcade dinâmico; setImmovable impede deslocamento por colisão, e depth
      // organiza a apresentação. O corpo começa sem gravidade para todos os tipos.
      const sprite=scene.physics.add.sprite(data.x,data.y,data.type==='saw'?'hazard-saw':data.type==='log'?'forest-wood':'hazard-electric').setDepth(2).setImmovable(true);
      sprite.body.setAllowGravity(false);
      // A serra usa corpo circular e animação. O tronco começa desativado e
      // recebe colisão com plataformas para detectar o fim da queda.
      if(data.type==='saw'){sprite.body.setCircle(24);sprite.play('saw-spin');}
      if(data.type==='log'){sprite.body.enable=false;scene.physics.add.collider(sprite,scene.levelManager.platforms);}
      // O retângulo é um aviso visual; o ternário define sua altura e visibilidade.
      // O spread copia os dados do perigo para o estado retornado pelo callback.
      const warning=scene.add.rectangle(data.x,data.type==='log'?590:data.y-50,12,12,0xe8a34a).setDepth(2).setVisible(data.type==='log');
      return {...data,sprite,warning,phase:'idle',remaining:0,live:data.type==='saw'};
    });
  }
  // Chamado pela cena com delta em milissegundos. A soma mantém um relógio
  // local; o laço ignora atualizações de perigos a 900 pixels ou mais do jogador.
  update(delta) {
    this.clock+=delta;
    for(const h of this.items){
      const relevant=Math.abs(this.player.x-h.x)<900;
      if(!relevant)continue;
      if(h.type==='saw'&&h.sprite.anims.isPaused)h.sprite.anims.resume();
      // O resto por 3200 cria um ciclo em milissegundos. Antes de 1400 a cor é
      // inativa, depois sinaliza preparação; a partir de 2100 live e o corpo
      // ficam ativos até o próximo ciclo. O ternário escolhe a cor correspondente.
      if(h.type==='electric'){
        const phase=this.clock%3200;h.live=phase>=2100;
        const color=h.live?0x69dfff:phase>=1400?0xe8a34a:0x395553;
        h.sprite.setTint(color);h.sprite.body.enable=h.live;
      }
      // Máquina de estados: idle aguarda aproximação e posição vertical; warning
      // conta 700 ms usando delta; falling ativa gravidade e corpo após o aviso;
      // spent desativa o perigo quando o Arcade detecta contato inferior.
      if(h.type==='log'){
        if(h.phase==='idle'&&Math.abs(this.player.x-h.x)<110&&this.player.body.bottom<720){h.phase='warning';h.remaining=700;h.warning.setFillStyle(0xff9c72);}
        if(h.phase==='warning'&&(h.remaining-=delta)<=0){soundEvent(this.scene,'hazard',{interval:600,volume:.65});h.phase='falling';h.live=true;h.sprite.body.enable=true;h.sprite.setImmovable(false);h.sprite.body.setAllowGravity(true);}
        if(h.phase==='falling'&&h.sprite.body.blocked.down){h.phase='spent';h.live=false;h.sprite.body.enable=false;h.sprite.setAlpha(.35);h.warning.setVisible(false);}
      }
    }
  }
  // Percorre perigos vivos com corpo habilitado e próximos horizontalmente.
  // overlap testa a interseção no Arcade sem separar os corpos; o callback aplica
  // 18 de dano para tronco e 12 nos demais, usando o sinal relativo para impacto.
  collide() {
    for(const h of this.items)if(h.live&&h.sprite.body.enable&&Math.abs(this.player.x-h.sprite.x)<250){
      this.scene.physics.overlap(this.player,h.sprite,()=>this.player.takeDamage(h.type==='log'?18:12,Math.sign(this.player.x-h.sprite.x)||-1));
    }
  }
}

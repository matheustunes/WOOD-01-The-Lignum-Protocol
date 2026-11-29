/* Cria texturas de reserva da serraria e adapta os arquétipos ao controlador
 * ArcadeEnemy, preservando a física e a máquina de estados do comportamento base. */
import {ArcadeEnemy,syncEnemyArt} from '../systems/EncounterDirector.js';

// Os sprites procedurais são locais à fase e não substituem recursos compartilhados.
// Recebe a cena que fornece o gerenciador de texturas e a fábrica Graphics.
// Se a chave já existe, continue evita recriar um recurso compartilhado.
export function createMillEnemyTextures(scene){
  // Cada registro reúne chave, cor de madeira, cor luminosa e índice de forma.
  // O laço desestrutura esses campos e desenha um recurso de 64 por 64 pixels.
  const designs=[
    ['mill_lumber',0x9b603a,0x7de2de,0],['mill_drone',0x78634a,0x83cfe4,1],
    ['mill_press',0x675444,0xffbb68,2],['mill_crusher',0x855038,0xe58c59,3]
  ];
  for(const [key,wood,light,shape] of designs){if(scene.textures.exists(key))continue;
    const g=scene.make.graphics({x:0,y:0,add:false});
    // O tipo 1 recebe desenho de drone; os demais compartilham uma estrutura
    // terrestre com variações condicionais de largura e detalhes conforme shape.
    if(shape===1){g.fillStyle(0x394d50).fillRect(7,19,50,18).fillStyle(wood).fillRect(17,14,30,26);g.fillStyle(0x94a7a0).fillRect(0,8,25,5).fillRect(39,8,25,5);g.fillStyle(light).fillRect(25,23,14,6);}
    else {g.fillStyle(0x303f3f).fillRect(12,7,40,44).fillStyle(wood).fillRect(shape===2?5:15,shape===2?17:10,shape===2?54:34,shape===2?29:33);g.lineStyle(3,0x384c4b).strokeRect(shape===2?5:15,shape===2?17:10,shape===2?54:34,shape===2?29:33);g.fillStyle(light).fillRect(26,19,12,6);g.fillStyle(0x2a3939).fillRect(11,48,15,12).fillRect(38,48,15,12);if(shape===0)g.fillStyle(0xc2c8b6).fillCircle(55,35,9).fillStyle(0x5c5545).fillCircle(55,35,4);if(shape===3)g.fillStyle(0xc1a16b).fillTriangle(3,37,15,21,15,51);}
    // generateTexture salva o desenho no gerenciador da cena com a chave dada;
    // destroy libera o Graphics temporário, não a textura recém-criada.
    g.generateTexture(key,64,64);g.destroy();
  }
}
// Traduz os quatro tipos visuais da serraria para as regras de ArcadeEnemy.
const BASE={mill_lumber:'chaser',mill_drone:'drone',mill_press:'armored',mill_crusher:'jumper'};
// Herda perseguição, ataque e dano de ArcadeEnemy e acrescenta arte da serraria.
export default class MillEnemy extends ArcadeEnemy{
  // super recebe cena, tipo base e posição. Em seguida esta classe para a
  // animação base, seleciona textura, vida e tamanho próprios; quando há arte
  // carregada, oculta o sprite físico e cria uma apresentação vinculada a ele.
  constructor(scene,type,x,y){super(scene,BASE[type],x,y);this.millType=type;this.anims.stop();this.setTexture(type).clearTint();this.hp=type==='mill_press'?100:type==='mill_drone'?36:50;this.setDisplaySize(type==='mill_press'?84:64,type==='mill_press'?80:64);if(scene.textures.exists('mill-enemies-v1')){this.setVisible(false);this.presentation=scene.add.image(x,y,'mill-enemies-v1',({mill_lumber:0,mill_drone:1,mill_press:2,mill_crusher:3})[type]).setDisplaySize(type==='mill_press'?112:96,type==='mill_press'?90:72).setDepth(3);this.once('destroy',()=>this.presentation?.destroy());}}
  // Reutiliza syncEnemyArt para alinhar a apresentação ao corpo e refletir seu
  // sentido. !this.flipX inverte o booleano conforme a orientação da arte.
  syncPresentation(){syncEnemyArt(this,!this.flipX);}
  // now é o relógio da cena em milissegundos. Primeiro executa a máquina de
  // estados herdada; inimigos mortos não recebem os ajustes específicos abaixo.
  updateEnemy(now){super.updateEnemy(now);if(this.dead)return;
    // A silhueta permanece visível enquanto o comportamento comum controla preparação e recuperação.
    // O triturador avança a 260 no golpe. A prensa só gera impacto uma vez por
    // golpe em contato com o chão; impactShown é limpo ao sair do estado strike.
    if(this.millType==='mill_crusher'&&this.phase==='strike')this.setVelocityX(Math.sign(this.scene.player.x-this.x||1)*260);
    if(this.millType==='mill_press'&&this.phase==='strike'&&this.body.blocked.down&&!this.impactShown){this.impactShown=true;this.scene.combatEffects.impact(this.x,this.y,true);}else if(this.phase!=='strike')this.impactShown=false;
  }
}

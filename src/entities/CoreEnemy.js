/* Adapta inimigos da serraria aos quatro arquétipos do núcleo. O comportamento
 * de base é herdado; esta classe modifica vida, apresentação e ataques específicos. */
import MillEnemy from './MillEnemy.js';
// BASE traduz o tipo do núcleo para a implementação da serraria; FRAME associa
// o mesmo tipo ao quadro correspondente da spritesheet carregada pela cena.
const BASE={core_sentinel:'mill_press',core_watcher:'mill_drone',core_corrupt:'mill_lumber',core_executor:'mill_press'};
const FRAME={core_sentinel:0,core_watcher:1,core_corrupt:2,core_executor:3};
// A herança reaproveita física e estados de MillEnemy. coreType preserva o tipo
// original para que as regras adicionais possam distingui-lo após chamar super.
export default class CoreEnemy extends MillEnemy{
  // scene é a cena, type é a chave do arquétipo e x/y são posições em pixels.
  // super constrói o inimigo da serraria correspondente antes dos ajustes locais.
  // Os ternários atribuem vida conforme o tipo; a textura só muda se existir.
  constructor(scene,type,x,y){super(scene,BASE[type],x,y);this.coreType=type;this.hp=type==='core_executor'?110:type==='core_sentinel'?90:type==='core_watcher'?40:55;
    if(this.presentation&&scene.textures.exists('core-enemies-v1'))this.presentation.setTexture('core-enemies-v1',FRAME[type]).setDisplaySize(type==='core_executor'?116:100,type==='core_executor'?94:76);
  }
  // Chamado pelo diretor com o relógio da cena em milissegundos. Guarda a fase
  // anterior, executa o comportamento herdado e não aplica regras a um morto.
  updateEnemy(now){const previous=this.phase;super.updateEnemy(now);if(this.dead)return;
    // A transição específica de preparação para golpe dispara um projétil na
    // direção do jogador; as diferenças de coordenadas formam o vetor de mira.
    if(this.coreType==='core_sentinel'&&previous==='windup'&&this.phase==='strike'){const p=this.scene.player;this.scene.plasma.enemyShot(this.x,this.y,p.x-this.x,p.y-this.y,260);}
    // Durante o golpe, sign escolhe o sentido horizontal; ||1 evita sinal zero.
    // O executor emite impacto uma vez por golpe e rearma quando sai desse estado.
    if(this.coreType==='core_corrupt'&&this.phase==='strike')this.setVelocityX(Math.sign(this.scene.player.x-this.x||1)*255);
    if(this.coreType==='core_executor'&&this.phase==='strike'&&!this.coreImpact){this.coreImpact=true;this.scene.combatEffects.impact(this.x,this.y,true);}else if(this.phase!=='strike')this.coreImpact=false;
  }
}

/* Armadilhas da serraria: esteiras, prensas e plataformas móveis. A cena
 * fornece o jogador e a física; Graphics recebe o desenho reconstruído por quadro. */
import {soundEvent} from './AudioManager.js';
import {decorateMovingPlatforms} from './HazardVisuals.js';
// Componente composto pela cena. Mantém os dados dos perigos e seus objetos
// visuais e físicos, enquanto as regras de dano pertencem ao jogador.
export default class MillHazards{
  // Recebe a cena e cria Graphics. belts guarda posição, largura e sentido;
  // presses é criado com map, que transforma cada posição em objeto e usa
  // o índice para espaçar os ciclos em 900 ms.
  constructor(scene){this.scene=scene;this.graph=scene.add.graphics().setDepth(1);this.belts=[{x:2350,w:330,dir:1},{x:5100,w:350,dir:-1},{x:9500,w:360,dir:1},{x:13000,w:360,dir:-1}];this.presses=[3350,7600,11800,14500].map((x,i)=>({x,offset:i*900}));
    // Se a textura da prensa existir, cria imagem para a cabeça e montagem;
    // a esteira também recebe imagem quando sua textura está disponível.
    if(scene.textures.exists('hazard-press-art-v1'))for(const press of this.presses){press.art=scene.add.image(press.x,152,'hazard-press-art-v1').setDisplaySize(104,65).setDepth(1.1);press.mount=scene.add.image(press.x,96,'hazard-press-art-v1').setDisplaySize(125,66).setDepth(1.1);}
    if(scene.textures.exists('hazard-belt-art-v1'))for(const belt of this.belts)belt.art=scene.add.image(belt.x+belt.w/2,608,'hazard-belt-art-v1').setDisplaySize(belt.w,30).setDepth(.9);
    // map constrói duas plataformas Arcade imóveis em colisão e sem gravidade.
    // collider registra contato com o jogador; o objeto retornado mantém a
    // posição base, amplitude e referência física para o movimento posterior.
    this.movers=[{x:5900,y:410,amplitude:110},{x:12600,y:400,amplitude:100}].map(data=>{const platform=scene.physics.add.image(data.x,data.y,'forest-wood').setDisplaySize(180,22).setImmovable(true).setDepth(2);platform.body.setAllowGravity(false);platform.body.setSize(180,22);scene.physics.add.collider(scene.player,platform);return {...data,platform};});
    // A decoração visual acompanha os corpos já registrados na cena.
    decorateMovingPlatforms(scene,this.movers);
  }
  // Chamado pela cena com time em milissegundos. clear remove o desenho anterior
  // para que esteiras e prensas sejam redesenhadas de acordo com o ciclo atual.
  update(time){const s=this.scene,p=s.player,g=this.graph;g.clear();
    // As marcas avançam em passos de 32 pixels; time e dir deslocam o padrão.
    // Se o jogador estiver em solo sobre a faixa e não estiver em dash, a esteira
    // ajusta sua velocidade horizontal: 30 junto da entrada ou 90 sem direção.
    for(const belt of this.belts){g.fillStyle(0x3e4c49).fillRect(belt.x,612,belt.w,8).lineStyle(2,0xd39b5d,.8);for(let x=belt.x+((time*.06*belt.dir)%32);x<belt.x+belt.w;x+=32)g.lineBetween(x,613,x+10,619);if(p.body.blocked.down&&p.x>belt.x&&p.x<belt.x+belt.w&&!p.motor.dashing){const vx=p.body.velocity.x;p.setVelocityX(p.motor.direction?vx+belt.dir*30:belt.dir*90);}}
    // Cada prensa tem ciclo (time + offset) % 4000: avisa antes de 900 ms e fica
    // ativa de 900 a 1450. extension interpola a descida entre 700 e 900 e a
    // subida entre 1450 e 1650. O dano exige fase ativa e proximidade do jogador.
    for(const press of this.presses){const cycle=(time+press.offset)%4000,x=press.x,warning=cycle<900,active=cycle>=900&&cycle<1450;if(active&&!press.sounding&&Math.abs(p.x-x)<700)soundEvent(s,'press',{interval:600,volume:.65});press.sounding=active;const extension=active?1:cycle>=700&&cycle<900?(cycle-700)/200:cycle>=1450&&cycle<1650?1-(cycle-1450)/200:0;this.drawPress(g,x,warning,extension);if(press.art){const top=120+275*extension,height=65+150*extension;press.art.setPosition(x,top+height/2).setDisplaySize(104,height).setTint(warning?0xffe1b2:0xffffff);}if(active&&Math.abs(p.x-x)<55&&p.body.bottom>395)p.takeDamage(14,Math.sign(p.x-x)||-1);}
    // sin(time/1500) varia de -1 a 1. A amplitude converte essa fração em
    // deslocamento vertical, e a velocidade aponta para a próxima posição desejada.
    for(const move of this.movers){const next=move.y+Math.sin(time/1500)*move.amplitude;move.platform.setVelocityY((next-move.platform.y)*5);}
  }
  // Desenha no objeto gráfico compartilhado sem alterar a região perigosa ou os tempos.
  // Recebe Graphics, posição horizontal, aviso e extensão da prensa. Calcula o
  // topo e a altura a partir da extensão para desenhar o mecanismo e sua sinalização.
  drawPress(g,x,warning,extension){
    const top=120+275*extension,height=65+150*extension;
    // Sem a textura artística, desenha formas de reserva no Graphics. As hastes
    // seguintes são desenhadas em ambos os casos e acompanham a extensão.
    if(!this.scene.textures.exists('hazard-press-art-v1')){g.fillStyle(0x202f30).fillRect(x-58,72,116,42).fillRect(x-49,108,98,12);
    g.fillStyle(0x78573b).fillRect(x-52,77,104,26).fillStyle(0x2c4444).fillRect(x-45,82,90,16);}
    g.fillStyle(0x7c9290).fillRect(x-23,110,12,Math.max(4,top-110)).fillRect(x+11,110,12,Math.max(4,top-110));
    g.fillStyle(0x304548).fillRect(x-19,110,4,Math.max(4,top-110)).fillRect(x+15,110,4,Math.max(4,top-110));
    if(!this.scene.textures.exists('hazard-press-art-v1')){
    g.fillStyle(0x293b3b).fillRoundedRect(x-44,top,88,height,5).fillStyle(0x805a3b).fillRect(x-37,top+8,74,height-16);
    g.lineStyle(3,0x9b7b51).strokeRect(x-37,top+8,74,height-16);
    g.fillStyle(0x344b4b).fillRect(x-31,top+16,62,13).fillRect(x-31,top+height-29,62,13);
    g.fillStyle(warning?0xffc36c:0x79cac1,.9).fillRect(x-18,top+20,36,5);
    for(const dx of [-32,32])for(const dy of [12,height-12])g.fillStyle(0xc0aa83).fillCircle(x+dx,top+dy,2);
    }
    // Durante o aviso, o laço percorre a coluna em intervalos de 48 pixels e
    // desenha marcas até a região inferior da prensa.
    if(warning){g.lineStyle(2,0xe3a95c,.65);for(let y=205;y<565;y+=48)g.lineBetween(x,y,x,y+17);g.lineBetween(x-43,604,x-29,615).lineBetween(x-29,615,x-15,604).lineBetween(x+15,604,x+29,615).lineBetween(x+29,615,x+43,604);}
  }
}

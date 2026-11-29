/* LIGNUM: chefe do núcleo com três estágios e estados de preparação, golpe e
 * recuperação. Coordena avisos, áreas de dano, projéteis e derrota cinematográfica. */
import Phaser from 'phaser';
import {soundEvent} from '../systems/AudioManager.js';

// Os ataques usam o relógio da cena; pausar também congela avisos e perigos.
// Herda Sprite Arcade para usar corpo físico e overlap. Objetos de imagem,
// Graphics e efeitos são componentes visuais mantidos separadamente pela cena.
export default class LignumBoss extends Phaser.Physics.Arcade.Sprite{
  // scene é a cena proprietária, x/y são coordenadas em pixels. super cria o
  // sprite; os add.existing registram desenho e física. O corpo invisível é
  // imóvel e sem gravidade, enquanto art e core apresentam o chefe.
  constructor(scene,x,y){super(scene,x,y,'hazard-saw');scene.add.existing(this);scene.physics.add.existing(this);this.setVisible(false).setImmovable(true);this.body.setAllowGravity(false);this.body.setSize(68,68);
    // stage seleciona uma das três etapas; phase controla windup, strike ou
    // recover, pattern seleciona o ataque e until guarda o instante de mudança.
    // markX é a posição alvo; warned e fired evitam repetir efeitos no mesmo golpe.
    this.maxHP=this.hp=450;this.stage=1;this.phase='windup';this.pattern=0;this.dead=false;this.nextArc=0;this.markX=scene.player.x;this.until=scene.time.now+1800;this.warned=false;this.fired=false;this.strikeAt=0;
    this.art=scene.add.image(x,y-25,'nexus-boss-v1').setDisplaySize(360,270).setDepth(3);
    if(scene.textures.exists('nexus-defense-anim-v1'))this.art.setTexture('nexus-defense-anim-v1',0).setDisplaySize(380,560);
    this.core=scene.add.circle(x,y,15,0xffa65d).setStrokeStyle(3,0xaaf8ea).setDepth(4);
    // Array.from cria até três imagens de raízes se a textura existir. A função
    // anônima configura cada objeto inicialmente invisível na base da arena.
    this.rootArt=scene.textures.exists('forest-log-v1')?Array.from({length:3},()=>scene.add.image(x,620,'forest-log-v1').setOrigin(.5,1).setDisplaySize(76,175).setDepth(2).setVisible(false)):[];
    this.telegraph=scene.add.graphics().setDepth(2);this.bar=scene.add.graphics().setScrollFactor(0).setDepth(15);this.drawBar();
    // once registra um callback de limpeza chamado uma única vez na destruição;
    // ?. tolera objetos ausentes e forEach libera todas as imagens de raízes.
    this.once('destroy',()=>{this.art?.destroy();this.core?.destroy();this.telegraph?.destroy();this.bar?.destroy();this.rootArt.forEach(root=>root.destroy());});
  }
  // Limpa e redesenha a barra fixa à câmera. A largura 346 * hp / maxHP é a
  // proporção da vida restante; não modifica a vida do chefe.
  drawBar(){this.bar.clear().fillStyle(0x101f25,.9).fillRect(465,20,350,12).fillStyle(0xe97d5e).fillRect(467,22,346*this.hp/this.maxHP,8);}
  // Inicia preparação no relógio now, com delay opcional em milissegundos.
  // Clamp mantém a posição marcada dentro dos limites horizontais da arena e
  // reinicia flags que impedem sons e disparos repetidos durante o ataque.
  beginWindup(now,delay=1500){this.phase='windup';this.until=now+delay;this.markX=Phaser.Math.Clamp(this.scene.player.x,this.x-850,this.x-120);this.warned=false;this.fired=false;}
  // amount é o dano recebido. Recusa valores inválidos, chefe morto e qualquer
  // fase diferente de recover; o resultado do método não é usado como dano.
  takeDamage(amount){if(this.dead||this.phase!=='recover'||!Number.isFinite(amount)||amount<=0)return;
    // next é o limite de vida da próxima transição. Math.max impede que um
    // único golpe ultrapasse esse limite antes da apresentação do novo estágio.
    soundEvent(this.scene,'boss',{interval:120,volume:.7});const next=this.stage<3?this.maxHP*(3-this.stage)/3:0;this.hp=Math.max(next,this.hp-amount);this.art.setTintFill(0xffffff);this.flashUntil=this.scene.time.now+100;this.drawBar();
    // Ao atingir o limite, incrementa stage, escolhe a textura disponível,
    // reinicia pattern e abre nova preparação. O return impede executar também
    // a derrota durante essa mesma transição.
    if(this.stage<3&&this.hp<=next){this.stage++;if(this.stage===2){if(this.scene.textures.exists('nexus-manifest-anim-v1'))this.art.setTexture('nexus-manifest-anim-v1',0).setDisplaySize(420,470);else this.art.setTexture('nexus-manifest-v1').setDisplaySize(360,270);}else if(this.scene.textures.exists('nexus-collapse-anim-v1'))this.art.setTexture('nexus-collapse-anim-v1',0).setDisplaySize(420,470);this.pattern=0;this.beginWindup(this.scene.time.now,1700);soundEvent(this.scene,'transform',{interval:100});this.scene.combatEffects.impact(this.x,this.y,true);return;}
    // Na vida zero, desabilita o corpo, limpa avisos e agenda destruições.
    // delayedCall usa o relógio da cena; o tween final destrói o chefe e chama
    // win no callback onComplete, depois que a apresentação termina.
    if(this.hp<=0){soundEvent(this.scene,'enemy');this.dead=true;this.body.enable=false;this.telegraph.clear();this.scene.effects.emitParticleAt(this.x,this.y,30);this.scene.combatEffects.impact(this.x,this.y,true);const scene=this.scene;for(const [delay,dx,dy] of [[200,-70,-35],[500,65,-45],[800,0,35]])scene.time.delayedCall(delay,()=>{if(this.active)scene.combatEffects.destruction(this.x+dx,this.y+dy);});this.scene.tweens.add({targets:[this.art,this.core],alpha:0,duration:1200,onComplete:()=>{const s=this.scene;this.destroy();s.win();}});}
  }
  // Recebe limites de um retângulo em pixels e dano. As quatro comparações
  // testam interseção com o corpo do jogador; se houver contato, takeDamage
  // recebe também o sinal horizontal para determinar o lado do impacto.
  hitRect(left,top,right,bottom,damage){const p=this.scene.player,b=p.body;if(b.right>left&&b.left<right&&b.bottom>top&&b.top<bottom)p.takeDamage(damage,Math.sign(p.x-this.x)||-1);}
  // Getter: divide a arena em duas metades e retorna a que contém markX.
  get sector(){const mid=this.x-500;return this.markX<mid?[this.x-900,mid]:[mid,this.x-100];}
  // Getter: cria três posições ao redor de markX e usa map com Clamp para
  // manter cada raiz dentro dos limites da arena.
  get roots(){return [this.markX-200,this.markX,this.markX+200].map(x=>Phaser.Math.Clamp(x,this.x-900,this.x-110));}
  // Desenha três linhas sobrepostas na altura y, com cor, opacidade e largura
  // fornecidas. Graphics pertence à cena e não cria corpo nem aplica dano.
  beam(y,color,alpha=1,width=6){const g=this.telegraph;g.lineStyle(width+12,color,.13*alpha).lineBetween(this.x-900,y,this.x-65,y);g.lineStyle(width,color,.7*alpha).lineBetween(this.x-900,y,this.x-65,y);g.lineStyle(2,0xe5ffff,.85*alpha).lineBetween(this.x-900,y,this.x-65,y);}
  // Desenha um marcador de chão centrado em x; width é sua meia largura.
  marker(x,width=64){const g=this.telegraph;g.lineStyle(2,0xffc475,.8).lineBetween(x-width,612,x+width,612).lineBetween(x-width,612,x-width+12,602).lineBetween(x+width,612,x+width-12,602);}
  // Chamado na preparação. Calcula progress a partir do tempo restante e usa
  // Clamp para limitar o pulso visual. As condições de stage e pattern escolhem
  // os marcadores das raízes, dos setores, dos feixes ou da sobrecarga.
  drawWarning(now){const g=this.telegraph,progress=1-Math.max(0,this.until-now)/(this.stage===3?1450:1600),pulse=.35+.35*Phaser.Math.Clamp(progress,0,1);
    // Na primeira etapa, o aviso escolhe trilha no chão, marca de golpe ou
    // linha do feixe; o laço avança 100 pixels por seta da varredura.
    if(this.stage===1){if(this.pattern===0){g.lineStyle(3,0xffb45f,pulse+.15).lineBetween(this.x-900,615,this.x-100,615).lineBetween(this.x-100,615,this.x-100,520);for(let x=this.x-850;x<this.x-120;x+=100)g.lineBetween(x+14,607,x,615).lineBetween(x,615,x+14,623);}else if(this.pattern===1)this.marker(this.markX,65);else this.beam(598,0xffb45f,pulse,2);}
    // Na segunda etapa, o progresso faz as raízes crescerem visualmente; o
    // leque percorre cinco inclinações e o setor usa os limites do getter sector.
    else if(this.stage===2){if(this.pattern===0)this.roots.forEach((x,i)=>{this.marker(x,48);this.rootArt[i]?.setPosition(x,620).setDisplaySize(76,Math.max(12,175*Phaser.Math.Clamp(progress,0,1))).setVisible(true);});else if(this.pattern===1){for(const dy of [-.6,-.3,0,.3,.6])g.lineStyle(2,0xffbb76,pulse).lineBetween(this.x-65,this.y,this.x-850,this.y+785*dy);}else{const [left,right]=this.sector;g.lineStyle(3,0xffb45f,pulse+.15).lineBetween(left,612,right,612);for(let x=left+20;x<right;x+=70)g.lineBetween(x,612,x+18,597);}}
    // Na terceira etapa, offsets de -180, 0 e 180 posicionam marcas dos
    // fragmentos. Outros padrões anunciam feixes em duas alturas ou sobrecarga.
    else if(this.pattern===0){for(const dx of [-180,0,180]){const x=Phaser.Math.Clamp(this.markX+dx,this.x-880,this.x-100);g.lineStyle(2,0xffb45f,pulse+.2).lineBetween(x,400,x,605);this.marker(x,24);}}else if(this.pattern===1){this.beam(590,0xffb45f,pulse+.2,2);this.beam(500,0xffb45f,pulse*.55,2);}else{g.lineStyle(3,0xffbb76,pulse+.25).strokeCircle(this.markX,592,125);this.marker(this.markX,135);}
  }
  // Entra em strike, guarda o instante inicial e escolhe duração em ms de acordo
  // com estágio e padrão. Reinicia flags e solicita o som correspondente.
  beginStrike(now){this.phase='strike';this.strikeAt=now;this.until=now+(this.stage===2&&this.pattern===2?1300:this.stage===1&&this.pattern===0?1050:this.stage===3&&this.pattern===1?800:600);this.fired=false;this.comboWarned=false;this.comboFired=false;soundEvent(this.scene,this.stage===3?'release':'boss',{interval:100,volume:.75});}
  // Percorre as posições de roots. Usa imagem quando disponível ou triângulo
  // de reserva; os caminhos e linhas acrescentam detalhes visuais às raízes.
  drawRoots(){const g=this.telegraph;this.roots.forEach((x,i)=>{if(this.rootArt[i])this.rootArt[i].setPosition(x,620).setDisplaySize(76,175).setVisible(true);else g.fillStyle(0x44302d,.9).fillTriangle(x-35,620,x,445,x+35,620);g.lineStyle(13,0x382c28,.98).beginPath().moveTo(x-2,560).lineTo(x+11,520).lineTo(x-9,480).lineTo(x+3,442).lineTo(x-15,420).strokePath();g.lineStyle(7,0x996344,.98).beginPath().moveTo(x-2,560).lineTo(x+11,520).lineTo(x-9,480).lineTo(x+3,442).lineTo(x-15,420).strokePath();g.lineStyle(5,0x8a593b,.95).lineBetween(x-8,485,x-30,463).lineBetween(x+8,490,x+30,468);g.lineStyle(2,0x7ee0d2,.9).lineBetween(x-8,485,x-27,466).lineBetween(x+8,490,x+27,472).lineBetween(x-5,548,x+6,522);});}
  // Desenha e executa o ataque ativo. elapsed é o tempo desde strikeAt; cada
  // ramo usa stage e pattern para selecionar o padrão, sem escolher outro aqui.
  executeStrike(now){const s=this.scene,g=this.telegraph,elapsed=now-this.strikeAt;
    // No primeiro estágio há varredura, golpe marcado e onda terrestre. As
    // regiões desenhadas e os limites fornecidos a hitRect acompanham o padrão.
    if(this.stage===1){
      // elapsed/1050 é a fração temporal da varredura; Clamp limita-a a 0..1.
      // Multiplicar por 800 desloca a faixa horizontalmente da direita à esquerda;
      // hitRect acompanha uma largura de 24 pixels e aplica 11 de dano no contato.
      if(this.pattern===0){const x=this.x-100-800*Phaser.Math.Clamp(elapsed/1050,0,1);g.lineStyle(32,0x72e7f0,.14).lineBetween(x,520,x,620);g.lineStyle(9,0x72e7f0,.8).lineBetween(x,520,x,620);g.lineStyle(2,0xe5ffff,.9).lineBetween(x,520,x,620);this.hitRect(x-12,520,x+12,620,11);}
      // O golpe mecânico mira markX capturado na preparação. A área retangular
      // de dano cobre x±65 e y=400..620; fired limita o efeito visual a uma vez.
      else if(this.pattern===1){g.lineStyle(20,0x2a3b3b,.9).lineBetween(this.x-70,this.y-100,this.markX,555);g.lineStyle(8,0xa37a50,.95).lineBetween(this.x-70,this.y-100,this.markX,555);g.fillStyle(0x283c3d,.95).fillRoundedRect(this.markX-54,550,108,55,8).fillStyle(0x805637,.95).fillRect(this.markX-44,558,88,32);g.lineStyle(3,0x9fe4d9,.9).lineBetween(this.markX-30,574,this.markX+30,574);g.fillStyle(0xf3a35c,.35).fillEllipse(this.markX,607,130,24);g.lineStyle(5,0xffd08b,.85).strokeEllipse(this.markX,607,130,24);this.hitRect(this.markX-65,400,this.markX+65,620,14);if(!this.fired){s.combatEffects.impact(this.markX,610,true);this.fired=true;}}
      // Solicita uma onda horizontal no grupo hostil e ajusta sua aparência caso
      // o objeto obtido tenha sido ativado; fired impede novo disparo por quadro.
      else if(!this.fired){const wave=s.plasma.hostile.getFirstDead(false);s.plasma.enemyShot(this.x-65,598,-1,0,330);if(wave?.active)wave.setDisplaySize(34,18).setTint(0x7ff7e3);s.combatEffects.sparks(this.x-65,598);this.fired=true;}
    // No segundo estágio, raízes e setor usam áreas retangulares de dano; as
    // rajadas chamam enemyShot. Flags evitam repetir disparos em cada quadro.
    }else if(this.stage===2){
      // Três raízes ocupam posições calculadas pelo getter; cada uma testa um
      // retângulo independente. O efeito visual de madeira só é solicitado uma vez.
      if(this.pattern===0){this.drawRoots();for(const x of this.roots)this.hitRect(x-38,445,x+38,620,12);if(!this.fired){s.combatEffects.wood(this.markX,610);this.fired=true;}}
      // As cinco componentes dy produzem um leque de projéteis normalizados
      // pela implementação de enemyShot; fired impede recriação contínua.
      else if(this.pattern===1&&!this.fired){for(const dy of [-.6,-.3,0,.3,.6])s.plasma.enemyShot(this.x-65,this.y,-1,dy,245);this.fired=true;}
      // A descarga usa o setor capturado. Nos primeiros 450 ms causa dano na
      // região inferior; depois anuncia duas linhas e, a partir de 1050 ms,
      // dispara o par uma única vez, controlado por comboFired.
      else if(this.pattern===2){const [left,right]=this.sector;if(elapsed<450){g.fillStyle(0xf57459,.22).fillRect(left,465,right-left,155);g.lineStyle(4,0xffa682,.75).lineBetween(left,610,right,610);this.hitRect(left,465,right,620,12);}if(elapsed>=450&&!this.comboFired){if(!this.comboWarned){soundEvent(s,'energy',{interval:100,volume:.6});this.comboWarned=true;}for(const dy of [-.25,.25])g.lineStyle(2,0xffbd6b,.65).lineBetween(this.x-65,this.y,this.x-850,this.y+785*dy);if(elapsed>=1050){for(const dy of [-.25,.25])s.plasma.enemyShot(this.x-65,this.y,-1,dy,220);this.comboFired=true;}}}
    // No terceiro estágio, os padrões criam fragmentos, alternam alturas de
    // feixe ou aplicam a sobrecarga marcada; fired limita efeitos pontuais.
    // A queda de fragmentos usa três offsets, limitados à arena pelo Clamp;
    // obtain cria projéteis com velocidade vertical positiva de 250.
    }else if(this.pattern===0&&!this.fired){for(const dx of [-180,0,180]){const x=Phaser.Math.Clamp(this.markX+dx,this.x-880,this.x-100);s.plasma.obtain(s.plasma.hostile,x,400,0,250,0xffb05f,10);}s.combatEffects.sparks(this.markX,430);this.fired=true;}
    // O feixe começa na altura 590 e muda para 500 após 400 ms; na primeira
    // metade, uma linha mais discreta antecipa a segunda altura.
    else if(this.pattern===1){const y=elapsed<400?590:500;this.beam(y,0xff735e,.9,10);if(elapsed<400)this.beam(500,0xffb45f,.4,2);this.hitRect(this.x-900,y-10,this.x-65,y+10,12);}
    // A sobrecarga desenha um círculo, mas hitRect testa um retângulo de
    // x±135 e y=500..620; a descrição da área de dano deve refletir essa diferença.
    else if(this.pattern===2){g.fillStyle(0xff874e,.2).fillCircle(this.markX,590,135);g.lineStyle(4,0xffd68b,.8).strokeCircle(this.markX,590,135);this.hitRect(this.markX-135,500,this.markX+135,620,16);if(!this.fired){s.combatEffects.impact(this.markX,590,true);s.combatEffects.destruction(this.markX,590);this.fired=true;}}
  }
  // Chamado pela cena em cada atualização com o relógio em milissegundos.
  // Limpa avisos anteriores, atualiza quadros visuais e conduz a máquina de estados.
  updateBoss(now){if(this.dead)return;const s=this.scene,p=s.player,key=this.art.texture.key;this.telegraph.clear();this.rootArt.forEach(root=>root.setVisible(false));if(key==='nexus-defense-anim-v1'||key==='nexus-manifest-anim-v1'||key==='nexus-collapse-anim-v1')this.art.setFrame(this.phase==='windup'?Math.floor(now/(this.stage===3?120:180))%4:0);this.core.setScale(1+(this.phase==='windup'?.08+.03*this.stage:.02)*(.5+.5*Math.sin(now/120)));this.art.setAngle(Math.sin(now/650)*(.35*this.stage));if(this.stage===3&&now>=this.nextArc){this.nextArc=now+650;s.combatEffects.sparks(this.x-45+Math.sin(now/1000)*45,this.y-35);}if(now>=(this.flashUntil||0))this.art.setTint(this.stage===1?0xffffff:this.stage===2?0xffb48d:0xff7070);
    // windup desenha aviso e, ao expirar, inicia strike. strike executa o golpe
    // até seu prazo, depois abre recover por 2100 ms. Após recover, avança o
    // padrão por módulo 3 e inicia outra preparação.
    if(this.phase==='windup'){this.core.setFillStyle(this.stage===3?0xff5c4c:0xffb45f);if(!this.warned){soundEvent(s,'energy',{interval:100,volume:.65});this.warned=true;}this.drawWarning(now);if(now>=this.until)this.beginStrike(now);}
    else if(this.phase==='strike'){this.executeStrike(now);if(now>=this.until){this.phase='recover';this.until=now+2100;this.core.setFillStyle(0x8ff0c7);}}
    else if(now>=this.until){this.pattern=(this.pattern+1)%3;this.beginWindup(now,this.stage===3?1450:1600);}
    // overlap testa interseção sem separar os corpos. O contato pode ferir o
    // jogador; a área de ataque ativa do jogador encaminha dano por p.hit.
    if(s.physics.overlap(p,this))p.takeDamage(14,Math.sign(p.x-this.x)||-1);if(p.attackBox.body.enable&&s.physics.overlap(p.attackBox,this))p.hit(this);
  }
}

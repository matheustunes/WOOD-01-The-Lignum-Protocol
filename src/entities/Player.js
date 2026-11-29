/* Entidade jogável WOOD: reúne corpo Arcade, entradas, movimento, combo,
 * dano, melhorias e apresentação. Os componentes importados separam essas
 * responsabilidades e são coordenados pelos métodos desta classe. */
import Phaser from 'phaser';
import {PLAYER} from '../config/gameConfig.js';
import {MOVEMENT} from '../config/characterConfig.js';
import PlayerVisual from '../systems/PlayerVisual.js';
import PowerUpManager from '../systems/PowerUpManager.js';
import CharacterMotor from '../systems/CharacterMotor.js';
import ComboController from '../systems/ComboController.js';
import PlayerStateMachine from '../systems/PlayerStateMachine.js';
import WoodInput from '../systems/WoodInput.js';

// extends fornece ao personagem a interface de Sprite físico do Arcade. A
// classe também compõe motor, combo, recursos visuais e melhorias próprios.
export default class Player extends Phaser.Physics.Arcade.Sprite {
  // scene é a cena que fornece fábrica, teclado e física; x/y indicam a posição
  // inicial em pixels. super inicializa o sprite herdado, e add.existing mais
  // physics.add.existing registram respectivamente apresentação e corpo físico.
  constructor(scene,x,y) {
    super(scene,x,y,'wood-idle');scene.add.existing(this);scene.physics.add.existing(this);
    // O sprite físico fica invisível porque PlayerVisual desenha a aparência.
    // setCollideWorldBounds limita o corpo ao mundo; setSize e setOffset definem
    // sua caixa de 36 por 76 pixels dentro da textura, independentemente da arte.
    this.setVisible(false).setCollideWorldBounds(true);this.body.setSize(36,76).setOffset(14,4);
    this.setMaxVelocity(PLAYER.speed,MOVEMENT.maxFall).setDragX(MOVEMENT.drag);
    // addKeys cria referências a teclas nomeadas; createCursorKeys inclui as
    // setas. WoodInput integra ações do controle sem substituir essas referências.
    this.keys=scene.input.keyboard.addKeys({left:'A',right:'D',jump:'SPACE',up:'W',attack:'J',fire:'L',charge:'U',dash:'K',shift:'SHIFT',slide:'S'});
    this.arrows=scene.input.keyboard.createCursorKeys();
    this.inputActions=new WoodInput(scene);
    // hp é vida corrente, maxHP é o limite; facing usa sinal para o sentido do
    // personagem, jumps conta saltos e now acumula tempo da atualização em ms.
    this.hp=this.maxHP=PLAYER.maxHP;this.facing=1;this.state='IDLE';this.jumps=0;this.now=0;
    // Os prazos separam reação de dano e invulnerabilidade. Set guarda alvos
    // atingidos sem repetição; o segundo conjunto controla o corte adicional.
    this.hurtUntil=this.invulnerableUntil=0;this.hitTargets=new Set();this.secondHitTargets=new Set();this.powerUps=new PowerUpManager(this);
    this.chargeStarted=null;this.overchargeReadyAt=0;this.overchargedAttack=false;
    // Composição: cada objeto recebe a cena ou este Player e cuida de uma parte
    // específica. A zona de ataque é um objeto invisível com corpo Arcade próprio.
    this.visual=new PlayerVisual(scene);this.motor=new CharacterMotor(this);this.combo=new ComboController(this);
    this.attackBox=scene.add.zone(0,0,56,48);scene.physics.add.existing(this.attackBox);
    this.attackBox.body.setAllowGravity(false).setImmovable(true);this.attackBox.body.enable=false;
    this.slash=scene.add.graphics().setDepth(4);
  }
  // Getter consultado como propriedade: devolve o prazo do golpe ativo ou zero.
  get attackUntil() { return this.combo.active?this.combo.endsAt:0; }
  // Vida igual ou inferior a zero caracteriza derrota; retorna um booleano.
  isDead() { return this.hp<=0; }
  // amount é a cura solicitada. Entradas não finitas, não positivas ou jogador
  // morto são recusados; Math.min impede ultrapassar maxHP e o retorno informa
  // a quantidade realmente recuperada, calculada pela diferença de vida.
  heal(amount) {
    if(!Number.isFinite(amount)||amount<=0||this.isDead())return 0;
    const before=this.hp;this.hp=Math.min(this.maxHP,this.hp+amount);return this.hp-before;
  }
  // amount é o dano; direction determina o lado do impulso e assume o oposto
  // de facing quando omitido. ignoreInvulnerability permite ignorar apenas o
  // prazo de invulnerabilidade, não as outras condições ou o escudo.
  takeDamage(amount,direction=-this.facing,ignoreInvulnerability=false) {
    // A cena inativa, dano inválido, morte, escudo ou invulnerabilidade vigente
    // recusam a operação. || encerra ao encontrar uma condição verdadeira; !
    // inverte cada condição booleana indicada.
    if(!this.scene.scene.isActive()||!Number.isFinite(amount)||amount<=0||this.isDead()||this.powerUps.shield||(!ignoreInvulnerability&&this.now<this.invulnerableUntil))return false;
    // Math.max impede vida negativa. Os prazos somam durações em milissegundos
    // ao relógio atual, definindo até quando dano e invulnerabilidade permanecem.
    this.hp=Math.max(0,this.hp-amount);this.invulnerableUntil=this.now+PLAYER.invulnerability;this.hurtUntil=this.now+PLAYER.hurtDuration;
    this.chargeStarted=null;this.cancelAttack();this.motor.cancel();
    // Cancela aceleração e aplica impulso: sign(direction) seleciona o sentido
    // horizontal, enquanto min escolhe componente vertical de -180 ou mais negativa.
    // No Arcade, y negativo aponta para cima e velocidade é integrada por tempo.
    this.setAccelerationX(0).setVelocity(Math.sign(direction)*PLAYER.knockback,Math.min(this.body.velocity.y,-180));
    this.state=this.isDead()?'DEATH':'HURT';
    // Na derrota, zera movimento e desabilita o corpo para impedir colisões
    // posteriores. A chamada opcional ao efeito não exige que ele exista na cena.
    if(this.isDead()){this.setVelocity(0).setAccelerationX(0);this.body.enable=false;}
    this.scene.combatEffects?.impact(this.x,this.y,amount>=18);return true;
  }
  // Encaminha a tentativa ao controlador de combo e retorna a aceitação.
  startAttack() { return this.combo.press(); }
  // Desativa o corpo da zona de ataque e limpa o desenho gráfico do arco.
  disableAttackBox() { this.attackBox.body.enable=false;this.slash.clear(); }
  // Delega o cancelamento ao combo, que também encerra sua janela de ataque.
  cancelAttack() { this.combo.cancel(); }
  // Reserva 220 ms para o estado visual de interação a partir do relógio atual.
  startInteraction() { this.motor.interactUntil=this.now+220; }
  // Chamado quando a cena detecta sobreposição com target. O alvo precisa expor
  // takeDamage; o método só atua durante a janela ativa e com jogador vivo.
  hit(target) {
    if(!this.attackBox.body.enable||!this.combo.hitActive||this.isDead())return;
    // has consulta o conjunto de alvos já atingidos neste golpe. O segundo dano
    // só é permitido com doubleCut, sem sobrecarga, a partir do quadro lógico 3
    // e se o alvo ainda não recebeu o segundo impacto.
    const already=this.hitTargets.has(target);
    if(already&&(!this.powerUps.has('doubleCut')||this.overchargedAttack||this.combo.hitFrame<3||this.secondHitTargets.has(target)))return;
    if(already)this.secondHitTargets.add(target);else this.hitTargets.add(target);
    // Sobrecarga usa 60; caso contrário a configuração do golpe fornece dano,
    // reduzido a 40% no segundo impacto. O reforço temporário multiplica por 1,5.
    const damage=(this.overchargedAttack?60:this.combo.step.damage*(already ? 0.4 : 1))*(this.powerUps.attack?1.5:1);target.takeDamage(damage);
    if(target.isWood||target.texture?.key==='dummy')this.scene.combatEffects?.wood(target.x,target.y);
    else this.scene.combatEffects?.sparks(target.x,target.y);
    if(this.combo.index===3)this.scene.combatEffects?.impact(target.x,target.y,true);
  }
  // point fornece x/y do checkpoint. reset reposiciona o corpo Arcade; o
  // deslocamento de 38 pixels alinha o centro do jogador à base salva.
  respawn(point) {
    this.motor.reset();this.body.reset(point.x,point.y-38);this.setVelocity(0).setAccelerationX(0);this.jumps=0;
    // Checkpoints são espaços seguros e permitem restaurar a altura em pé.
    this.motor.setSliding(false);this.body.setSize(36,76,false).setOffset(14,4);this.body.updateFromGameObject();
    // Sincroniza históricos internos de posição após o teletransporte para que
    // a física não interprete a mudança de checkpoint como deslocamento normal.
    this.body.prev.copy(this.body.position);this.body.prevFrame.copy(this.body.position);this.body.autoFrame.copy(this.body.position);
    this.hurtUntil=0;this.invulnerableUntil=this.now+1000;this.cancelAttack();this.state='IDLE';this.visual.update(this,this.now);
  }
  // Chamado pela cena em cada quadro com delta em milissegundos. Incrementa o
  // relógio próprio, atualiza combo e motor e então lê comandos de ataque.
  update(delta) {
    this.now+=delta;this.combo.update();this.motor.update();
    if(Phaser.Input.Keyboard.JustDown(this.keys.attack)||this.inputActions.just('cut'))this.startAttack();
    if(Phaser.Input.Keyboard.JustDown(this.keys.fire)||this.inputActions.just('fire'))this.scene.plasma?.fire();
    // O carregamento só começa com melhoria desbloqueada, jogador vivo e
    // recarga expirada. JustDown detecta o quadro da tecla, em vez de repetição.
    if((Phaser.Input.Keyboard.JustDown(this.keys.charge)||this.inputActions.just('charge'))&&this.powerUps.has('overcharge')&&!this.isDead()&&this.now>=this.overchargeReadyAt)this.chargeStarted=this.now;
    // Na liberação, exige 700 ms de carga, recarga disponível e ausência de
    // outro combo. Um golpe iniciado com sucesso recebe sobrecarga e cooldown de
    // 3500 ms; ao final, null indica que não há carregamento em andamento.
    if(Phaser.Input.Keyboard.JustUp(this.keys.charge)||this.inputActions.up('charge')){
      if(this.chargeStarted!==null&&this.now-this.chargeStarted>=700&&this.now>=this.overchargeReadyAt&&!this.combo.active&&this.startAttack()){
        this.overchargedAttack=true;this.overchargeReadyAt=this.now+3500;
      }
      this.chargeStarted=null;
    }
    // Resolve o estado pela prioridade das ações e sincroniza o componente visual.
    this.state=PlayerStateMachine.resolve(this);this.visual.update(this,this.now);
  }
  // Chamado para sincronizar hitbox e arco com a janela lógica do combo.
  // A caixa deve estar ativa apenas enquanto o jogador pode causar dano.
  syncAttack() {
    const active=this.combo.hitActive&&!this.isDead()&&this.now>=this.hurtUntil;
    if(!active){if(this.attackBox.body.enable)this.disableAttackBox();return;}
    if(!this.attackBox.body.enable)this.scene.combatEffects?.sparks(this.x+this.attackFacing*40,this.y);
    this.attackBox.body.enable=true;
    // reach vem da etapa atual. O centro é deslocado na direção do ataque pela
    // metade do alcance mais 18 pixels, mantendo a zona à frente do corpo.
    const reach=this.combo.step.reach,x=this.body.center.x+this.attackFacing*(18+reach/2),y=this.body.center.y+3;
    this.attackBox.setSize(reach,48);this.attackBox.body.setSize(reach,48,false);this.attackBox.body.reset(x,y);
    // clear remove o arco anterior; lineStyle escolhe espessura e cor conforme
    // sobrecarga, reforço e etapa. arc desenha o efeito em torno do corpo.
    this.slash.clear().lineStyle(this.overchargedAttack?14:this.powerUps.attack?10:5,this.overchargedAttack?0xffb24b:this.combo.index===3?0xaff8ff:0x36bbff,.7);
    this.slash.beginPath().arc(this.body.center.x+this.attackFacing*28,y,reach-10,this.attackFacing>0?-1.2:1.9,this.attackFacing>0?1.2:4.4).strokePath();
  }
  // Remove objetos auxiliares antes de delegar ao destroy herdado. O argumento
  // fromScene é repassado ao Phaser para preservar o ciclo de vida esperado.
  destroy(fromScene) {
    this.visual?.destroy();this.attackBox?.destroy();this.slash?.destroy();super.destroy(fromScene);
  }
}

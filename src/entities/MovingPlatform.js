// Plataforma móvel da floresta, com corpo Arcade e movimento em um eixo configurado.
import Phaser from 'phaser';
// A plataforma herda de Sprite para combinar aparência, animação e corpo físico.
export default class MovingPlatform extends Phaser.Physics.Arcade.Sprite {
  // Configura tamanho, colisão, eixo, limites e velocidade recebidos do mapa.
  constructor(scene, data) {
    // super chama o construtor de Sprite com a textura e posição iniciais.
    // add.existing inclui o objeto na cena; physics.add.existing cria seu corpo.
    super(scene,data.x,data.y,'forest-wood');scene.add.existing(this);scene.physics.add.existing(this);
    // O tamanho visual e a área física são configurados separadamente. O corpo
    // é imóvel em colisões e não sofre gravidade, mas recebe velocidade no update.
    this.setDisplaySize(120,24).setImmovable(true).setDepth(1);this.body.setSize(96,32);this.body.setAllowGravity(false);
    // data.axis escolhe x ou y; start e end guardam os limites nesse eixo.
    // Math.sign extrai a direção inicial do deslocamento, inclusive quando negativo.
    this.body.setFriction(1,0);this.axis=data.axis;this.start=data[this.axis];this.end=this.start+data.distance;this.speed=data.speed;this.direction=Math.sign(data.distance);
    // play solicita ao Animation Manager a animação registrada por essa chave.
    // setFriction configurado acima influencia o transporte por contato Arcade.
    this.play('platform-operate');
  }
  // Inverte a direção nos limites e aplica velocidade somente no eixo configurado.
  // Executado pela cena durante a atualização. A velocidade resultante é
  // integrada pela física por tempo, sem reposicionar manualmente o corpo.
  update() {
    // O centro do corpo é comparado aos extremos com min/max para aceitar
    // distâncias positivas ou negativas. O ternário aplica velocidade só no eixo ativo.
    const position=this.body.center[this.axis];
    // >= e <= incluem os extremos: ao alcançá-los, direction passa a -1 ou 1.
    // Math.max/min permitem que distance tenha sinal positivo ou negativo.
    if(position>=Math.max(this.start,this.end))this.direction=-1;
    else if(position<=Math.min(this.start,this.end))this.direction=1;
    this.setVelocity(this.axis==='x'?this.direction*this.speed:0,this.axis==='y'?this.direction*this.speed:0);
  }
}

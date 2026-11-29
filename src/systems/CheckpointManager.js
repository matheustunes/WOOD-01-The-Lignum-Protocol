// Gerencia os checkpoints e o retorno após quedas na floresta original.
// Guarda o último ponto alcançado e os marcadores visuais da cena.
export default class CheckpointManager {
  // Inicializa o ponto de retorno e cria as luzes de cada checkpoint do mapa.
  // Recebe a cena, os dados do mapa e o jogador. current guarda o ponto de
  // retorno e index inicia em -1, antes de qualquer checkpoint da lista.
  constructor(scene,level,player) {
    this.scene=scene;this.player=player;this.current={x:level.spawn.x,y:1100};this.index=-1;
    // map cria um novo array a partir dos pontos do mapa. O callback recebe
    // p e seu índice i, desenha poste e luz e retorna uma cópia dos dados com
    // as novas referências; o espalhamento (...) preserva os campos originais.
    this.points=level.checkpoints.map((p,i)=>{
      scene.add.rectangle(p.x,p.y-36,6,72,0x69858a).setDepth(1);
      const light=scene.add.rectangle(p.x+13,p.y-61,28,16,0x54778c).setDepth(2);
      return {...p,light,index:i};
    });
  }
  // Ativa pontos alcançados em solo e trata quedas sem ignorar dano ou morte.
  update() {
    const p=this.player;
    // Um ponto só substitui outro anterior quando o jogador pisa próximo dele.
    // O laço examina cada ponto. Exige índice maior, contato inferior do corpo,
    // distância horizontal menor que 65 e diferença vertical menor que 10 pixels.
    // Só então substitui current e index, acende a luz e mostra a notificação.
    for(const point of this.points)if(point.index>this.index && p.body.blocked.down && Math.abs(p.x-point.x)<65 && Math.abs(p.body.bottom-point.y)<10){
      this.current=point;this.index=point.index;point.light.setFillStyle(0x93edb0);this.scene.notifications.show(`Checkpoint ${this.index+1} salvo`);
    }
    // Ao sair pelo limite inferior, aplica dano e retorna ao checkpoint se ainda estiver vivo.
    // A base abaixo de 1465 indica queda além do limite. takeDamage aplica 15
    // com o parâmetro especial já definido pelo jogador; se não morrer, respawn
    // recebe current. A mensagem depende de o dano ter sido ou não aplicado.
    if(p.body.bottom>1465 && !p.isDead()){
      const damaged=p.takeDamage(15,0,true);
      if(!p.isDead()){p.respawn(this.current);this.scene.notifications.show(damaged?'Queda: retorno ao checkpoint • -15 HP':'Queda: retorno ao checkpoint • escudo absorveu o dano');}
    }
  }
}

/* Coordena terminais, baús e portão na floresta original. A classe encontra o
 * objeto próximo, exibe a indicação contextual e encaminha a interação solicitada. */
import Phaser from 'phaser';
import Terminal from '../entities/Terminal.js';
import ForestGate from '../entities/ForestGate.js';
import {inputDevice} from './WoodInput.js';

// O componente compõe entidades e usa o estado de missões da cena; não altera
// diretamente a quantidade de terminais fora do gerenciador de missões.
export default class ForestInteractions {
  // scene fornece entrada e objetos visuais; level contém coordenadas; player
  // fornece corpo e ações; missions acompanha contribuições e objetivos.
  constructor(scene,level,player,missions) {
    this.scene=scene; this.player=player; this.missions=missions;
    // map cria um Terminal por posição; i+1 gera o índice apresentado a partir
    // de um. Os spreads reúnem terminais, baús da cena e portão em um array.
    this.terminals=level.terminals.map((p,i)=>new Terminal(scene,p.x,p.y,i+1,missions));
    this.gate=new ForestGate(scene,level.gate.x,level.gate.y);
    this.interactives=[...this.terminals,...scene.chests,this.gate];
    // addKey registra E no teclado Phaser. O texto fixo à câmera começa oculto;
    // setOrigin(1,1) ancora o canto inferior direito na posição informada.
    this.key=scene.input.keyboard.addKey('E');
    this.hint=scene.add.text(1256,696,'',{fontFamily:'monospace',fontSize:'13px',color:'#d6f5ed',backgroundColor:'#10272e',padding:{x:8,y:6},wordWrap:{width:310},align:'right'}).setOrigin(1,1).setScrollFactor(0).setDepth(12).setVisible(false);
  }
  // Getter: consulta o progresso restore diretamente na missão compartilhada.
  get count() { return this.missions.get('restore').progress; }
  // Encaminha text ao componente de notificações da cena.
  notify(text) { this.scene.notifications.show(text); }
  // Chamado pela cena durante a atualização; delta é recebido mas não utilizado.
  // JustDown detecta um pressionamento no quadro e a ação unificada cobre controle.
  update(delta) {
    const pressed=Phaser.Input.Keyboard.JustDown(this.key)||this.player.inputActions.just('interact');
    // Se o jogador morreu, não há alvo. Caso contrário, find devolve o primeiro
    // objeto cuja isNear retorna verdadeiro ou undefined quando nenhum satisfaz.
    const nearby=this.player.isDead()?null:this.interactives.find(object=>object.isNear(this.player));
    // Boolean converte o resultado em true/false. O aviso não aparece para o
    // portão nem para um objeto já ativado; ?. evita acessar alvo inexistente.
    this.hint.setVisible(Boolean(nearby && nearby!==this.gate && !nearby.activated));
    const state=nearby===this.gate?this.gate.unlocked:nearby?.activated;
    // O texto vem do próprio objeto. Para Xbox, replace troca um E inicial por B;
    // a comparação evita atualizar o texto quando ele não mudou.
    if(nearby){const prompt=nearby.prompt();const label=inputDevice.current==='xbox'?prompt.replace(/^E\b/,'B'):prompt;if(this.hint.text!==label)this.hint.setText(label);}
    this.lastNearby=nearby;this.lastState=state;
    // Sem alvo ou sem novo pressionamento, termina antes de disparar qualquer ação.
    if(!nearby)return;
    if(!pressed)return;
    // O portão bloqueado só notifica a contagem. Liberado, inicia animação;
    // o callback de open conclui as missões e solicita VictoryScene ao terminar.
    if(nearby===this.gate) {
      if(!this.gate.unlocked) this.notify(`ACESSO BLOQUEADO • REDES ${this.count}/3`);
      else {
        this.player.startInteraction();
        this.gate.open(()=>{
          this.missions.complete('gate');this.missions.complete('forest');
          this.scene.scene.start('VictoryScene', { missionSummary: this.missions.current });
        });
      }
    // Para os demais objetos, impede repetição quando activated é verdadeiro.
    // A interação devolve texto e setProgress reflete a nova contagem no portão.
    } else {
      if(nearby.activated)return;
      this.player.startInteraction();
      this.notify(nearby.interact()); this.gate.setProgress(this.count);
    }
  }
}

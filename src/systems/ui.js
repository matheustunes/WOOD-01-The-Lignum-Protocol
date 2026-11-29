// Estilo base compartilhado; as cenas podem copiá-lo e sobrescrever campos.
export const textStyle = { fontFamily: 'Georgia, serif', color: '#e2eee6', fontSize: '20px' };
import WoodInput from './WoodInput.js';
import {soundEvent} from './AudioManager.js';

// Registra uma entrada de botão por cena e cria os listeners compartilhados de
// teclado e controle apenas uma vez. IntroScene administra sua própria entrada.
function registerNavigation(scene,entry){
  if(scene.sys.settings.key==='IntroScene')return;
  if(!scene.woodNavigation){
    const nav=scene.woodNavigation={entries:[],index:0};
    // O callback ignora repetição e remove entradas cujo hit já não está ativo.
    // O resto (%) faz a seleção circular entre o primeiro e o último botão.
    nav.key=e=>{if(e.repeat)return;nav.entries=nav.entries.filter(item=>item.hit.active);if(!nav.entries.length)return;
      if(['ArrowDown','KeyS'].includes(e.code)){e.preventDefault();nav.index=(nav.index+1)%nav.entries.length;}
      else if(['ArrowUp','KeyW'].includes(e.code)){e.preventDefault();nav.index=(nav.index+nav.entries.length-1)%nav.entries.length;}
      else if(['Enter','Space'].includes(e.code)){e.preventDefault();nav.entries[nav.index]?.action();return;}else return;
      soundEvent(scene,'ui_move',{},'ui');nav.entries.forEach((item,i)=>item.focus(i===nav.index));
    };
    scene.input.keyboard.on('keydown',nav.key);
    // A instância de entrada fornece eventos de controle; update consulta apenas
    // ações recém-pressionadas. shutdown remove os mesmos callbacks registrados.
    const input=new WoodInput(scene);
    nav.pad=()=>{nav.entries=nav.entries.filter(item=>item.hit.active);if(!nav.entries.length)return;
      if(input.just('down'))nav.index=(nav.index+1)%nav.entries.length;
      else if(input.just('up'))nav.index=(nav.index+nav.entries.length-1)%nav.entries.length;
      else if(input.just('confirm')){nav.entries[nav.index]?.action();return;}
      else if(input.just('back')||input.just('pause')){soundEvent(scene,'ui_back',{},'ui');scene.onPadBack?.();return;}else return;
      soundEvent(scene,'ui_move',{},'ui');nav.entries.forEach((item,i)=>item.focus(i===nav.index));};
    scene.events.on('update',nav.pad);
    scene.events.once('shutdown',()=>{scene.input.keyboard.off('keydown',nav.key);scene.events.off('update',nav.pad);scene.woodNavigation=null;});
  }
  // Ao adicionar um botão, filtra entradas antigas, limita o índice e aplica o
  // foco visual à opção correspondente. Cada entry mantém hit, ação e foco.
  const nav=scene.woodNavigation;nav.entries=nav.entries.filter(item=>item.hit.active);nav.index=Math.min(nav.index,nav.entries.length);nav.entries.push(entry);
  nav.entries.forEach((item,i)=>item.focus(i===nav.index));
}

// Cria um botão reutilizável. scene fornece objetos Phaser; x/y são coordenadas,
// label é o texto, action o callback e width define a largura da zona interativa.
// Retorna zona, texto e desenho para que a cena possa ajustá-los ou removê-los.
export function button(scene, x, y, label, action, width = 320) {
  const line=scene.add.graphics();const text=scene.add.text(x,y,label,textStyle).setOrigin(.5);
  const box=scene.add.zone(x,y,width,54).setInteractive({useHandCursor:true});
  // focus recebe booleano e redesenha o indicador somente quando ativo; clear
  // apaga o desenho anterior sem destruir o objeto Graphics.
  const focus=active=>{text.setColor(active?'#dcf8dc':'#c9d2c4');line.clear();if(active){line.lineStyle(2,0x75d9d3,.95).lineBetween(x-width/2+18,y,x-width/2+35,y).lineBetween(x-width/2+35,y,x-width/2+42,y-7);line.fillStyle(0x93eddf).fillCircle(x-width/2+16,y,3);line.lineStyle(1,0x917654,.75).lineBetween(x-width/2+44,y+19,x+width/2-44,y+19);}};
  const activate=()=>{soundEvent(scene,'ui_confirm',{},'ui');action();};const entry={hit:box,text,line,action:activate,focus};
  // O mouse sincroniza o índice da navegação com a entrada sob o ponteiro;
  // pointerdown chama o mesmo callback usado por teclado e controle.
  box.on('pointerover',()=>{if(scene.woodNavigation){const i=scene.woodNavigation.entries.indexOf(entry);if(i>=0)scene.woodNavigation.index=i;scene.woodNavigation.entries.forEach(item=>item.focus(item===entry));}else focus(true);});
  box.on('pointerout',()=>{if(!scene.woodNavigation)focus(false);});box.on('pointerdown',activate);
  registerNavigation(scene,entry);return [box,text,line];
}

// Cria uma camada fixa de resultado. title é obrigatório; subtitle opcional
// adiciona uma linha. O contêiner devolvido permite à cena adicionar conteúdo.
export function resultFrame(scene,title,subtitle=''){
  const layer=scene.add.container(0,0).setScrollFactor(0).setDepth(30);
  const shade=scene.add.rectangle(640,360,1280,720,0x061512,.78);
  const frame=scene.add.graphics();frame.fillStyle(0x12221d,.96).fillRoundedRect(330,205,620,310,12);frame.lineStyle(5,0x76583d,.95).strokeRoundedRect(330,205,620,310,12);frame.lineStyle(1,0x73c5bf,.85).lineBetween(350,263,930,263).lineBetween(350,495,930,495);
  const heading=scene.add.text(640,235,title,{...textStyle,fontSize:'32px',color:'#ebdfbf'}).setOrigin(.5);
  layer.add([shade,frame,heading]);if(subtitle)layer.add(scene.add.text(640,315,subtitle,{...textStyle,fontSize:'18px',color:'#bad8ce'}).setOrigin(.5));return layer;
}

// Desenha fundo para telas de resultado: usa a imagem do menu quando existir
// e acrescenta escurecimento, bordas e textos sobre a área lógica de 1280x720.
export function panelBackground(scene) {
  if(scene.textures.exists('menu-forest-guardian'))scene.add.image(640,360,'menu-forest-guardian').setDisplaySize(1280,720);
  scene.add.rectangle(640, 360, 1280, 720, 0x0b171a,.82);
  const g = scene.add.graphics();
  g.fillStyle(0x3b2b20).fillRect(0,0,24,720).fillRect(1256,0,24,720);
  g.lineStyle(3,0x80603d).lineBetween(25,0,25,720).lineBetween(1255,0,1255,720);
  g.lineStyle(2,0x327581,.8).lineBetween(27,175,80,175).lineBetween(80,175,80,255).lineBetween(1253,465,1200,465).lineBetween(1200,465,1200,385);
  scene.add.text(48, 32, 'W / 01     •     SISTEMA FLORESTAL', { ...textStyle, fontSize: '16px', color: '#93edb0' });
  scene.add.text(48, 674, 'TÓPICOS AVANÇADOS I   /   PROTÓTIPO 0.1', { ...textStyle, fontSize: '14px', color: '#78948b' });
}

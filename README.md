# WOOD-01: The Lignum Protocol

> **A natureza não foi programada para obedecer.**

WOOD-01 é um jogo 2D de ação e plataforma com elementos *run-and-gun*, desenvolvido para navegadores. Em um mundo onde madeira e tecnologia se entrelaçam, o guardião WOOD-01 enfrenta máquinas hostis e a inteligência artificial LIGNUM para proteger a floresta.

O projeto foi desenvolvido para a disciplina **Tópicos Avançados I**, do curso de Tecnologia em Análise e Desenvolvimento de Sistemas do **IFSP — Campus Campos do Jordão**.

![Menu principal de WOOD-01](evidencias/entrega-final/menu-producao.png)

## A campanha

A jornada é dividida em três fases, cada uma com seus próprios cenários, obstáculos, encontros e chefe:

1. **Floresta Cibernética** — raízes, máquinas madeireiras e os primeiros confrontos.
2. **Serraria Mecânica** — uma instalação industrial com serras, prensas e esteiras.
3. **Núcleo da IA** — o caminho até o confronto final com LIGNUM.

Ao longo da campanha, o jogador encontra baús, melhorias e checkpoints. O progresso pode ser salvo e retomado no mesmo navegador.

## Mecânicas

- Movimentação de plataforma com salto duplo, salto na parede, dash e deslize.
- Corte energético com combo de três golpes e disparos de plasma com mira direcional.
- Sobrecarga, melhorias, objetos interativos e obstáculos destrutíveis.
- Encontros com inimigos, armadilhas e chefes.
- Tutorial contextual, controles para teclado e suporte a Gamepad compatível.
- Música, efeitos sonoros e ajustes de volume.

## Jogar no Windows — sem instalar dependências

1. No GitHub, clique em **Code → Download ZIP** e extraia o arquivo por completo.
2. Abra a pasta extraída e dê dois cliques em **INICIAR-WOOD-01.bat**.
3. Mantenha a janela aberta enquanto joga. O navegador abrirá automaticamente; se necessário, acesse o endereço mostrado na janela.

Requisitos: Windows, PowerShell e um navegador moderno com WebGL. Não é necessário instalar Node.js para jogar. Para encerrar, feche a janela do servidor e a aba do navegador.

## Como jogar

### Pré-requisitos

- [Node.js](https://nodejs.org/) **20.19.0 ou superior** e npm.
- Um navegador moderno com JavaScript, WebGL e áudio habilitados.

### Executar em desenvolvimento

No terminal, dentro da pasta do projeto:

```bash
npm ci
npm run dev
```

Abra no navegador o endereço informado pelo Vite. Para criar e visualizar uma versão de produção:

```bash
npm run build
npm run preview
```

O pacote jogável distribuído separadamente inclui um inicializador para Windows e um servidor local em PowerShell; ele não exige Node.js para jogar. A aplicação continua sendo um jogo web executado no navegador.

## Controles

| Ação | Teclado | Controle Xbox |
| --- | --- | --- |
| Mover | A / D ou setas esquerda e direita | Analógico esquerdo ou direcional |
| Pular / pulo duplo | Espaço, W ou seta para cima | A |
| Dash | K ou Shift | RB |
| Deslizar | S | LT + direção |
| Corte energético | J | Y |
| Disparar plasma | L | X |
| Mirar | I | LB |
| Sobrecarga | U | RT |
| Interagir | E | B |
| Pausar | Esc | Menu / Start |

Os comandos também estão disponíveis na opção **Controles** do menu principal. O suporte a Gamepad foi exercitado com entradas simuladas; a compatibilidade com um controle físico específico depende do navegador e do dispositivo utilizado.

## Salvamento

O jogo utiliza o armazenamento local do navegador (`localStorage`) para guardar o progresso da campanha e as preferências. Para recuperar uma partida, utilize o mesmo navegador, perfil, endereço e porta. A limpeza dos dados do site pode apagar o salvamento.

Ao iniciar uma nova campanha quando já existe progresso válido, o jogo solicita confirmação. O salvamento usa checkpoints, não necessariamente a posição exata em que o jogador pausou.

## Versão para R36S

O projeto possui uma adaptação experimental para o portátil R36S, baseada no mesmo jogo web e executada offline por QtWebEngine em ARM64. O trabalho inclui inicializadores para PortMaster, diagnóstico, integração gráfica EGLFS/Mali, mapeamento de controle e recursos otimizados para reduzir o uso de memória. A adaptação mantém a versão de computador independente.

O desenvolvedor confirmou em teste físico que o jogo inicia e funciona no aparelho. O desempenho ainda pode ser aprimorado e a campanha completa não foi validada em todos os dispositivos ou firmwares.

Os arquivos da integração estão em [`ports/r36s`](ports/r36s). Eles são uma **atualização parcial**, não um pacote pronto para instalação: precisam do jogo compilado, do runtime portátil ARM64 com QtWebEngine e de suas licenças. Esses componentes não estão incluídos nessa pasta; portanto, copiá-la sozinha para um cartão não instala o jogo. A configuração já testada utiliza o firmware dArkOSRE, Linux ARM64 e os drivers gráficos do próprio console.

## Documentação acadêmica

O relatório do projeto está disponível nos dois formatos:

- [Ler o Game Design Document (GDD)](WOOD-01_GDD.pdf)
- [Ler o relatório em PDF](WOOD-01_Documentacao_Academica.pdf)
- [Baixar o relatório editável em Word](WOOD-01_Documentacao_Academica.docx)

## Tecnologias

| Tecnologia | Uso no projeto |
| --- | --- |
| JavaScript ES Modules | Organização da lógica e dos componentes |
| Phaser 3 | Cenas, renderização, entrada e física 2D |
| Arcade Physics | Movimento e colisões |
| Vite | Servidor de desenvolvimento e build de produção |
| Web Storage | Persistência local do progresso e das preferências |

## Estrutura do projeto

```text
src/
├── config/       Configurações de jogo, personagem e animações
├── entities/     Personagem, inimigos, chefes e objetos
├── levels/       Dados e posições das fases
├── scenes/       Menus, campanha e demais cenas Phaser
├── systems/      Entrada, combate, áudio, salvamento e interface
└── styles/       Estilos da página
public/assets/    Imagens e arquivos de áudio
tests/            Testes e verificações do projeto
```

## Arte, áudio e créditos

Os recursos visuais combinam imagens produzidas para o projeto, incluindo recursos gerados com auxílio de inteligência artificial, e elementos procedurais. As trilhas e os efeitos foram criados por síntese procedural para WOOD-01. A origem e as condições conhecidas dos recursos estão registradas na documentação do projeto, incluindo [áudio](docs/AUDIO.md) e [recursos artísticos](docs/etapa17-2-recursos.md).

As licenças das dependências de terceiros devem ser preservadas na distribuição. A licença de distribuição dos recursos originais do projeto depende de definição pelo responsável.

## Autor

**Matheus de Jesus Antunes**  
Tecnologia em Análise e Desenvolvimento de Sistemas  
IFSP — Campus Campos do Jordão · 2026

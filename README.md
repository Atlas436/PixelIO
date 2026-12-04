# Pixel.OI

Sistema operacional fictício em pixel art, executado inteiramente no navegador. Primeira etapa: apresentação, boot simulado, desktop, menu com dez aplicativos e gerenciador reutilizável de janelas. Agora inclui Paciência Spider com três dificuldades e os aplicativos Música, Notas, Arquivos, Galeria, Terminal, Sobre e Pixel Studio. Não há servidor de aplicação, autenticação, Supabase ou IA generativa nesta etapa.

## Executar localmente

Na pasta do projeto, execute `python3 -m http.server 8080` e abra http://localhost:8080. Não há dependências de produção ou compilação. Use um servidor estático porque os scripts são módulos JavaScript.

## Estrutura

```text
PixelIO/
├── index.html          # Entrada do site
├── css/                # Estilos da interface e dos apps
├── js/
│   ├── main.js         # Inicialização e encerramento
│   ├── apps/           # Telas e comportamento de cada aplicativo
│   ├── system/         # Desktop, janelas, barra e catálogo de apps
│   └── shared/         # Regras, armazenamento e recursos reutilizados
├── assets/
│   ├── botoes/         # Botões originais: normal, hover e pressionado
│   ├── icones/         # Ícones dos aplicativos
│   ├── baralho/        # Cartas e verso da Spider
│   ├── fundos/         # Papel de parede
│   ├── cursor/         # Ponteiro personalizado
│   └── interface/      # Outras artes da interface
├── tests/
│   ├── unit/           # Regras, validações e modelos
│   └── browser/        # Fluxos da interface com Playwright
├── scripts/            # Verificação do código
├── docs/               # Ideias e documentação complementar
└── .github/workflows/  # Publicação no GitHub Pages
```

Os comandos npm são executados na raiz do repositório. A organização é dos arquivos de desenvolvimento: as pastas virtuais do app Arquivos e os bancos locais mantêm os mesmos nomes e dados. O site continua estático, sem compilação.

## Recursos visuais

Os PNGs foram copiados das pastas BotõesBase, BotõesAdicionais e Tela de Fundo fornecidas pelo autor. Os nomes originais foram preservados, incluindo `.png.png` e nomes com `(2)`. O papel de parede é `Pixel Sunset Night Sky.png`.

Os controles usam as imagens normal, hover e pressed existentes. Ícones auxiliares brancos usam máscaras CSS com o PNG original para receber a cor oficial. Ampliamos os botões pixel art com `image-rendering: pixelated`.

Paciência usa o verso das cartas como ícone no desktop e no menu de aplicativos. Configurações usa a engrenagem autoral. Arquivos, Música, Terminal, Notas, Assistente IA, Galeria e Sobre usam os sete PNGs originais fornecidos na pasta `icones` do Drive. Pixel Studio usa a arte criada para o projeto; o editor de pixel art já está implementado. Os recortes visuais respeitam a proporção e retiram as margens transparentes por CSS, sem alterar os arquivos originais. O botão de restaurar reutiliza o PNG de maximizar, com rótulo acessível atualizado. As cartas de espadas da pasta Baralho foram importadas com autorização para a Spider. O verso `verso-pixel-oi.png` foi criado para este jogo. Os PNGs originais foram preservados; um recorte por CSS remove somente as margens transparentes na exibição. Falta o 9 de espadas no material fornecido: por enquanto ele é representado por uma carta tipográfica provisória “9 ♠”. Copas, ouros e paus também foram importados para os modos médio e difícil. Os nomes e bytes dos recursos originais foram mantidos.

Paleta: fundo `#1F1833`, normal `#94D2D4`, hover `#63C2C9`, pressed `#4C93AD`. Relógio, idioma e notificações usam a cor normal. `POR` indica o idioma da interface, sem seletor de tradução nesta etapa.

## Usar

Clique em Iniciar Pixel.OI e aguarde a simulação visual do boot. No desktop, um clique abre o aplicativo. Enter ou Espaço abre o atalho focado; em telas de toque, um toque abre. O menu também abre todos os aplicativos com um clique.

Arraste uma janela pela barra de título. Os controles têm área de 44 px, preservando os PNGs originais. Use-os para minimizar, maximizar/restaurar e fechar; duplo clique no título também maximiza/restaura. A barra de tarefas restaura janelas minimizadas e alterna o foco; clicar no aplicativo ativo o minimiza. Janelas são mantidas na área visível, inclusive ao redimensionar a tela.

Os painéis fecham com Escape ou clique fora. Energia → Encerrar Pixel.OI retorna à apresentação e fecha as janelas. O relógio segue o horário local do navegador. O volume controla os arquivos locais do Música; não altera o volume do computador nem dos players externos. Paciência abre a Spider; Música oferece players e arquivos locais; Notas, Arquivos e Galeria compartilham documentos locais; Configurações contém as preferências da barra. Terminal executa os comandos Pixel e Sobre apresenta o projeto. Assistente IA funciona como guia local do Pixel.OI. Pixel Studio permite criar pixel art e exportar PNG.

## Notas e Arquivos

Os dois aplicativos usam IndexedDB, um armazenamento local do navegador. Não há servidor, conta ou envio de arquivos. Os dados permanecem após fechar as janelas, encerrar o Pixel.OI e recarregar o site no mesmo navegador/perfil. Limpar os dados do site ou trocar de navegador não leva esses documentos junto; baixe cópias do que quiser guardar fora do Pixel.OI.

### Notas

- **Nova nota** cria um documento. Edite título e conteúdo; as alterações são salvas automaticamente após uma curta pausa na digitação.
- **Salvar agora** grava imediatamente. A mensagem de salvamento só confirma depois da conclusão da gravação.
- A busca considera título e conteúdo, sem diferenciar maiúsculas e acentos.
- **Exportar .txt** cria uma cópia UTF-8 em **Arquivos**. O arquivo exportado é uma fotografia do conteúdo daquele momento; novas exportações criam outras cópias e não sobrescrevem as anteriores. Podem existir cópias com o mesmo nome, identificadas separadamente.
- **Imagem do PC** anexa uma ou mais imagens ao fim da nota; **Imagem da Galeria** permite escolher uma imagem já importada. Cada anexo é uma cópia independente, salva junto da nota. Remover um anexo pede confirmação e não apaga o original da Galeria.
- Cada imagem tem uma **Legenda** com salvamento automático e botões **Subir imagem** / **Descer imagem**. A ordem e as legendas permanecem após reabrir a nota e são incluídas na exportação HTML.
- **Exportar com imagens** cria em Arquivos um HTML independente com texto e imagens embutidas, que pode ser baixado e aberto no navegador sem conexão. O texto é escapado e não executa HTML fornecido na nota. A exportação `.txt` contém somente o texto. Também é possível baixar cada imagem da nota separadamente.
- **Abrir Arquivos** leva ao outro aplicativo para consultar ou baixar as exportações.
- **Excluir nota** pede confirmação e mantém os arquivos já exportados.

Fechar a janela ou trocar de nota força a gravação pendente. Se o navegador negar a gravação, o app mostra o erro e mantém o rascunho na sessão para recuperar ao reabrir a janela. Um aviso de saída protege rascunhos ainda não gravados; não trate a mensagem de erro como salvamento concluído.

### Arquivos

- Mostra as notas exportadas e os arquivos escolhidos em **Importar arquivos**. Não acessa automaticamente pastas ou downloads do computador.
- **Nova pasta** cria pastas e subpastas. Abra com duplo clique ou **Abrir pasta**; use **Voltar** ou o caminho acima da lista para navegar.
- **Mover** leva o item selecionado para outra pasta, preservando seu conteúdo. Não permite mover uma pasta para dentro dela mesma ou de suas subpastas.
- Marque as caixinhas para selecionar vários arquivos/pastas e use **Mover selecionados**. **Selecionar visíveis** respeita a busca; **Limpar seleção** desmarca tudo. A seleção permanece ao filtrar e é limpa ao navegar para outra pasta. Um conflito cancela todo o lote sem mover itens parcialmente; os destinos que ficam dentro de uma pasta selecionada não são oferecidos.
- Importações entram na pasta aberta; exportações do Notas entram na raiz. A busca mostra itens da pasta atual. Os arquivos anteriores continuam na raiz.
- Pastas podem ser renomeadas e só podem ser excluídas quando estiverem vazias. A organização permanece salva no mesmo navegador.
- Busca pelo nome; permite renomear, excluir com confirmação e **Baixar no computador**.
- Textos de até 1 MB são exibidos como texto puro. HTML e JavaScript importados não são executados. Imagens PNG, JPEG, GIF, WebP, BMP e AVIF podem ser visualizadas.
- Outros formatos e textos maiores podem ser baixados para abrir em outro aplicativo.
- **Abrir cópia no Notas** transforma um texto em uma nova nota editável. O arquivo original continua intacto; para levar alterações de volta a Arquivos, exporte novamente.
- Excluir um arquivo remove somente a cópia do Pixel.OI; não exclui a nota original nem arquivos no computador.

A lista acompanha importações/exportações enquanto os aplicativos estão abertos. As imagens de prévia e os downloads usam URLs temporárias liberadas após o uso.

### Galeria

- **Importar imagens do PC** adiciona imagens PNG, JPEG, GIF, WebP, BMP ou AVIF, até 20 MB por imagem. A importação valida se o navegador consegue decodificá-las; SVG não é aceito.
- Mostra as imagens de todas as pastas de Arquivos em uma grade com busca por nome. As importações da Galeria ficam na raiz de Arquivos; mover ou renomear por lá atualiza a Galeria.
- Selecione uma miniatura para ampliar e **Baixar imagem no PC**. O download preserva os bytes do arquivo original.
- Os botões de baixar e excluir ficam fixos no painel de prévia, inclusive no celular. Somente o conteúdo da imagem rola.
- **Excluir imagem** pede confirmação e remove o item compartilhado com Arquivos. Cópias inseridas em notas e arquivos já baixados continuam intactos.
- As imagens ficam no mesmo navegador/perfil, sem envio à rede. Limpar os dados do site também apaga a Galeria e as imagens das notas; mantenha cópias no computador.

## Música

Abra Música no desktop ou no menu. Não exige conta do Pixel.OI, servidor ou chave de API.

- **Meus arquivos:** adicione um ou mais áudios locais (MP3, WAV, OGG e outros formatos suportados pelo navegador). Há fila, reproduzir/pausar, anterior/próxima faixa, posição da música e download de uma cópia do arquivo original. Um formato não suportado mostra uma mensagem de erro. Ao terminar uma faixa, a próxima toca automaticamente; a última encerra a fila.
- **YouTube:** cole um link HTTPS de vídeo, Shorts, transmissão ou playlist e clique em Abrir player. O vídeo usa o player oficial incorporado; há um link para abrir diretamente no YouTube.
- **Spotify:** cole um link HTTPS de música, álbum, playlist ou podcast de `open.spotify.com`. O conteúdo usa o player oficial, também com link para abrir no serviço.

Os arquivos locais não são enviados à rede. Ficam apenas na janela atual; ao fechar Música ou encerrar o Pixel.OI, o áudio para e as URLs temporárias são liberadas. Minimizar permite continuar ouvindo e mostra o mini player. Trocar de aba dentro do Música não interrompe o conteúdo atual: o mini player acompanha a origem ativa. Iniciar outra faixa ou abrir outro link substitui a reprodução anterior. Ao reabrir a janela depois de fechá-la, adicione novamente os arquivos.

O mini player aparece ao minimizar Música, focar outra janela ou consultar outra aba do aplicativo. Ele mostra o conteúdo atual e oferece reproduzir/pausar, ações de faixa quando disponíveis e **Abrir Música** para restaurar a janela. Nos conteúdos externos, o mesmo iframe permanece vivo; apenas a posição muda. O vídeo do YouTube continua visível no mini player, sem esconder ou separar seu áudio.

A API Media Session registra título, estado real de reprodução e comandos compatíveis (reproduzir, pausar, posição e faixas). Navegadores e sistemas compatíveis podem exibir esses comandos na central de mídia, tela de bloqueio ou teclas multimídia. A interface exata e a disponibilidade dependem do navegador, sistema e provedor. Não há tentativa de contornar bloqueios de reprodução em segundo plano.

Os SDKs oficiais do YouTube e Spotify são carregados somente ao abrir um link. Se a API não carregar, o player oficial continua disponível, com o link para abrir o serviço. Os controles externos ficam indisponíveis em vez de simular reprodução. Spotify pode exigir login ou restringir ações de acordo com o conteúdo/conta.

O volume da barra controla os arquivos locais. YouTube e Spotify possuem controles próprios, com disponibilidade, login e eventuais limitações de reprodução determinados pelos serviços. Não há conversão ou download de áudio desses serviços: a opção de baixar serve apenas aos arquivos locais adicionados pelo usuário.

A verificação automatizada reproduz WAV real e testa os controles, volume, fila, download local e liberação dos recursos. Os iframes e SDKs externos são simulados nos testes para verificar seus links, comandos e ciclo de vida; isso não comprova a disponibilidade de cada conteúdo nos serviços reais. `tests/browser/media-browser-test.cjs` verifica o mini player, Media Session com WAV real, estados/comandos das APIs simuladas, permanência do iframe, restauração e limpeza. Consulte [YouTube IFrame API](https://developers.google.com/youtube/iframe_api_reference) e [Spotify IFrame API](https://developer.spotify.com/documentation/embeds/references/iframe-api).

## Configurações e barra de tarefas

Abra Configurações pela engrenagem no desktop ou no menu e ative **Ocultar automaticamente**. A opção fica desligada inicialmente e é salva no navegador. Se o armazenamento estiver bloqueado, ela funciona durante a sessão e a interface informa que não foi salva.

- Leve o mouse até a borda inferior para mostrar a barra. Ela se recolhe após sair, com uma pequena tolerância para evitar movimentos acidentais.
- No toque, use a alça inferior. Pelo teclado, **Alt + T** leva o foco à barra.
- A barra fica visível enquanto houver foco em seus controles ou um de seus menus estiver aberto.
- Quando oculta, as janelas usam o espaço liberado. Desligar a opção restaura a área reservada da barra.
- Avisos internos de aplicativos revelam a barra por cinco segundos e mostram indicadores de mensagens não lidas, sem roubar o foco. O sino abre a lista; consultar a lista marca os avisos como lidos.
- A vitória da Spider gera uma notificação. As notificações são internas ao Pixel.OI e ficam somente na sessão; não usam avisos do sistema operacional.

## Paciência Spider — dificuldades

Abra Paciência pelo desktop ou pelo menu e escolha a dificuldade no início:

- **Fácil — 1 naipe:** espadas, oito cópias de cada valor.
- **Médio — 2 naipes:** espadas e copas, quatro cópias de cada valor por naipe.
- **Difícil — 4 naipes:** espadas, copas, ouros e paus, duas cópias de cada valor por naipe.

Todos os modos têm 104 cartas: dez colunas com 54 cartas e um monte com 50, dividido em cinco distribuições. As primeiras quatro colunas recebem seis cartas e as demais cinco; somente a última carta de cada coluna começa descoberta.

- Arraste uma carta livre ou uma sequência decrescente **do mesmo naipe** para uma carta imediatamente maior, ou para uma coluna vazia. O naipe do destino pode ser diferente, mas isso não forma uma sequência que possa ser movida em conjunto. O arraste acompanha o ponteiro com todas as cartas da sequência e anima o encaixe; um destino inválido devolve as cartas sem consumir uma jogada. Escape cancela o arraste. Também pode selecionar com clique/toque e clicar/tocar no destino.
- Pelo teclado, Enter/Espaço seleciona uma carta. Use Tab para chegar ao botão numerado da coluna de destino e Enter/Espaço para mover. Escape cancela a seleção.
- Cada sequência completa de Rei a Ás **do mesmo naipe** é retirada automaticamente; oito sequências vencem a partida. As cartas liberadas viram automaticamente.
- Distribuir coloca uma carta em cada coluna. Nenhuma coluna pode estar vazia. O monte não é reciclado.
- Desfazer restaura toda a ação anterior, incluindo distribuições, cartas viradas e sequências retiradas. Dica sugere uma transferência útil; não garante que a partida tenha solução.
- A pontuação começa em 500, perde um ponto por jogada/distribuição e ganha 100 por sequência completa. Desfazer restaura a pontuação anterior.
- Novo jogo pede confirmação e mantém a dificuldade atual. **Início** volta à escolha de dificuldade sem perder a partida. **Continuar partida** retoma o jogo; escolher outra dificuldade só substitui a partida após confirmação. A partida é salva automaticamente em IndexedDB, neste navegador/perfil, após cada jogada, distribuição, desfazer e nova partida. Ao voltar ao site, use **Continuar partida**. Até 100 jogadas para desfazer são preservadas no salvamento. Espere a confirmação **Partida salva neste navegador** antes de sair; **Salvar partida** permite tentar novamente se houver falha. Se o armazenamento estiver bloqueado, o jogo continua na sessão e mostra o erro. Limpar os dados do site, usar outro navegador/perfil ou encerrar uma sessão privada pode apagar o progresso.
- Em telas pequenas, role a mesa horizontalmente para acessar as dez colunas. Também é possível maximizar a janela.

O verso é o mesmo nos três modos. Rótulos de cartas, dicas e sequências concluídas identificam o naipe correspondente. O menu inicial é exibido ao reabrir a janela e oferece continuar a partida da sessão.

## Publicar e atualizar

A `main` reúne a base do Pixel.OI e a Spider com as três dificuldades. As branches `implementacao-inicial` e `jogo-spider` foram preservadas como histórico do desenvolvimento.

Para publicar sem build:

1. Abra **Settings → Pages** no GitHub.
2. Mantenha **Deploy from a branch** como origem.
3. Selecione **main** e **/(root)**, depois clique em **Save**.
4. Aguarde o processo **pages build and deployment** terminar em Actions.
5. Abra https://atlas436.github.io/PixelIO/.

As próximas atualizações publicam automaticamente quando forem integradas na `main`. Desenvolva cada novo aplicativo numa branch criada a partir da `main`, teste e faça o merge quando estiver pronto.

O workflow `.github/workflows/pages.yml` é uma alternativa de publicação manual: para usá-lo, selecione GitHub Actions como origem do Pages e execute **Publicar Pixel.OI → Run workflow** na branch `main`. Ele não roda automaticamente para não interferir na publicação direta por branch.

Os caminhos são relativos e funcionam sob `/PixelIO/` sem configuração de base de build. A alteração da origem do Pages deve ser feita nas configurações; criar a `main` não muda essa origem automaticamente.

## Verificação

`npm run check` verifica a sintaxe de todos os módulos, sem instalar dependências. Para o teste funcional, execute `npm ci` e `npx playwright install chromium`, deixe o servidor local aberto em outro terminal e execute `npm test`. Se o Chromium estiver em `/usr/bin/chromium`, ele será usado automaticamente; para outro caminho, defina `CHROMIUM_PATH`. Para outro endereço local, defina `PIXEL_URL`.

`tests/browser/taskbar-browser-test.cjs` verifica ocultação por mouse, toque e teclado, menus, notificações, preservação do foco, persistência, armazenamento bloqueado e a área útil das janelas.

O teste `tests/browser/smoke-test.cjs` cobre apresentação e boot, seleção, abertura dos dez apps, prevenção de duplicatas, foco, arraste, minimizar/restaurar, maximizar/restaurar, fechar, menus, notificações, volume, imagens, tela de 360×640, encerramento e reinício. Playwright é dependência apenas de desenvolvimento.

`npm run test:spider` executa os 20 testes de regras sem dependências externas. `npm test` executa também o teste do desktop e `tests/browser/spider-browser-test.cjs`, com distribuição/desfazer, movimentação por clique, arraste e teclado, dicas, confirmação, preservação da sessão, vitória, imagens, toque, escolha das três dificuldades e cancelamento da troca de modo. Os testes usam um servidor estático aberto em http://localhost:8080. O baralho permanece com 104 cartas após jogadas, distribuições e desfazer, verificado em partidas com embaralhamentos determinísticos. Não há etapa de build porque o navegador recebe HTML, CSS e JavaScript diretamente. Publicação remota depende de ativar GitHub Pages nas configurações do repositório.

Os testes `tests/unit/music-links-test.mjs` e `tests/browser/music-browser-test.cjs` cobrem URLs aceitas/rejeitadas, ícones, reprodução WAV real, fila, pausa, posição, volume, minimizar, download local, troca de players, fechamento e encerramento, incluindo tela pequena. `npm run test:music` executa somente essas verificações (servidor local aberto).

`npm run test:documents` executa os testes de nomes/busca e a integração real em IndexedDB no Chromium: autosave, busca, exportação Notas→Arquivos, cópias independentes, renomear, download UTF-8, abertura no Notas, confirmações, fechamento com edição pendente, importação segura, imagens, persistência após recarregar, tela pequena e erro de armazenamento. O servidor local deve estar aberto.

`npm run test:folders` verifica criação, navegação, subpastas, movimentação, preservação de arquivos antigos, persistência, exclusão de pastas vazias e recusa de destinos inválidos, incluindo tela pequena no Chromium.

`npm run test:images` verifica importação e validação da Galeria, download com bytes originais, anexos em notas, persistência, cópias independentes, remoção confirmada, exportação HTML com imagens embutidas e texto escapado, compatibilidade com TXT e tela pequena.

Esses testes também verificam legendas, reordenação persistente e ações visíveis da Galeria. `test:folders` inclui `tests/browser/bulk-files-browser-test.cjs`, com seleção múltipla, busca, preservação dos bytes e cancelamento atômico em conflitos de nome ou ciclos.

`npm run test:windows` verifica abertura com um clique nos dez apps, fechamento pelos cantos dos controles, Enter/Espaço, toque, salvamento de notas ao fechar e encerramento mesmo quando a limpeza de um app falha. Os testes existentes do desktop e dos apps usam a abertura por clique.

## Terminal e Sobre

O Terminal usa a linguagem Pixel para controlar os aplicativos da interface:

| Comando | Ação |
| --- | --- |
| `pixel ajuda` | Mostra os códigos e exemplos. |
| `pixel abrir <app>` | Abre ou restaura um aplicativo sem duplicar janelas. Exemplo: `pixel abrir musica`. |
| `pixel listar` | Lista os dez aplicativos disponíveis. |
| `pixel versao` | Mostra a versão pública do projeto. |
| `pixel limpar` | Limpa a saída do Terminal. |
| `pixel sobre` | Abre a apresentação do projeto. |

Os comandos aceitam maiúsculas, espaços extras e nomes sem acento; `pixel abrir "Pixel Studio"` também funciona. Enter ou o botão autoral executa. Setas ↑ e ↓ navegam pelo histórico da sessão, preservando o texto ainda não enviado. O histórico guarda até 100 comandos e a saída até 150 entradas; fechar a janela limpa essa sessão. A entrada é tratada como texto e não é executada como JavaScript ou comando do computador.

O Sobre contém Julia, Lais e Geovanna, a ideia do projeto, a inspiração nos desktops antigos e no Windows96, a tabela dos comandos e o link do repositório. O artigo completo está no Sobre, com opções de leitura e download de `docs/artigo/RESUMO.pdf`. A versão e a lista de comandos são compartilhadas entre os dois apps em `js/shared/project-info.js`; `js/system/app-catalog.js` centraliza os aplicativos e `js/shared/pixel-language.js` interpreta os comandos.

`npm run test:terminal` verifica interpretação, aliases, entradas inválidas, versão consistente com package.json e a integração no Chromium: ajuda, histórico, abrir/restaurar, foco, limpeza, conteúdo do Sobre, texto seguro e tela pequena. Requer o servidor local na porta 8080.

## Guia do Pixel.OI (Assistente IA)

O ícone de Assistente IA (ou `pixel abrir guia` no Terminal) abre um guia específico da interface, com respostas preparadas e busca por assunto. Não usa API, não envia perguntas à rede e não lê notas, arquivos ou conteúdo dos outros aplicativos. O histórico existe apenas na janela atual, com limite de 60 mensagens; **Limpar conversa** reinicia a conversa e fechar o app descarta o histórico.

- Perguntas sugeridas para começar e respostas sobre Notas, Arquivos, Galeria, Música, Spider, Configurações, Terminal, janelas e o projeto.
- Dúvidas comuns: onde ficam os documentos, exportar notas, importar/excluir imagens, criar pastas, áudio, barra de tarefas e comandos Pixel.
- Apresentação de Julia, Lais e Geovanna, inspiração, versão e artigo completo com PDF.
- Atalhos nas respostas abrem ou restauram os aplicativos apenas quando clicados, sem duplicar janelas.
- **Dicas** usa somente o identificador do último app usado, inclusive quando minimizado; é atualizado ao trocar de app e limpo ao encerrar o sistema. Não inspeciona documentos. O guia remove seu listener ao fechar.
- Assuntos desconhecidos recebem uma explicação dos limites e perguntas alternativas. O guia explica o editor Pixel Studio; o guia não afirma converter músicas externas nem recuperar dados apagados.

`js/shared/guide-knowledge.js` contém o conteúdo e a busca por assunto, e `js/apps/guide.js` monta a conversa com texto seguro. `npm run test:guide` verifica perguntas, contexto, limites, atalhos, texto seguro, ausência de requisições de dados, limpeza da sessão e layout no celular. O teste usa o servidor local; `PIXEL_URL` permite escolher outra porta.

## Tamanho e encaixe das janelas

Arraste qualquer borda ou canto para ajustar largura e altura. O tamanho mínimo é 320 × 240 px, limitado à área disponível. O menu **Organizar** no topo da janela reutiliza o PNG autoral de menu e oferece encaixe à esquerda/direita, maximizar e restaurar o tamanho livre.

| Atalho | Ação na janela ativa |
| --- | --- |
| Alt + Shift + ← | Encaixar à esquerda |
| Alt + Shift + → | Encaixar à direita |
| Alt + Shift + ↑ | Maximizar |
| Alt + Shift + ↓ | Voltar ao tamanho livre |

Win + setas também é aceito quando o sistema repassa o evento ao navegador, exceto em plataformas Apple, onde esse modificador já é usado para editar texto. O Windows pode reservar esses atalhos; use Alt + Shift + setas ou o menu nesses casos. Setas sem modificadores continuam editando texto e operando os apps normalmente.

Cada encaixe ocupa metade da área útil acima da barra. Use o atalho em cada um dos dois apps para deixá-los lado a lado. O tamanho livre anterior é preservado ao encaixar ou maximizar. Maximizar uma janela encaixada e usar o botão Restaurar retorna ao encaixe; **Restaurar tamanho** ou Alt + Shift + ↓ retorna ao tamanho livre. Arrastar uma janela encaixada pelo título também a solta.

O menu desativa o encaixe com área menor que 640 px. Uma janela que já estava encaixada ocupa a área inteira ao reduzir a tela e volta à metade ao ampliá-la. Os apps adaptam seus painéis à largura da própria janela. O conteúdo, a posição de reprodução e as edições são preservados, pois a janela não é recriada.

`npm run test:layout` cobre geometria, limites, metades sem lacunas, redimensionamento por cantos, atalhos, duas janelas, restauração de tamanho, conteúdo preservado, menu, minimizar/restaurar, mudança de viewport e toque.

## Verificação do código

`npm run check` usa `scripts/check-js.mjs` para verificar a sintaxe de todos os módulos em `js/`, incluindo arquivos novos automaticamente. `npm test` executa as verificações de regras e integração dos aplicativos. O servidor estático deve estar aberto; use `PIXEL_URL` para testar em outra porta.

O salvamento da Spider usa `js/shared/spider-storage.js`, no banco local `pixel-oi-spider`, separado do banco de documentos para não exigir migração dos arquivos existentes. O carregamento valida o baralho completo e o histórico antes de restaurá-los. Um registro inválido é informado sem impedir uma nova partida. As gravações são sequenciais, e sair com alterações ainda não gravadas pode mostrar o aviso nativo do navegador.

`npm run test:spider-storage` verifica recuperação após recarregar, três dificuldades, desfazer persistido, histórico limitado, cópia independente, validação de dados, troca de modo, cancelamento, notas existentes e armazenamento bloqueado.

## Pixel Studio

Editor de pixel art com tela transparente de **16 × 16, 32 × 32 ou 64 × 64** pixels. Escolha o tamanho da próxima tela e use **Novo desenho**; criar a próxima tela pede confirmação. **Meus projetos** mantém vários desenhos editáveis neste navegador. Criar uma tela nova guarda a anterior na biblioteca.

- **Lápis**, **Borracha** e **Preencher**, paleta nas cores do projeto e seletor de cor.
- Arraste para desenhar sem lacunas; cada traço vira uma ação. **Desfazer/Refazer** mantém até 60 ações enquanto a janela está aberta. **Limpar desenho** pede confirmação e pode ser desfeito.
- Zoom de 4× a 24×, grade opcional e indicação do pixel selecionado. A grade, o cursor e o fundo quadriculado são apenas do editor e não aparecem no PNG.
- **Salvar agora** grava o desenho editável. Alterações são salvas automaticamente em IndexedDB (`pixel-oi-studio`), sem alterar os bancos de notas, arquivos ou Spider. Após recarregar, a arte volta com nome e tamanho; o histórico de desfazer é da janela atual.
- **Salvar na Galeria** cria uma nova cópia PNG na Galeria e em Arquivos. Editar o desenho não modifica as cópias anteriores. **Baixar PNG** exporta diretamente para o computador.
- Exportação no tamanho original ou ampliada 4×/8×, preservando transparência e pixels nítidos. O PNG exportado é a imagem final; não inclui o histórico de edição.
- No teclado: **P** lápis, **B** borracha, **F** preenchimento, **Ctrl/Cmd + Z** desfazer, **Ctrl/Cmd + Shift + Z** ou **Ctrl + Y** refazer, **Ctrl/Cmd + S** salvar. Foque a tela, mova com as setas e pinte com Espaço. Atalhos de edição de texto continuam funcionando nos campos.

Espere a mensagem **Desenho salvo neste navegador** antes de sair. Se o armazenamento falhar, a arte permanece na sessão e é possível tentar salvar novamente ou baixar o PNG. Fechar a janela força o salvamento pendente. Limpar os dados do site ou trocar de navegador/perfil não leva o desenho junto.

`js/apps/studio.js` contém a interface, `js/shared/studio-model.js` as operações de desenho e `js/shared/studio-storage.js` a persistência. `npm run test:studio` verifica traços, preenchimento, transparência do PNG, desfazer/refazer, teclado, persistência, Galeria, confirmações, toque e armazenamento bloqueado.

## Melhorias dos aplicativos

### Backup geral

Em **Configurações → Backup dos dados locais**, **Exportar backup** baixa um JSON com notas e anexos, arquivos e pastas, lixeira, projetos editáveis do Studio, a partida Spider, links de música e preferência de ocultação da barra. Não inclui os áudios temporários do Música: eles continuam sendo arquivos do computador. O backup não é criptografado nem enviado a um servidor; guarde-o com cuidado.

**Restaurar backup** valida o formato, a integridade SHA-256, os anexos, os projetos e a estrutura de pastas antes de mostrar um resumo. A confirmação fecha os apps e finaliza as gravações pendentes. Notas são adicionadas como cópias; arquivos entram numa pasta nova **Backup restaurado…**, com hierarquia e lixeira preservadas. Projetos entram em Meus projetos e links são mesclados sem repetir a mesma URL/serviço. A opção marcada permite substituir também a partida Spider e o desenho atual quando estiverem no backup; desmarque-a para mantê-los. As artes anteriores do Studio permanecem na biblioteca. Após sucesso, use **Recarregar Pixel.OI**.

As operações são atômicas dentro de cada banco e possuem desfazimento entre bancos caso uma etapa falhe. A interface informa se não conseguir reverter alguma etapa. Evite editar os dados em outra aba durante a restauração. O limite é 100 MB de arquivos/anexos e 150 MB para o JSON final. Não edite o conteúdo do arquivo: alterações invalidam a verificação de integridade. Ela detecta corrupção acidental, não autentica a origem do backup.

### Lixeira de Arquivos e Galeria

Excluir um arquivo, imagem ou pasta vazia envia o item à **Lixeira**, compartilhada entre os dois apps. **Restaurar** devolve à pasta original; se ela não existir, o item volta à raiz. Conflitos de nomes de pastas são informados. **Excluir definitivamente** pede confirmação e não pode ser desfeito. Notas e cópias baixadas não são apagadas junto; a exclusão de uma nota continua sendo permanente, mediante confirmação própria.

### Projetos e importação no Studio

**Meus projetos** lista desenhos editáveis salvos. Trocar de projeto finaliza o salvamento atual; se ele falhar, a troca é bloqueada para preservar o rascunho. O desenho único das versões anteriores é incorporado à biblioteca sem migração de banco. **Importar PNG** cria um novo projeto, sem apagar os outros, e preserva transparência inclusive parcial. PNGs quadrados de 16/32/64 mantêm o tamanho; os demais são ajustados à opção de Nova tela, centralizados e sem suavização. Limites: 20 MB, 16 milhões de pixels e lados de até 8192 pixels. O histórico de desfazer continua sendo da janela atual.

### Links no Música e formatação nas Notas

Nas abas **YouTube** e **Spotify**, informe um link e um nome opcional, depois use **Guardar link**. Os favoritos ficam neste navegador mesmo após fechar o app; abrir um item usa o player oficial e remover apaga somente o favorito. Até 500 links podem ser guardados. A lista não baixa áudio e nunca começa a tocar sozinha ao abrir o app.

Em Notas, **Negrito**, **Título do texto** e **Lista** aplicam marcações simples ao texto selecionado ou à linha atual. **Visualizar nota** alterna a prévia formatada. O texto continua editável como texto puro; `.txt` mantém as marcações, e **Exportar com imagens** cria HTML com títulos, listas e negrito. HTML digitado na nota é escapado, não executado.

`npm run test:improvements` cobre a formatação segura, recuperação pela lixeira, biblioteca e importação com alpha, favoritos persistidos, exportação e restauração em outro perfil preservando dados anteriores, rejeição de arquivos inválidos, restauração sem substituir os atuais e reversão de uma falha simulada no segundo banco.

### Acessibilidade, espaço e primeiros passos

Em **Configurações → Acessibilidade**, escolha texto padrão, maior ou muito maior, alto contraste e redução de animações. Os textos da interface usam unidades relativas, preservando o tamanho original na opção padrão; a grade e os pixels do Studio continuam intactos. A preferência de movimento reduzido do sistema também é respeitada. As opções são persistidas localmente e incluídas nos novos backups; backups anteriores continuam aceitos. Se o navegador bloquear o salvamento, a preferência funciona durante a sessão e a interface avisa.

**Armazenamento neste navegador** mostra `navigator.storage.estimate()`: uso e cota estimados para a origem do site, incluindo IndexedDB e eventuais caches. Não corresponde ao espaço livre do computador. A consulta é atualizada ao abrir, a cada 15 segundos enquanto Configurações estiver aberta e pelo botão Atualizar. A partir de 80% da cota, o painel recomenda exportar um backup e revisar a Lixeira. Uma verificação na entrada e a cada minuto também gera uma notificação por sessão, sem interromper o usuário. Navegadores sem estimativa ou com falha mostram uma mensagem, sem bloquear os apps. A cota pode variar e os valores não garantem que uma gravação será aceita.

No primeiro acesso, um convite opcional abre um passeio de cinco passos. **Agora não**, **Pular passeio** ou Escape dispensam o convite neste navegador. **Configurações → Conhecer o Pixel.OI** permite refazê-lo. O passeio tem navegação por teclado e mantém o foco dentro da janela enquanto estiver aberto.

Na entrada da **Spider**, a partida salva aparece antes das dificuldades, com sequências, pontos e jogadas. **Continuar partida** retoma exatamente o estado salvo; escolher outra dificuldade ainda pede confirmação antes de substituir uma partida em andamento.

### Novas ferramentas do Studio

- **Conta-gotas (I):** seleciona a cor RGB de um pixel e volta ao Lápis. Num pixel transparente, informa que é possível usar a Borracha; em cores com transparência parcial, novas pinceladas usam a cor opaca.
- **Linha (L)** e **Retângulo (R):** mostram uma prévia ao arrastar e geram uma única ação no histórico. Retângulo desenha o contorno. Pelo teclado, Espaço marca o início; mova com as setas e pressione Espaço para concluir. Escape cancela o início marcado.
- **Espelhar horizontalmente/verticalmente:** inverte a arte inteira, preservando a transparência e permitindo Desfazer/Refazer.

Validação adicional: `npm run test:usability` cobre formas e espelhamento, passeio e foco, persistência das preferências, espaço/alertas/falhas, tela pequena, ferramentas do Studio e retomada da Spider. Como nos demais testes de navegador, use `PIXEL_URL` para apontar para o servidor local.

No **Sobre**, a aba **Sobre o projeto** reúne proposta, inspiração, integrantes, comandos e atalhos. A aba **Artigo** contém o texto completo e os links para abrir ou baixar o PDF original. As abas também aceitam setas, Home e End pelo teclado.

# Ideias para próximas etapas

## Música — primeira versão implementada

- Abas YouTube, Spotify e Meus arquivos.
- Colar links do YouTube e Spotify para reprodução pelos players oficiais.
- Adicionar arquivos locais de áudio compatíveis com o navegador (MP3, WAV etc.).
- Permitir baixar arquivos disponibilizados com autorização de distribuição.
- Links dos players oficiais do YouTube e Spotify não oferecem download do áudio.
- Players oficiais, fila local, download de arquivos locais e controle de volume implementados.
- Limitações de login/disponibilidade seguem os provedores.

## Ordem de desenvolvimento

- Pixel Studio foi a última etapa de apps e já está implementado como editor de pixel art.

## Barra e notificações

- Preferência de ocultação automática em Configurações, salva neste navegador.
- Mostrar ao alcançar a borda inferior, pelo toque na alça ou por Alt + T.
- Avisos internos dos aplicativos revelam a barra temporariamente.
- Futuras funcionalidades podem usar `notifyApp(appId, mensagem)` de `js/shared/notifications.js`.

## Notas e Arquivos — primeira versão implementada

- Notas com busca, salvamento automático e exportação de cópias `.txt` para Arquivos.
- Arquivos com importação, busca, prévia, renomear, excluir e download para o computador.
- Pastas e subpastas com navegação, movimentação de itens e exclusão somente quando vazias.
- Galeria com importação do PC, busca, prévia, download original e exclusão compartilhada com Arquivos.
- Notas com imagens do PC/Galeria, anexos independentes e exportação HTML com imagens embutidas.
- Legendas e reordenação nas notas, ações fixas na Galeria e movimentação de vários itens em Arquivos.
- Textos podem ser abertos como novas notas; as cópias originais são independentes.
- Persistência local em IndexedDB, sem servidor.

## Terminal e Sobre — implementados

- Linguagem Pixel: ajuda, abrir apps, listar, versão, limpar e sobre; histórico com as setas.
- Sobre com Julia, Lais e Geovanna, proposta, inspiração em desktops antigos/Windows96 e lista de códigos.
- Artigo do projeto disponível no Sobre e em `docs/artigo/RESUMO.pdf`.
- Assistente IA implementado como guia local; Pixel Studio concluído como editor de pixel art.

## Guia do Pixel.OI — implementado

- Assistente com respostas preparadas sobre apps/projeto, sugestões e atalhos.
- Dicas do último app usado, sem ler documentos e sem API.
- Todos os dez apps da primeira versão estão implementados.

## Janelas ajustáveis — implementado

- Redimensionar pelas bordas/cantos, menu Organizar e encaixe lado a lado.
- Atalhos Alt + Shift + setas, preservação do tamanho livre e adaptação a telas estreitas.

## Spider — salvamento local implementado

- Partida automática em IndexedDB, com até 100 jogadas para desfazer após reabrir o site.
- Confirmação de salvamento, tentativa manual e indicação de falha sem bloquear o jogo.
- Backup geral/exportação e restauração dos dados locais implementados em Configurações.

## Pixel Studio — primeira versão implementada

- Pixel art transparente 16/32/64, lápis, borracha, preenchimento, cores, zoom e grade.
- Desfazer/refazer, confirmação ao substituir ou limpar e salvamento local do desenho atual.
- PNG nativo/ampliado com transparência, download e cópias na Galeria/Arquivos.
- Projetos múltiplos e importação de PNG implementados. Camadas e animação podem ser evoluções futuras.

## Melhorias integradas

- Backup JSON validado com imagens, arquivos, lixeira, projetos Studio, partida Spider, links e preferência da barra.
- Restauração aditiva com resumo, opção explícita para a partida/desenho atuais e desfazimento em caso de falha.
- Lixeira compartilhada entre Arquivos e Galeria, com recuperação e exclusão definitiva confirmada.
- Links favoritos do YouTube/Spotify persistidos, com nomes e reabertura.
- Notas com negrito, títulos, listas e prévia segura; exportação HTML mantém a formatação.

## Conforto de uso implementado

- Textos maiores, alto contraste e redução de animações em Configurações, com persistência e backup.
- Estimativa de armazenamento, atualização e aviso a partir de 80% da cota informada pelo navegador.
- Passeio opcional de primeiro acesso, reaberto pelas Configurações.
- Resumo da partida Spider e opção de continuar em destaque na entrada.
- Conta-gotas, linhas, contornos de retângulos e espelhamento com histórico no Studio.

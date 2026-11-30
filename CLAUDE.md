# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Visão geral

Jogo web estático (PWA) em português, feito para o Safari do iPhone: "Marina • Guardiã do Ceará", sobre licenciamento e compensação ambiental no Ceará. Não há build, bundler, dependências nem testes automatizados. O conteúdo do jogo (falas, textos, nomes) é todo em pt-BR. O README.md é o guia de jogo e de deploy, mantenha-o atualizado quando mudar mecânicas.

## Comandos

```
npx serve .                     # ou: python -m http.server 8000
http://localhost:8000/?mes=3    # força o mês (1–12) para testar outra estação do Ceará
node tools/make-icons.js        # regera icons/*.png a partir do sprite da Marina (sprites.js)
```

Não existe lint nem suíte de testes: para validar uma mudança, abrir o jogo no navegador (de preferência em viewport de celular) e conferir o console.

## Arquitetura

- **Scripts globais, sem módulos.** `index.html` carrega `js/*.js` como `<script>` comuns, nesta ordem: `data.js` → `data-mundo.js` → `sprites.js` → `mundo.js` → `loja.js` → `lugares.js` → `missoes.js` → `nossos-lugares.js` → `game.js`. Tudo compartilha o escopo global (`const`/`function` de topo). Um arquivo pode usar símbolos de arquivos carregados depois apenas dentro de funções chamadas em tempo de execução, nunca no topo do arquivo.
- **Dados x lógica.** `data.js` e `data-mundo.js` guardam o conteúdo educativo (regiões, processos da campanha, espécies nativas, NPCs, modelos de processos gerados, estações, eventos, cargos). Para mudar conteúdo, prefira mexer neles em vez da lógica.
- **`game.js` é o núcleo:** geração do mapa em tiles (`genMap`, 90×70, constantes `T`), chão em alta resolução renderizado em chunks, câmera, entrada (toque/teclado), diálogos (`say`), parecer, plantio, `update(dt)`, `loop` e `save()`/`load()`. O estado do jogo fica no global `S`.
- **Ganchos de extensão.** Os sistemas `mundo`, `loja`, `lugares` e `missoes` se ligam ao `game.js` por funções com nome padronizado, chamadas pelo núcleo: `xxxInteractables(out)` (o que o botão A alcança), `xxxTasks(out)` (itens da 📋 Agenda), `xxxDraws(draws, inView)` (objetos desenhados ordenados por y) e `xxxMapMarkers(dot)` (pontos no 🗺️ Mapa). Um sistema novo deve seguir esse padrão e ser registrado nesses pontos do `game.js`.
- **Integração com o mapa de restaurantes (`nossos-lugares.js`).** Outro app do Pedro (repo `pedroqueiroz657/mapa-restaurantes`, Supabase). O jogo fala com o banco por `fetch` direto na API REST, com a chave publishable: lê só pelas RPCs `locais_publicos`, `edicoes_atuais` e `marcacoes_atuais` e grava só com INSERT em `marcacoes` e `avaliacoes` (`Prefer: return=minimal`, porque não há policy de SELECT). Cada INSERT avisa o Pedro no Telegram, então não envie marcações ou avaliações de teste ao banco real. A cópia offline fica em `localStorage['marina-ceara-lugares']` (fora do save). As fachadas ocupam os quarteirões livres calculados por `nlCalcSlots()`, no bairro a oeste do Centro criado em `genMap` para isso. O Centro de Fortaleza não tem espaço livre.
- **O Pedro fora das missões.** `pedroPos()` (`missoes.js`) decide onde ele está em cada fase: nas missões, no lugar da cena; depois, seguindo a Marina (`S.pedroSegue`, posição em `PF`, atualizada em `missaoUpdate`) ou na porta do próximo encontro marcado.
- **Arte toda em código.** `sprites.js` desenha os sprites em canvas (sem arquivos de imagem, exceto as fotos em `assets/`). Arte "HD" usa 2 px de arte por unidade do mundo (`mkHD`, `.hd = 2`; `GS = 2` no chão). Arte nova deve manter esse nível de detalhe. O visual da Marina é parametrizado por "look" (`buildMarina(lookSpec())`, roupas em `loja.js`), e o Pedro reutiliza o mesmo gerador com `PEDRO_LOOK`.
- **Tempo real.** A estação vem do mês do aparelho (`mesAtual()` em `mundo.js`). Mudas, queimadas e cicatrizes evoluem em dias reais, e o progresso enquanto ela está fora é calculado a partir de `S.lastSeen`.

## Save: não quebrar saves existentes

O jogo já está publicado e em uso, então toda mudança precisa abrir saves antigos.
- Chave `marina-ceara-v1` no `localStorage`: nunca mudar a chave nem o endereço publicado (nome do repositório).
- Campo novo no estado: adicionar em `mundoDefaults()` (`mundo.js`).
- Mudança de formato: aumentar `SAVE_V` e acrescentar um passo `if (from < N)` em `migrate()`.
- Antes de publicar, testar abrindo um save da versão anterior.

## Publicação

Publicado no GitHub Pages a partir da branch `main` (raiz). O service worker usa rede primeiro e cache como reserva. Ao publicar, aumentar `CACHE` em `sw.js` (ex.: `marina-ceara-v5` → `v6`) e incluir qualquer arquivo novo (js, css, assets) na lista `FILES`, senão ele não funciona offline.

`guia/index.html` é uma página separada (guia da jogadora, linkada na tela inicial), com imagens próprias em `guia/img/`.

## Conteúdo e tom

- Manter tudo no contexto real do Ceará: lugares, espécies nativas e procedimentos de licenciamento que existem de fato.
- As missões especiais (`missoes.js`) recriam memórias reais do Pedro com a Marina. Tom leve, de amizade, sem romance explícito. Para uma memória nova, pedir ao Pedro os detalhes reais em vez de inventar.

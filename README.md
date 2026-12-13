# rodrigo.ghed.in

Site pessoal em Jekyll, publicado no Cloudflare Pages.

## Front matter dos posts

```yaml
---
title: Título do post          # opcional em notinhas, citações, imagens e links
type: link                     # opcional: image, quote, aside, lista, namidia, link
categories: [notinhas]         # define em qual filtro do blog o post aparece
---
```

- **`type`** muda a apresentação: `image`, `quote`, `aside` e `link` não mostram título;
  `lista` e `namidia` mostram. Sem `type`, o post é um textão com título.
- Todo post termina com "Responder por e-mail", com o título do post no assunto.

## Filtros do blog

Cada arquivo em `blog/` com `pagination.category` vira um filtro no menu do blog, na
ordem do campo `ordem`. `rotulo` é o nome no singular que aparece ao lado da data.

## Identidade

Nome, e-mail e perfis em outros sites ficam em `_config.yml` (`author`, `email`,
`perfis`). Eles alimentam o h-card do cabeçalho, os `rel="me"` do `<head>` e do rodapé,
e o link "Responder por e-mail".

## Paletas de cores

`_includes/paleta.js` (embutido no `<head>` em versão minificada) sorteia uma paleta ao recarregar a página e a mantém durante a
navegação. As cores estão em `style.scss` (`:root[data-paleta="…"]`).

## Fonte

Atkinson Hyperlegible Next 2.001 (variável, pesos 200–800), subconjunto latino em `assets/fonts/` (licença SIL OFL). Ao trocar a
versão, troque o nome do arquivo: o `_headers` guarda fontes em cache por 1 ano.

## Busca

A busca interna (`/busca`) usa o [Pagefind](https://pagefind.app/). Depois de cada build, o plugin
`_plugins/pagefind.rb` roda o Pagefind sobre `_site` e gera o índice em `_site/pagefind/`, sem mudar o
comando de build do Pages. A versão do Pagefind fica fixa no `package.json`; o Pages instala as dependências
do npm antes do build.

- Entram no índice o `<article>` dos posts e o `<main>` das páginas com `buscavel: true` (marcados com
  `data-pagefind-body`). Data e tipo do post vão como metadados para a lista de resultados.
- A lupa fica ao lado do seletor de cores: clicada (ou com Ctrl + K / ⌘ + K), abre o campo no lugar do menu, e os primeiros
  resultados aparecem num painel abaixo, com a página escurecida atrás. Enter ou "Ver todos" levam para `/busca?q=termo`, a página completa.
  Sem JavaScript, a lupa é um link para `/busca`.
- A interface é própria, em `assets/js/busca.js` e no `style.scss`, e segue as paletas. A página 404 sugere
  uma busca com as palavras do link quebrado.
- A CSP tem `'wasm-unsafe-eval'` em `script-src` porque o Pagefind usa WebAssembly.
- Para rodar localmente: `npm install` (uma vez) e o build do Jekyll de sempre.

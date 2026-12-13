---
layout: default
title: Busca
permalink: /busca
excerpt: Busque nos posts do blog e nas páginas do site.
---
{%- comment -%}
  Página completa da busca. O campo principal fica no menu
  (_includes/header.html); esta página recebe o "Ver todos os resultados"
  e o Enter do campo do menu (/busca?q=termo), e é o destino da lupa
  quando o navegador não roda JavaScript. O índice é gerado no build
  (_plugins/pagefind.rb) e a busca roda no navegador (assets/js/busca.js).
{%- endcomment -%}
<h1 class="visualmente-oculto">Busca</h1>

<form class="busca busca-pagina" role="search" action="{{ '/busca' | relative_url }}" method="get">
	<label for="busca-campo">O que você procura?</label>
	<div class="busca-linha">
		<input type="search" name="q" id="busca-campo" autocomplete="off" spellcheck="false" enterkeyhint="search">
		<button type="submit">Buscar</button>
	</div>
</form>

<p class="busca-situacao" id="busca-situacao" role="status"></p>
<ol class="busca-resultados" id="busca-resultados"></ol>
<p class="busca-mais-linha" hidden><button type="button" class="busca-mais">Mais resultados</button></p>

<noscript><p>A busca precisa de JavaScript. Sem ele, dá para navegar pelo <a href="{{ site.Blog | relative_url }}">blog</a> e seus filtros.</p></noscript>

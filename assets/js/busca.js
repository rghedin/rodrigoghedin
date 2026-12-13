// Busca interna: campo no menu (todas as páginas), página /busca e
// formulário da página 404.
//
// O índice é gerado no build pelo Pagefind (_plugins/pagefind.rb) e fica em
// /pagefind/. A biblioteca só é baixada quando a busca é usada.
// - Menu: a lupa, ao lado do seletor de cores, abre o campo no lugar do
//   menu (também com Ctrl + K ou ⌘ + K). Os primeiros resultados aparecem num painel logo abaixo; Enter
//   ou "Ver todos" levam para /busca?q=termo. Esc fecha.
// - /busca: resultados de 10 em 10, com o termo no endereço, para dar para
//   compartilhar e para o botão Voltar levar de volta aos resultados.
// - 404: só preenche o campo com as palavras do endereço quebrado.
// - A CSP precisa de 'wasm-unsafe-eval' em script-src (o Pagefind usa
//   WebAssembly). Ver _headers.
(function () {
  var menu = document.querySelector("form.busca-menu");
  var pagina = document.querySelector("form.busca");
  if (!menu) return;

  // --- Pagefind ---------------------------------------------------------
  var pagefind = null;
  function carregar() {
    if (!pagefind) {
      pagefind = import(menu.getAttribute("data-pagefind")).then(function (pf) {
        // Sem Web Worker: o índice é pequeno, e o worker ficaria preso no
        // cache de 1 ano dos .js (_headers) ao atualizar o Pagefind.
        return pf.options({ noWorker: true, excerptLength: 26, excerptEllipsis: "…" }).then(function () {
          return pf;
        });
      });
      pagefind.catch(function () { pagefind = null; });
    }
    return pagefind;
  }

  // Quando não acha uma palavra, o Pagefind encurta o termo até achar algo
  // ("asdfgh" vira "as") e devolve resultados sem relação com a busca. Por
  // isso, se nenhum termo realçado no primeiro resultado começa como alguma
  // palavra digitada, a busca conta como vazia. A folga de uma letra deixa
  // passar plurais e variações que o Pagefind já entende ("pão" → "pães").
  function normal(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  }
  function pareceReal(d, termo) {
    var palavras = termo.split(/\s+/).map(normal).filter(Boolean);
    var marcas = (d.excerpt.match(/<mark>[^<]*<\/mark>/g) || []).map(function (m) {
      return normal(m.slice(6, -7));
    });
    if (!marcas.length) return true; // achou no título ou nos metadados
    return marcas.some(function (m) {
      return palavras.some(function (p) {
        var i = 0;
        while (i < m.length && m[i] === p[i]) i++;
        return i >= Math.min(p.length, 4) - 1;
      });
    });
  }

  function aspas(texto) {
    return "“" + texto + "”";
  }

  function resultado(d) {
    var meta = d.meta || {};
    var item = document.createElement("li");

    var titulo = document.createElement("h2");
    var link = document.createElement("a");
    // O Pages serve /blog/post para o arquivo /blog/post.html
    link.href = d.url.replace(/\.html$/, "");
    link.textContent = meta.title || d.url;
    titulo.appendChild(link);
    item.appendChild(titulo);

    if (meta.data) {
      var info = document.createElement("p");
      info.className = "dt-published";
      var tempo = document.createElement("time");
      if (meta.iso) tempo.dateTime = meta.iso;
      tempo.textContent = meta.data;
      info.appendChild(tempo);
      if (meta.rotulo) {
        var rotulo = document.createElement("span");
        rotulo.className = "rotulo-tipo";
        rotulo.textContent = meta.rotulo;
        info.appendChild(document.createTextNode(" "));
        info.appendChild(rotulo);
      }
      item.appendChild(info);
    }

    // O trecho vem do Pagefind com o texto já escapado e os termos em <mark>
    var trecho = document.createElement("p");
    trecho.className = "busca-trecho";
    trecho.innerHTML = d.excerpt;
    item.appendChild(trecho);
    return item;
  }

  // Uma lista de resultados ligada a um campo. "aoMostrar" recebe quantos
  // resultados estão na tela, o total e o termo.
  function buscador(o) {
    var vez = 0; // descarta respostas de buscas que já foram superadas
    var resultados = [];
    var mostrados = 0;
    var termoAtual = "";

    function avisar(texto) {
      o.situacao.textContent = texto;
    }
    function limpar() {
      o.lista.textContent = "";
      resultados = [];
      mostrados = 0;
    }
    function avisarFim() {
      o.aoMostrar(mostrados, resultados.length, termoAtual);
    }
    function nada(termo) {
      avisar("Nada encontrado para " + aspas(termo) + ". Que tal outra palavra?");
      avisarFim();
    }

    function mais() {
      var lote = resultados.slice(mostrados, mostrados + o.porVez);
      var primeiro = mostrados;
      mostrados += lote.length;
      return Promise.all(lote.map(function (r) { return r.data(); })).then(function (dados) {
        dados.forEach(function (d, i) {
          var item = resultado(d);
          o.lista.appendChild(item);
          // Ao carregar mais, o foco vai para o primeiro item novo
          if (primeiro > 0 && i === 0) item.querySelector("a").focus();
        });
        avisarFim();
      });
    }

    function buscar(termo) {
      var minha = ++vez;
      termoAtual = termo = termo.trim();
      if (!termo) {
        limpar();
        avisar("");
        avisarFim();
        return;
      }
      carregar().then(function (pf) {
        return pf.search(termo);
      }).then(function (busca) {
        if (minha !== vez) return;
        limpar();
        var r = busca.results;
        if (!r.length) return nada(termo);
        return r[0].data().then(function (d) {
          if (minha !== vez) return;
          if (!pareceReal(d, termo)) return nada(termo);
          resultados = r;
          avisar((r.length === 1 ? "1 resultado" : r.length + " resultados") + " para " + aspas(termo) + ".");
          return mais();
        });
      }).catch(function () {
        if (minha !== vez) return;
        limpar();
        avisar("A busca não carregou. Tente recarregar a página.");
        avisarFim();
      });
    }

    // Busca enquanto digita, com uma pequena pausa
    var espera;
    o.campo.addEventListener("input", function () {
      clearTimeout(espera);
      espera = setTimeout(function () { buscar(o.campo.value); }, 250);
    });
    return {
      buscar: function (termo) { clearTimeout(espera); buscar(termo); },
      mais: mais
    };
  }

  function enderecoBusca(termo) {
    return "?q=" + encodeURIComponent(termo).replace(/%20/g, "+");
  }

  // --- Página 404 -------------------------------------------------------
  // Sugere as palavras do endereço que não existe
  // ("/blog/meu-post-antigo" → "meu post antigo").
  var campoPagina = pagina && pagina.querySelector("input[type=search]");
  var naPaginaDeBusca = !!pagina && pagina.classList.contains("busca-pagina");
  if (pagina && !naPaginaDeBusca) {
    var ultimo = location.pathname.split("/").filter(Boolean).pop() || "";
    try { ultimo = decodeURIComponent(ultimo); } catch (e) {}
    campoPagina.value = ultimo.replace(/\.html?$/, "").replace(/[-_+]+/g, " ").trim();
  }

  // --- Página /busca ----------------------------------------------------
  if (naPaginaDeBusca) {
    var maisLinha = document.querySelector(".busca-mais-linha");
    var buscaPagina = buscador({
      campo: campoPagina,
      situacao: document.getElementById("busca-situacao"),
      lista: document.getElementById("busca-resultados"),
      porVez: 10,
      aoMostrar: function (mostrados, total, termo) {
        maisLinha.hidden = mostrados >= total;
        history.replaceState(null, "", termo ? enderecoBusca(termo) : location.pathname);
      }
    });
    pagina.addEventListener("submit", function (e) {
      e.preventDefault();
      buscaPagina.buscar(campoPagina.value);
    });
    document.querySelector(".busca-mais").addEventListener("click", function () { buscaPagina.mais(); });
    campoPagina.addEventListener("focus", carregar, { once: true });

    var inicial = new URLSearchParams(location.search).get("q");
    if (inicial) {
      campoPagina.value = inicial;
      buscaPagina.buscar(inicial);
    } else {
      campoPagina.focus();
    }
  }

  // --- Campo no menu ----------------------------------------------------
  var cabecalho = menu.closest("header");
  var lupa = menu.querySelector("button.busca-lupa");
  var lupaNome = lupa.querySelector(".busca-lupa-nome");
  var campo = menu.querySelector("input[type=search]");
  var painel = menu.querySelector(".busca-painel");
  var todos = painel.querySelector(".busca-todos");
  var todosLink = todos.querySelector("a");

  // Com JavaScript, o botão substitui o link para /busca
  menu.querySelector("a.busca-lupa").hidden = true;
  lupa.hidden = false;
  var atalho = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘ K" : "Ctrl + K";
  var dica = "Buscar no site (" + atalho + ")";
  lupa.title = dica;

  var buscaMenu = buscador({
    campo: campo,
    situacao: painel.querySelector(".busca-situacao"),
    lista: painel.querySelector(".busca-resultados"),
    porVez: 5,
    aoMostrar: function (mostrados, total, termo) {
      todos.hidden = mostrados >= total;
      todosLink.href = menu.getAttribute("action") + enderecoBusca(termo);
      todosLink.textContent = "Ver todos os " + total + " resultados";
    }
  });

  // A cortina escurece a página enquanto o painel de resultados aparece
  function mostrarPainel(sim) {
    painel.hidden = !sim;
    document.documentElement.classList.toggle("busca-cortina", sim);
  }
  function aberto() {
    return cabecalho.classList.contains("busca-aberta");
  }
  function abrir() {
    // Na página /busca, a lupa e o atalho levam ao campo da própria página
    if (naPaginaDeBusca) {
      campoPagina.focus();
      campoPagina.select();
      return;
    }
    cabecalho.classList.add("busca-aberta");
    campo.hidden = false;
    mostrarPainel(!!campo.value.trim());
    lupa.setAttribute("aria-expanded", "true");
    lupaNome.textContent = "Fechar a busca";
    lupa.title = "Fechar a busca (Esc)";
    campo.focus();
    campo.select();
    carregar();
  }
  function fechar(devolverFoco) {
    cabecalho.classList.remove("busca-aberta");
    campo.hidden = true;
    mostrarPainel(false);
    lupa.setAttribute("aria-expanded", "false");
    lupaNome.textContent = "Buscar no site";
    lupa.title = dica;
    if (devolverFoco) lupa.focus();
  }

  lupa.addEventListener("click", function () {
    if (aberto()) fechar(true);
    else abrir();
  });
  campo.addEventListener("input", function () {
    mostrarPainel(!!campo.value.trim());
  });
  // Enter vai para a página completa; com o campo vazio, não faz nada
  menu.addEventListener("submit", function (e) {
    if (!campo.value.trim()) e.preventDefault();
  });

  document.addEventListener("keydown", function (e) {
    var k = (e.key || "").toLowerCase();
    if (k === "k" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      abrir();
    } else if (k === "escape" && aberto() && menu.contains(document.activeElement)) {
      fechar(true);
    }
  });
  // Fecha ao clicar fora ou ao sair do menu com Tab. O termo fica guardado
  // e os resultados voltam ao abrir de novo.
  document.addEventListener("click", function (e) {
    if (aberto() && !menu.contains(e.target)) fechar(false);
  });
  menu.addEventListener("focusout", function (e) {
    if (aberto() && e.relatedTarget && !menu.contains(e.relatedTarget)) fechar(false);
  });

  // Se o navegador restaurou o campo preenchido (Voltar), refaz a busca
  if (campo.value) buscaMenu.buscar(campo.value);
})();

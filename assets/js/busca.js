// Busca interna (página /busca e formulário da página 404).
//
// O índice é gerado no build pelo Pagefind (_plugins/pagefind.rb) e fica em
// /pagefind/. Este script carrega a biblioteca só quando a busca é usada,
// busca enquanto a pessoa digita e mostra os resultados no visual do site.
// - O termo vai para o endereço (/busca?q=termo), para dar para compartilhar
//   e para o botão Voltar levar de volta aos resultados.
// - A CSP precisa de 'wasm-unsafe-eval' em script-src (o Pagefind usa
//   WebAssembly). Ver _headers.
// - Na 404, só preenche o campo com as palavras do endereço quebrado.
(function () {
  var form = document.querySelector("form.busca");
  if (!form) return;
  var campo = form.querySelector("input[type=search]");

  // Página 404: sugere as palavras do endereço que não existe
  // ("/blog/meu-post-antigo" → "meu post antigo").
  if (!form.hasAttribute("data-pagefind")) {
    var ultimo = location.pathname.split("/").filter(Boolean).pop() || "";
    try { ultimo = decodeURIComponent(ultimo); } catch (e) {}
    campo.value = ultimo.replace(/\.html?$/, "").replace(/[-_+]+/g, " ").trim();
    return;
  }

  var situacao = document.getElementById("busca-situacao");
  var lista = document.getElementById("busca-resultados");
  var maisLinha = document.querySelector(".busca-mais-linha");
  var mais = document.querySelector(".busca-mais");
  var POR_VEZ = 10;

  var pagefind = null;
  var resultados = [];
  var mostrados = 0;
  var vez = 0; // descarta respostas de buscas que já foram superadas

  function carregar() {
    if (!pagefind) {
      pagefind = import(form.getAttribute("data-pagefind")).then(function (pf) {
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

  function aspas(texto) {
    return "“" + texto + "”";
  }

  function avisar(texto) {
    situacao.textContent = texto;
  }

  function limpar() {
    lista.textContent = "";
    maisLinha.hidden = true;
    resultados = [];
    mostrados = 0;
  }

  function guardarTermo(termo) {
    var url = termo ? "?q=" + encodeURIComponent(termo).replace(/%20/g, "+") : location.pathname;
    history.replaceState(null, "", url);
  }

  function buscar(termo) {
    var minha = ++vez;
    termo = termo.trim();
    guardarTermo(termo);
    if (!termo) {
      limpar();
      avisar("");
      return;
    }
    carregar().then(function (pf) {
      return pf.search(termo);
    }).then(function (busca) {
      if (minha !== vez) return;
      limpar();
      resultados = busca.results;
      var n = resultados.length;
      if (n === 0) {
        avisar("Nada encontrado para " + aspas(termo) + ". Que tal outra palavra?");
        return;
      }
      return resultados[0].data().then(function (d) {
        if (minha !== vez) return;
        if (!pareceReal(d, termo)) {
          resultados = [];
          avisar("Nada encontrado para " + aspas(termo) + ". Que tal outra palavra?");
          return;
        }
        avisar((n === 1 ? "1 resultado" : n + " resultados") + " para " + aspas(termo) + ".");
        return mostrarMais();
      });
    }).catch(function () {
      if (minha !== vez) return;
      limpar();
      avisar("A busca não carregou. Tente recarregar a página.");
    });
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

  function mostrarMais() {
    var lote = resultados.slice(mostrados, mostrados + POR_VEZ);
    var primeiro = mostrados;
    mostrados += lote.length;
    return Promise.all(lote.map(function (r) { return r.data(); })).then(function (dados) {
      dados.forEach(function (d, i) {
        var item = resultado(d);
        lista.appendChild(item);
        // Ao carregar mais, o foco vai para o primeiro item novo
        if (primeiro > 0 && i === 0) item.querySelector("a").focus();
      });
      maisLinha.hidden = mostrados >= resultados.length;
    });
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

  // Busca enquanto digita, com uma pequena pausa
  var espera;
  campo.addEventListener("input", function () {
    clearTimeout(espera);
    espera = setTimeout(function () { buscar(campo.value); }, 250);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    clearTimeout(espera);
    buscar(campo.value);
  });
  mais.addEventListener("click", function () { mostrarMais(); });

  // Começa a baixar a biblioteca quando a pessoa chega no campo
  campo.addEventListener("focus", carregar, { once: true });

  var inicial = new URLSearchParams(location.search).get("q");
  if (inicial) {
    campo.value = inicial;
    buscar(inicial);
  } else {
    campo.focus();
  }
})();

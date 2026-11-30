// Seletor de cores do cabeçalho (_includes/header.html).
// A paleta da página é aplicada antes, pelo script embutido no <head>
// (_includes/paleta.js). Este arquivo só cuida da escolha da pessoa:
// - Escolher uma paleta a fixa em todas as visitas (localStorage "paleta-fixa").
// - "Sortear a cada visita" apaga a escolha e já sorteia outra paleta.
// Arquivo externo (e não embutido) para não mexer no hash da CSP.
(function () {
  var seletor = document.querySelector(".paletas");
  if (!seletor) return;
  var raiz = document.documentElement;
  var botoes = seletor.querySelectorAll("button[data-paleta]");
  var nomes = [];
  for (var i = 0; i < botoes.length; i++) {
    if (botoes[i].getAttribute("data-paleta")) nomes.push(botoes[i].getAttribute("data-paleta"));
  }

  function ler(chave, armazem) {
    try { return window[armazem].getItem(chave); } catch (e) { return null; }
  }
  function gravar(chave, valor, armazem) {
    try {
      if (valor) window[armazem].setItem(chave, valor);
      else window[armazem].removeItem(chave);
    } catch (e) {}
  }

  function marcar() {
    var fixa = ler("paleta-fixa", "localStorage") || "";
    for (var i = 0; i < botoes.length; i++) {
      botoes[i].setAttribute("aria-pressed", botoes[i].getAttribute("data-paleta") === fixa ? "true" : "false");
    }
  }

  function aplicar(nome) {
    raiz.setAttribute("data-paleta", nome);
    gravar("paleta", nome, "sessionStorage");
  }

  seletor.addEventListener("click", function (ev) {
    var botao = ev.target.closest("button[data-paleta]");
    if (!botao) return;
    var nome = botao.getAttribute("data-paleta");
    if (nome) {
      gravar("paleta-fixa", nome, "localStorage");
      aplicar(nome);
    } else {
      gravar("paleta-fixa", "", "localStorage");
      var atual = raiz.getAttribute("data-paleta");
      var outras = nomes.filter(function (n) { return n !== atual; });
      aplicar(outras[Math.floor(Math.random() * outras.length)]);
    }
    marcar();
  });

  // Fecha com Esc ou ao clicar fora
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && seletor.open) {
      seletor.open = false;
      seletor.querySelector("summary").focus();
    }
  });
  document.addEventListener("click", function (ev) {
    if (seletor.open && !seletor.contains(ev.target)) seletor.open = false;
  });

  marcar();
  seletor.hidden = false;
})();

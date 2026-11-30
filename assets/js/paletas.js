// Seletor de cores do cabeçalho (_includes/header.html): um botão que, a cada
// clique, passa para a próxima opção do rodízio:
//   Aleatória → Branco → Lavanda → Sálvia → Pêssego → Céu → Aleatória…
// - "Aleatória" é o padrão: sem escolha gravada, o script embutido no <head>
//   (_includes/paleta.js) sorteia uma paleta a cada visita. Ao voltar para
//   ela, a escolha é apagada e uma nova paleta é sorteada na hora.
// - As demais ficam gravadas em todas as visitas (localStorage "paleta-fixa").
// - O botão mostra só a bolinha. O nome da escolha fica no texto oculto (lido
//   como nome do botão) e no title, e uma região aria-live anuncia a troca.
// Arquivo externo (e não embutido) para não mexer no hash da CSP.
(function () {
  var botao = document.querySelector(".paletas");
  if (!botao) return;
  var raiz = document.documentElement;
  var nome = botao.querySelector(".paletas-nome");
  var aviso = document.getElementById("paletas-aviso");

  // A ordem do rodízio. "" é a aleatória.
  var opcoes = ["", "atual", "lavanda", "salvia", "pessego", "ceu"];
  var nomes = {
    "": "Aleatória",
    atual: "Branco",
    lavanda: "Lavanda",
    salvia: "Sálvia",
    pessego: "Pêssego",
    ceu: "Céu"
  };

  function ler(chave, armazem) {
    try { return window[armazem].getItem(chave); } catch (e) { return null; }
  }
  function gravar(chave, valor, armazem) {
    try {
      if (valor) window[armazem].setItem(chave, valor);
      else window[armazem].removeItem(chave);
    } catch (e) {}
  }

  var escolha = ler("paleta-fixa", "localStorage") || "";
  if (opcoes.indexOf(escolha) === -1) escolha = "";
  var giro = 0;

  function mostrar() {
    botao.setAttribute("data-escolha", escolha);
    nome.textContent = nomes[escolha];
    botao.title = "Cores do site: " + nomes[escolha] + ". Clique para trocar.";
  }

  botao.addEventListener("click", function () {
    escolha = opcoes[(opcoes.indexOf(escolha) + 1) % opcoes.length];
    var paleta = escolha;
    if (escolha) {
      gravar("paleta-fixa", escolha, "localStorage");
    } else {
      gravar("paleta-fixa", "", "localStorage");
      var atual = raiz.getAttribute("data-paleta");
      var outras = opcoes.filter(function (n) { return n && n !== atual; });
      paleta = outras[Math.floor(Math.random() * outras.length)];
    }
    raiz.setAttribute("data-paleta", paleta);
    gravar("paleta", paleta, "sessionStorage");
    giro += 180;
    botao.style.setProperty("--giro", giro + "deg");
    mostrar();
    if (aviso) {
      aviso.textContent = escolha
        ? "Cores: " + nomes[escolha] + "."
        : "Cores aleatórias. Agora: " + nomes[paleta] + ".";
    }
  });

  mostrar();
  botao.hidden = false;
})();

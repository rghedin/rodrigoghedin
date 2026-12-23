# Busca interna: depois que o Jekyll grava o site, o Pagefind lê o HTML de
# _site e gera o índice em _site/pagefind/ (usado por /busca e
# assets/js/busca.js).
#
# Roda em todo build, inclusive no Cloudflare Pages e no `jekyll serve`, sem
# mudar o comando de build. O Pagefind vem do npm (package.json): o Pages
# instala as dependências antes do build. Se não estiverem instaladas, usa o
# npx com a mesma versão.
#
# O que entra no índice: elementos com data-pagefind-body (o <article> dos
# posts e o <main> das páginas com "buscavel: true"). O resto é ignorado.
# Se o Pagefind falhar, o build falha, e o Pages mantém o deploy anterior.
require "json"
require "open3"

Jekyll::Hooks.register :site, :post_write do |site|
  next if site.config["serving"]
  raiz = site.source
  local = File.join(raiz, "node_modules", ".bin", "pagefind")
  comando =
    if File.executable?(local)
      [local]
    else
      versao = JSON.parse(File.read(File.join(raiz, "package.json")))
        .dig("devDependencies", "pagefind")
      ["npx", "--yes", "pagefind@#{versao}"]
    end

  saida, status = Open3.capture2e(*comando, "--site", site.dest, chdir: raiz)
  saida = saida.force_encoding(Encoding::UTF_8).scrub
  unless status.success?
    Jekyll.logger.error "Pagefind:", saida
    raise "O Pagefind não conseguiu gerar o índice da busca"
  end
  resumo = saida[/Indexed \d+ pages/] || "índice gerado"
  Jekyll.logger.info "Pagefind:", resumo
end

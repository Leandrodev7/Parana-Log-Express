let ultimaEntrega = null;

const LIMITE_ENTREGAS = 5000;
const TAMANHO_MAXIMO_BACKUP = 2 * 1024 * 1024;

function lerEntregas() {
  try {
    const bruto = localStorage.getItem("entregas");
    if (!bruto) return [];
    const dados = JSON.parse(bruto);
    return validarBackup(dados) ? dados : null;
  } catch (erro) {
    console.error("Não foi possível ler o histórico local.");
    return null;
  }
}

function gravarEntregas(entregas) {
  if (!validarBackup(entregas)) {
    alert("Os dados do histórico estão inválidos ou excedem o limite permitido.");
    return false;
  }

  try {
    localStorage.setItem("entregas", JSON.stringify(entregas));
    return true;
  } catch (erro) {
    alert("Não foi possível salvar os dados neste navegador. Exporte um backup ou libere espaço.");
    return false;
  }
}

function validarBackup(dados) {
  return window.ParanaLogCore.validarBackup(dados);
}


function formatarReais(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "R$ 0,00";
  }

  return (
    "R$ " +
    numero.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

function lerNumero(id) {
  let valor = document.getElementById(id).value.trim().replace(/\s/g, "");

  if (!valor) {
    return NaN;
  }

  valor = valor.replace(/^R\$/i, "");

  const ultimaVirgula = valor.lastIndexOf(",");
  const ultimoPonto = valor.lastIndexOf(".");

  if (ultimaVirgula !== -1 && ultimoPonto !== -1) {
    valor =
      ultimaVirgula > ultimoPonto
        ? valor.replace(/\./g, "").replace(",", ".")
        : valor.replace(/,/g, "");
  } else if (ultimaVirgula !== -1) {
    valor = valor.replace(",", ".");
  } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(valor)) {
    valor = valor.replace(/\./g, "");
  }

  const numero = Number(valor);

  return Number.isFinite(numero) ? numero : NaN;
}

function invalidarResultado() {
  ultimaEntrega = null;

  document.getElementById("valor").innerText = "R$ 0,00";
  document.getElementById("custo").innerText = "R$ 0,00";
  document.getElementById("lucro").innerText = "R$ 0,00";
  document.getElementById("margem").innerText = "0%";
  document
    .getElementById("lucro")
    .classList.remove("lucro-positivo", "lucro-negativo");

}

function calcular() {
  invalidarResultado();
  const km = lerNumero("km");

  const diesel = lerNumero("combustivel");

  const consumo = lerNumero("consumo");

  const pedagio = lerNumero("pedagio");

  const outras = lerNumero("outras");

  const valorCobrado = lerNumero("valorCobrado");

  const pedagioPreenchido = document.getElementById("pedagio").value.trim();
  const outrasPreenchidas = document.getElementById("outras").value.trim();

  const valorElemento = document.getElementById("valor");

  const custoElemento = document.getElementById("custo");

  const lucroElemento = document.getElementById("lucro");

  const margemElemento = document.getElementById("margem");



  const cliente = document.getElementById("cliente").value.trim();

  const veiculo = document.getElementById("veiculo").value.trim();

  const origem = document.getElementById("origem").value.trim();

  const destino = document.getElementById("destino").value.trim();

  const tipoCarga = document.getElementById("tipoCarga").value.trim();

  const eixos = document.getElementById("eixos").value.trim();

  if (
    !cliente ||
    cliente.length > 300 ||
    !veiculo ||
    veiculo.length > 300 ||
    !origem ||
    origem.length > 300 ||
    !destino ||
    destino.length > 300 ||
    !tipoCarga ||
    tipoCarga.length > 300 ||
    !eixos ||
    eixos.length > 300 ||
    isNaN(km) ||
    km <= 0 ||
    isNaN(diesel) ||
    diesel <= 0 ||
    isNaN(consumo) ||
    consumo <= 0 ||
    isNaN(valorCobrado) ||
    valorCobrado <= 0 ||
    (pedagioPreenchido && (isNaN(pedagio) || pedagio < 0)) ||
    (outrasPreenchidas && (isNaN(outras) || outras < 0))
  ) {
    alert(
      "Preencha todos os campos obrigatórios e confira os valores numéricos. Use vírgula nos centavos e ponto para separar milhares.",
    );

    return;
  }

  const pedagioTotal = isNaN(pedagio) ? 0 : pedagio;

  const outrasDespesas = isNaN(outras) ? 0 : outras;

  let resultado;

  try {
    resultado = window.ParanaLogCore.calcularFrete({
      km,
      diesel,
      consumo,
      pedagio: pedagioTotal,
      outras: outrasDespesas,
      valorCobrado
    });
  } catch (erro) {
    alert(erro.message || "Não foi possível calcular esta entrega.");
    return;
  }

  const { custoCombustivel, custoTotal, lucro, margem } = resultado;

  valorElemento.innerText = formatarReais(valorCobrado);

  custoElemento.innerText = formatarReais(custoTotal);

  lucroElemento.innerText = formatarReais(lucro);

  margemElemento.innerText = margem.toFixed(2).replace(".", ",") + "%";

  lucroElemento.classList.remove("lucro-positivo", "lucro-negativo");

  if (lucro >= 0) {
    lucroElemento.classList.add("lucro-positivo");
  } else {
    lucroElemento.classList.add("lucro-negativo");
  }


  ultimaEntrega = {
    cliente: document.getElementById("cliente").value,

    origem: document.getElementById("origem").value,

    destino: document.getElementById("destino").value,

    veiculo: document.getElementById("veiculo").value,

    tipoCarga: document.getElementById("tipoCarga").value,

    eixos: document.getElementById("eixos").value,

    km: km,

    diesel: diesel,

    consumo: consumo,

    pedagio: pedagioTotal,

    outras: outrasDespesas,

    valorCobrado: valorCobrado,

    custoCombustivel: custoCombustivel,

    custoTotal: custoTotal,

    lucro: lucro,

    margem: margem,

    data: new Date().toLocaleString("pt-BR"),
  };
}

function salvarEntrega() {
  if (!ultimaEntrega) {
    alert("Calcule uma entrega primeiro!");
    return;
  }

  const entregasSalvas = lerEntregas();

  if (!Array.isArray(entregasSalvas)) {
    alert("O histórico está inválido. Importe um backup válido antes de salvar novos dados.");
    return;
  }

  if (entregasSalvas.length >= LIMITE_ENTREGAS) {
    alert("O histórico atingiu o limite de 5.000 entregas. Exporte um backup antes de continuar.");
    return;
  }

  entregasSalvas.push(ultimaEntrega);

  if (!gravarEntregas(entregasSalvas)) return;

  alert("Entrega salva com sucesso!");

  mostrarHistorico();

  const itens = document.querySelectorAll("#lista-entregas .entrega");

  if (itens.length > 0) {
    const ultimo = itens[itens.length - 1];

    ultimo.style.borderLeftColor = "#246347";

    setTimeout(() => {
      ultimo.style.borderLeftColor = "";
    }, 1500);

    ultimo.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function cancelarEntrega(index) {
  const confirmou = confirm("Deseja realmente cancelar esta entrega?");

  if (!confirmou) {
    return;
  }

  const entregas = lerEntregas();

  if (!Array.isArray(entregas) || !Number.isInteger(index) || index < 0 || index >= entregas.length) {
    alert("Não foi possível localizar esta entrega no histórico.");
    return;
  }

  entregas.splice(index, 1);

  if (!gravarEntregas(entregas)) return;

  mostrarHistorico();

  alert("Entrega cancelada com sucesso!");
}

function criarDetalhe(rotulo, valor) {
  const linha = document.createElement("p");
  const nome = document.createElement("strong");
  const conteudo = document.createElement("span");

  nome.textContent = rotulo + ":";
  conteudo.textContent = valor;
  linha.append(nome, conteudo);

  return linha;
}

function mostrarHistorico() {
  const historico = document.getElementById("lista-entregas");

  const entregas = lerEntregas();

  if (!Array.isArray(entregas)) {
    const aviso = document.createElement("p");
    aviso.textContent = "Histórico inválido. Importe um backup válido para restaurar os registros.";
    historico.replaceChildren(aviso);
    return;
  }

  if (entregas.length === 0) {
    const vazio = document.createElement("p");
    vazio.textContent = "Nenhuma entrega registrada.";
    historico.replaceChildren(vazio);

    return;
  }

  historico.replaceChildren();

  entregas.forEach((entrega, index) => {
    const item = document.createElement("div");

    item.className = "entrega";

    const lucro = Number(entrega.lucro) || 0;

    const margem = Number(entrega.margem) || 0;

    const diesel = Number(entrega.diesel) || 0;

    const pedagio = Number(entrega.pedagio) || 0;

    const outras = Number(entrega.outras) || 0;

    const valorCobrado =
      Number(entrega.valorCobrado) || Number(entrega.valorEntrega) || 0;

    const custoTotal = Number(entrega.custoTotal) || 0;

    const classeLucro = lucro >= 0 ? "lucro-positivo" : "lucro-negativo";

    const titulo = document.createElement("strong");
    titulo.textContent = `Entrega ${index + 1}`;
    item.appendChild(titulo);

    item.append(
      criarDetalhe("Cliente", entrega.cliente || "Não informado"),
      criarDetalhe(
        "Rota",
        `${entrega.origem || "Não informado"} → ${entrega.destino || "Não informado"}`,
      ),
      criarDetalhe("Veículo", entrega.veiculo || "Não informado"),
      criarDetalhe("Tipo de carga", entrega.tipoCarga || "Não informado"),
      criarDetalhe(
        "Eixos",
        entrega.eixos ? `${entrega.eixos} eixos` : "Não informado",
      ),
      criarDetalhe("Distância", `${entrega.km || 0} km`),
      criarDetalhe("Diesel", `${formatarReais(diesel)}/L`),
      criarDetalhe("Pedágio", formatarReais(pedagio)),
      criarDetalhe("Outras despesas", formatarReais(outras)),
      criarDetalhe("Valor cobrado", formatarReais(valorCobrado)),
      criarDetalhe("Custo", formatarReais(custoTotal)),
    );

    const linhaLucro = criarDetalhe("Lucro", formatarReais(lucro));
    linhaLucro.lastElementChild.className = classeLucro;
    item.append(linhaLucro);
    item.appendChild(
      criarDetalhe("Margem", `${margem.toFixed(2).replace(".", ",")}%`),
    );

    const data = document.createElement("small");
    data.textContent = entrega.data || "Data não informada";
    item.appendChild(data);

    const botaoCancelar = document.createElement("button");
    botaoCancelar.type = "button";
    botaoCancelar.className = "cancelar";
    botaoCancelar.textContent = "Cancelar entrega";
    botaoCancelar.addEventListener("click", () => cancelarEntrega(index));
    item.appendChild(botaoCancelar);

    historico.appendChild(item);
  });
}

function iniciarNovaEntrega() {
  const campos = [
    "cliente",
    "origem",
    "destino",
    "veiculo",
    "tipoCarga",
    "eixos",
    "km",
    "combustivel",
    "consumo",
    "pedagio",
    "outras",
    "valorCobrado",
  ];

  campos.forEach((id) => {
    document.getElementById(id).value = "";
  });

  document.getElementById("valor").innerText = "R$ 0,00";
  document.getElementById("custo").innerText = "R$ 0,00";
  document.getElementById("lucro").innerText = "R$ 0,00";
  document.getElementById("margem").innerText = "0%";
  document
    .getElementById("lucro")
    .classList.remove("lucro-positivo", "lucro-negativo");

  ultimaEntrega = null;
}

document.querySelectorAll('a[href="#nova-entrega"]').forEach((atalho) => {
  atalho.addEventListener("click", iniciarNovaEntrega);
});

const formularioEntrega = document.getElementById("form-entrega");

formularioEntrega.addEventListener("submit", (evento) => {
  evento.preventDefault();
  calcular();
});

formularioEntrega.addEventListener("input", (evento) => {
  if (evento.target.matches("input, select")) {
    invalidarResultado();
  }
});

formularioEntrega.addEventListener("change", (evento) => {
  if (evento.target.matches("input, select")) {
    invalidarResultado();
  }
});

document.getElementById("salvar").addEventListener("click", salvarEntrega);

function exportarBackup() {
  const entregas = lerEntregas();

  if (!Array.isArray(entregas)) {
    alert("O histórico está inválido. Importe um backup válido antes de exportar.");
    return;
  }

  if (entregas.length === 0) {
    alert("Não existem entregas para exportar.");
    return;
  }

  const dados = JSON.stringify(entregas, null, 2);

  const arquivo = new Blob([dados], { type: "application/json" });

  const url = URL.createObjectURL(arquivo);

  const link = document.createElement("a");

  const data = new Date().toISOString().slice(0, 10);

  link.href = url;

  link.download = `parana-log-backup-${data}.json`;

  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

  alert("Backup exportado com sucesso!");
}

function selecionarBackup() {
  document.getElementById("arquivoBackup").click();
}

function importarBackup(evento) {
  const arquivo = evento.target.files[0];

  if (!arquivo) return;

  if (arquivo.size > TAMANHO_MAXIMO_BACKUP) {
    alert("O arquivo excede o limite de 2 MB.");
    evento.target.value = "";
    return;
  }

  const leitor = new FileReader();

  leitor.onerror = function () {
    alert("Não foi possível ler o arquivo selecionado.");
    evento.target.value = "";
  };

  leitor.onload = function () {
    try {
      const dados = JSON.parse(leitor.result);

      if (!validarBackup(dados)) {
        throw new Error("Formato inválido");
      }

      const confirmou = confirm(
        "Deseja restaurar este backup? " +
          "As entregas atuais serão substituídas.",
      );

      if (!confirmou) return;

      if (!gravarEntregas(dados)) return;

      ultimaEntrega = null;
      invalidarResultado();
      mostrarHistorico();
      alert("Backup restaurado com sucesso!");
    } catch (erro) {
      alert("Não foi possível importar o backup. Confira o formato do arquivo.");
    } finally {
      evento.target.value = "";
    }
  };

  leitor.readAsText(arquivo);
}

document
  .getElementById("exportarBackup")
  .addEventListener("click", exportarBackup);

document
  .getElementById("importarBackup")
  .addEventListener("click", selecionarBackup);

document
  .getElementById("arquivoBackup")
  .addEventListener("change", importarBackup);

mostrarHistorico();

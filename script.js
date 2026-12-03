const CHAVE = "+5541998128497";
const NOME = "Leandro Massuquetto";
const CIDADE = "CURITIBA";

let ultimaEntrega = null;

function crc16(str) {
  let crc = 0xffff;

  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;

    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc <<= 1;
      }

      crc &= 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function campo(id, valor) {
  return id + String(valor.length).padStart(2, "0") + valor;
}

function gerarPix(valor) {
  if (typeof valor !== "string" || !/^\d{1,10}\.\d{2}$/.test(valor)) {
    throw new Error("Valor fora do formato aceito pelo campo 54 do PIX.");
  }

  const merchantAccountInformation =
    campo("00", "BR.GOV.BCB.PIX") + campo("01", CHAVE);

  let payload =
    campo("00", "01") +
    campo("26", merchantAccountInformation) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", valor) +
    campo("58", "BR") +
    campo("59", NOME) +
    campo("60", CIDADE) +
    campo("62", campo("05", "***")) +
    "6304";

  payload += crc16(payload);

  return payload;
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

function calcular() {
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

  const pixElemento = document.getElementById("pix");

  const qr = document.getElementById("qr");

  const aviso = document.getElementById("aviso");

  if (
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
      "Confira os valores informados. Use vírgula nos centavos e ponto para separar milhares.",
    );

    return;
  }

  const valorFormatado = valorCobrado.toFixed(2);

  if (!/^\d{1,10}\.\d{2}$/.test(valorFormatado)) {
    alert("O valor cobrado excede o limite aceito pelo QR Code PIX.");
    return;
  }

  const pedagioTotal = isNaN(pedagio) ? 0 : pedagio;

  const outrasDespesas = isNaN(outras) ? 0 : outras;

  const litros = km / consumo;

  const custoCombustivel = litros * diesel;

  const custoTotal = custoCombustivel + pedagioTotal + outrasDespesas;

  const lucro = valorCobrado - custoTotal;

  const margem = valorCobrado > 0 ? (lucro / valorCobrado) * 100 : 0;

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

  const payload = gerarPix(valorFormatado);

  pixElemento.innerText = payload;

  const codigoQR = qrcode(0, "M");
  codigoQR.addData(payload, "Byte");
  codigoQR.make();
  qr.src = codigoQR.createDataURL(4, 4);

  qr.removeAttribute("hidden");
  pixElemento.removeAttribute("hidden");

  aviso.style.display = "none";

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

function validarEntrega(entrega) {
  if (!entrega || typeof entrega !== "object" || Array.isArray(entrega)) {
    throw new Error("Registro de entrega inválido.");
  }

  const camposTexto = [
    "cliente", "origem", "destino", "veiculo", "tipoCarga", "eixos", "data",
  ];
  const camposNumericos = [
    "km", "diesel", "consumo", "pedagio", "outras", "valorCobrado",
    "valorEntrega", "custoCombustivel", "custoTotal", "lucro", "margem",
  ];
  const camposPermitidos = new Set([...camposTexto, ...camposNumericos]);

  for (const campo of Object.keys(entrega)) {
    if (!camposPermitidos.has(campo)) {
      throw new Error("O backup contém campos não reconhecidos. Nenhum dado foi importado.");
    }
  }

  const registro = {};

  camposTexto.forEach((campo) => {
    const valor = entrega[campo];
    if (typeof valor !== "string" || valor.length > 500) {
      throw new Error("Campo de texto ausente ou inválido no backup.");
    }
    registro[campo] = valor;
  });

  camposNumericos.forEach((campo) => {
    const valor = entrega[campo];
    if (valor !== undefined) {
      if (typeof valor !== "number" || !Number.isFinite(valor)) {
        throw new Error("Campo numérico inválido no backup.");
      }
      registro[campo] = valor;
    }
  });

  const valorCobrado = registro.valorCobrado ?? registro.valorEntrega;
  if (typeof valorCobrado !== "number" || !Number.isFinite(valorCobrado) || valorCobrado <= 0) {
    throw new Error("Valor cobrado ausente ou inválido no backup.");
  }

  const camposNaoNegativos = [
    "km", "diesel", "consumo", "pedagio", "outras",
    "custoCombustivel", "custoTotal",
  ];
  camposNaoNegativos.forEach((campo) => {
    if (typeof registro[campo] !== "number" || registro[campo] < 0) {
      throw new Error("Valor numérico ausente ou inválido no backup.");
    }
  });

  if (registro.km <= 0 || registro.diesel <= 0 || registro.consumo <= 0) {
    throw new Error("Distância, preço do diesel e consumo devem ser maiores que zero.");
  }

  return registro;
}

function lerEntregas() {
  const conteudo = localStorage.getItem("entregas");

  if (conteudo === null) {
    return [];
  }

  let dados;
  try {
    dados = JSON.parse(conteudo);
  } catch (erro) {
    throw new Error("O histórico salvo está corrompido. Os dados originais foram preservados.");
  }

  if (!Array.isArray(dados) || dados.length > 5000) {
    throw new Error("O histórico salvo possui um formato inválido.");
  }

  return dados.map(validarEntrega);
}

function salvarEntrega() {
  if (!ultimaEntrega) {
    alert("Calcule uma entrega primeiro!");
    return;
  }

  try {
    const entregasSalvas = lerEntregas();
    entregasSalvas.push(validarEntrega(ultimaEntrega));
    localStorage.setItem("entregas", JSON.stringify(entregasSalvas));
    alert("Entrega salva com sucesso!");
    mostrarHistorico();
  } catch (erro) {
    alert(erro.message || "Não foi possível salvar a entrega. Verifique o espaço disponível no navegador.");
  }
}

function cancelarEntrega(index) {
  const confirmou = confirm("Deseja realmente cancelar esta entrega?");

  if (!confirmou) {
    return;
  }

  try {
    const entregas = lerEntregas();

    if (!Number.isInteger(index) || index < 0 || index >= entregas.length) {
      throw new Error("A entrega selecionada não existe.");
    }

    entregas.splice(index, 1);
    localStorage.setItem("entregas", JSON.stringify(entregas));
    mostrarHistorico();
    alert("Entrega cancelada com sucesso!");
  } catch (erro) {
    alert(erro.message || "Não foi possível cancelar a entrega.");
  }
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

  let entregas;
  try {
    entregas = lerEntregas();
  } catch (erro) {
    const falha = document.createElement("p");
    falha.textContent = erro.message || "Não foi possível carregar o histórico.";
    historico.replaceChildren(falha);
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

  const qr = document.getElementById("qr");
  qr.setAttribute("hidden", "");
  qr.removeAttribute("src");

  const pix = document.getElementById("pix");
  pix.textContent = "";
  pix.setAttribute("hidden", "");

  document.getElementById("aviso").style.display = "";
  ultimaEntrega = null;
}

document.querySelectorAll('a[href="#nova-entrega"]').forEach((atalho) => {
  atalho.addEventListener("click", iniciarNovaEntrega);
});

document.getElementById("btn").addEventListener("click", calcular);

document.getElementById("salvar").addEventListener("click", salvarEntrega);

document.getElementById("copiar").addEventListener("click", async function () {
  const textoPix = document.getElementById("pix").innerText;

  if (textoPix.length < 10) {
    alert("Calcule primeiro!");
    return;
  }

  try {
    await navigator.clipboard.writeText(textoPix);

    alert("PIX copiado!");
  } catch (erro) {
    alert("Não foi possível copiar automaticamente.");
  }
});
function exportarBackup() {
  let entregas;

  try {
    entregas = lerEntregas();
  } catch (erro) {
    alert(erro.message || "Não foi possível ler o histórico para exportação.");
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
  URL.revokeObjectURL(url);

  alert("Backup exportado com sucesso!");
}
function selecionarBackup() {
  document.getElementById("arquivoBackup").click();
}

function importarBackup(evento) {
  const arquivo = evento.target.files[0];

  if (!arquivo) {
    return;
  }

  if (arquivo.size > 5 * 1024 * 1024) {
    alert("O arquivo de backup excede o limite de 5 MB.");
    evento.target.value = "";
    return;
  }

  const leitor = new FileReader();

  leitor.onload = function () {
    try {
      const dadosBrutos = JSON.parse(leitor.result);

      if (!Array.isArray(dadosBrutos) || dadosBrutos.length > 5000) {
        throw new Error("O backup deve conter uma lista válida de até 5.000 entregas.");
      }

      const dados = dadosBrutos.map(validarEntrega);
      const confirmou = confirm(
        "Deseja restaurar este backup? " +
          "As entregas atuais serão substituídas.",
      );

      if (!confirmou) {
        return;
      }

      localStorage.setItem("entregas", JSON.stringify(dados));
      mostrarHistorico();
      alert("Backup restaurado com sucesso!");
    } catch (erro) {
      alert(erro.message || "Não foi possível importar o backup.");
    } finally {
      evento.target.value = "";
    }
  };

  leitor.onerror = function () {
    alert("Não foi possível ler o arquivo de backup.");
    evento.target.value = "";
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

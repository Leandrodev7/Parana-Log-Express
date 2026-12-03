const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function criarElemento() {
  return {
    value: "",
    files: [],
    style: {},
    classList: { add() {}, remove() {} },
    addEventListener() {},
    setAttribute() {},
    removeAttribute() {},
    replaceChildren() {},
    appendChild() {},
    append() {},
    click() {},
  };
}

function carregarAplicacao() {
  const elementos = new Map();
  const armazenamento = {
    valor: null,
    gravacoes: 0,
    getItem() { return this.valor; },
    setItem(_chave, valor) {
      this.gravacoes += 1;
      this.valor = valor;
    },
  };

  const document = {
    getElementById(id) {
      if (!elementos.has(id)) elementos.set(id, criarElemento());
      return elementos.get(id);
    },
    querySelectorAll() { return []; },
    createElement() { return criarElemento(); },
  };

  const contexto = vm.createContext({
    document,
    localStorage: armazenamento,
    alert() {},
    confirm() { return true; },
    console,
    URL,
    Blob,
    FileReader: class {},
    navigator: { clipboard: { writeText: async () => {} } },
  });

  const codigo = fs.readFileSync("script.js", "utf8");
  vm.runInContext(codigo, contexto, { filename: "script.js" });
  return contexto;
}

function entregaValida() {
  return {
    cliente: "Cliente teste",
    origem: "Curitiba",
    destino: "Londrina",
    veiculo: "Caminhão",
    tipoCarga: "Peças",
    eixos: "6",
    data: "03/12/2026",
    km: 380,
    diesel: 6.2,
    consumo: 3.1,
    pedagio: 45,
    outras: 0,
    valorCobrado: 1800,
    custoCombustivel: 760,
    custoTotal: 805,
    lucro: 995,
    margem: 55.27,
  };
}

test("PIX gera payload com CRC16 válido", () => {
  const app = carregarAplicacao();
  const payload = app.gerarPix("123.45");
  const conteudoSemCRC = payload.slice(0, -4);
  assert.match(payload, /6304[0-9A-F]{4}$/);
  assert.equal(payload.slice(-4), app.crc16(conteudoSemCRC));
  assert.ok(payload.includes("5406123.45"));
});

test("PIX rejeita valores fora do formato decimal esperado", () => {
  const app = carregarAplicacao();
  for (const valor of ["123", "123,45", "-1.00", "1.2", "123.456", "12345678901.00", 123.45, null]) {
    assert.throws(() => app.gerarPix(valor));
  }
});

test("backup válido é aceito e campos desconhecidos são rejeitados", () => {
  const app = carregarAplicacao();
  assert.equal(app.validarEntrega(entregaValida()).valorCobrado, 1800);
  assert.throws(
    () => app.validarEntrega({ ...entregaValida(), campoInjetado: "<script>" }),
    /campos não reconhecidos/i,
  );
});

test("backup rejeita valores numéricos não finitos e dados obrigatórios ausentes", () => {
  const app = carregarAplicacao();
  assert.throws(
    () => app.validarEntrega({ ...entregaValida(), km: Infinity }),
    /numérico inválido/i,
  );
  const incompleta = entregaValida();
  delete incompleta.consumo;
  assert.throws(() => app.validarEntrega(incompleta), /numérico ausente/i);
});

test("backup legado com valorEntrega continua compatível", () => {
  const app = carregarAplicacao();
  const legado = entregaValida();
  delete legado.valorCobrado;
  legado.valorEntrega = 1800;
  assert.equal(app.validarEntrega(legado).valorEntrega, 1800);
});

test("histórico local corrompido não é sobrescrito durante a leitura", () => {
  const app = carregarAplicacao();
  app.localStorage.valor = "{json quebrado";
  const gravacoesAntes = app.localStorage.gravacoes;
  assert.throws(() => app.lerEntregas(), /corrompido/i);
  assert.equal(app.localStorage.gravacoes, gravacoesAntes);
  assert.equal(app.localStorage.valor, "{json quebrado");
});

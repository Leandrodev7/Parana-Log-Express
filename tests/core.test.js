"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "core.js"), "utf8");
const sandbox = {};
vm.runInNewContext(source, sandbox);
const core = sandbox.ParanaLogCore;

function entregaValida() {
  return {
    cliente: "Cliente teste",
    origem: "Curitiba",
    destino: "Londrina",
    veiculo: "Truck",
    tipoCarga: "Carga Geral",
    eixos: "6",
    km: 400,
    diesel: 6.2,
    consumo: 4,
    pedagio: 80,
    outras: 20,
    valorCobrado: 1500,
    custoCombustivel: 620,
    custoTotal: 720,
    lucro: 780,
    margem: 52,
    data: "17/12/2026, 10:00:00"
  };
}

test("calcula combustível, custo, lucro e margem", () => {
  const result = core.calcularFrete({
    km: 400, diesel: 6.2, consumo: 4,
    pedagio: 80, outras: 20, valorCobrado: 1500
  });
  assert.equal(result.litros, 100);
  assert.equal(result.custoCombustivel, 620);
  assert.equal(result.custoTotal, 720);
  assert.equal(result.lucro, 780);
  assert.equal(result.margem, 52);
});

test("permite prejuízo e calcula margem negativa", () => {
  const result = core.calcularFrete({
    km: 500, diesel: 7, consumo: 3,
    pedagio: 100, outras: 50, valorCobrado: 500
  });
  assert.ok(result.lucro < 0);
  assert.ok(result.margem < 0);
});

test("trata despesas opcionais ausentes como zero", () => {
  const result = core.calcularFrete({
    km: 100, diesel: 6, consumo: 10, valorCobrado: 100
  });
  assert.equal(result.custoTotal, 60);
  assert.equal(result.lucro, 40);
});

test("rejeita distância, consumo, diesel e frete inválidos", () => {
  for (const dados of [
    { km: 0, diesel: 6, consumo: 5, valorCobrado: 100 },
    { km: 10, diesel: 6, consumo: 0, valorCobrado: 100 },
    { km: 10, diesel: -1, consumo: 5, valorCobrado: 100 },
    { km: 10, diesel: 6, consumo: 5, valorCobrado: 0 }
  ]) assert.throws(() => core.calcularFrete(dados));
});

test("rejeita despesas negativas e valores não finitos", () => {
  assert.throws(() => core.calcularFrete({
    km: 10, diesel: 6, consumo: 5, pedagio: -1, valorCobrado: 100
  }));
  assert.throws(() => core.calcularFrete({
    km: Infinity, diesel: 6, consumo: 5, valorCobrado: 100
  }));
});

test("aceita backup com estrutura e cálculos consistentes", () => {
  assert.equal(core.validarBackup([entregaValida()]), true);
});

test("rejeita backup malformado, campos inválidos e valores excessivos", () => {
  assert.equal(core.validarBackup({}), false);
  assert.equal(core.validarBackup([{ ...entregaValida(), lucro: "780" }]), false);
  assert.equal(core.validarBackup([{ ...entregaValida(), cliente: "x".repeat(301) }]), false);
  assert.equal(core.validarBackup([{ ...entregaValida(), cliente: "<img>" }]), true);
  assert.equal(core.validarBackup([{ ...entregaValida(), km: 1e13 }]), false);
});

test("rejeita backup com lucro, margem ou custos adulterados", () => {
  for (const alteracao of [
    { custoCombustivel: 500 },
    { custoTotal: 600 },
    { lucro: 900 },
    { margem: 60 }
  ]) {
    assert.equal(core.validarBackup([{ ...entregaValida(), ...alteracao }]), false);
  }
});

test("respeita limite de 5.000 registros", () => {
  assert.equal(core.validarBackup(Array(5001).fill(entregaValida())), false);
});

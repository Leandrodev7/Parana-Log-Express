(function (root) {
  "use strict";

  const LIMITE_ENTREGAS = 5000;
  const LIMITE_TEXTO = 300;
  const LIMITE_NUMERO = 1e12;

  const CAMPOS_TEXTO = [
    "cliente", "origem", "destino", "veiculo",
    "tipoCarga", "eixos", "data"
  ];
  const CAMPOS_NUMERO = [
    "km", "diesel", "consumo", "pedagio", "outras",
    "valorCobrado", "custoCombustivel", "custoTotal",
    "lucro", "margem"
  ];

  function valoresCompatíveis(valor, esperado) {
    const tolerancia = Math.max(0.01, Math.abs(esperado) * 1e-9);
    return Math.abs(valor - esperado) <= tolerancia;
  }

  function calcularFrete(dados) {
    const obrigatorios = [
      dados.km, dados.diesel, dados.consumo, dados.valorCobrado
    ];
    const opcionais = [dados.pedagio ?? 0, dados.outras ?? 0];

    if (![...obrigatorios, ...opcionais].every(Number.isFinite)) {
      throw new TypeError("Informe valores numéricos válidos.");
    }
    if (dados.km <= 0 || dados.diesel <= 0 ||
        dados.consumo <= 0 || dados.valorCobrado <= 0 ||
        opcionais.some((valor) => valor < 0)) {
      throw new RangeError("Os valores informados estão fora do intervalo permitido.");
    }
    if ([...obrigatorios, ...opcionais].some((valor) => valor > LIMITE_NUMERO)) {
      throw new RangeError("Um ou mais valores excedem o limite permitido.");
    }

    const litros = dados.km / dados.consumo;
    const custoCombustivel = litros * dados.diesel;
    const custoTotal = custoCombustivel + opcionais[0] + opcionais[1];
    const lucro = dados.valorCobrado - custoTotal;
    const margem = (lucro / dados.valorCobrado) * 100;
    const resultados = [litros, custoCombustivel, custoTotal, lucro, margem];

    if (!resultados.every(Number.isFinite) ||
        resultados.some((valor) => Math.abs(valor) > LIMITE_NUMERO)) {
      throw new RangeError("O resultado ultrapassa o limite numérico permitido.");
    }

    return { litros, custoCombustivel, custoTotal, lucro, margem };
  }

  function validarBackup(dados) {
    if (!Array.isArray(dados) || dados.length > LIMITE_ENTREGAS) return false;

    return dados.every((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return false;

      if (!CAMPOS_TEXTO.every((campo) =>
        typeof item[campo] === "string" && item[campo].length <= LIMITE_TEXTO
      )) return false;

      if (!CAMPOS_NUMERO.every((campo) =>
        typeof item[campo] === "number" &&
        Number.isFinite(item[campo]) &&
        Math.abs(item[campo]) <= LIMITE_NUMERO
      )) return false;

      try {
        const esperado = calcularFrete(item);
        return valoresCompatíveis(item.custoCombustivel, esperado.custoCombustivel) &&
          valoresCompatíveis(item.custoTotal, esperado.custoTotal) &&
          valoresCompatíveis(item.lucro, esperado.lucro) &&
          valoresCompatíveis(item.margem, esperado.margem);
      } catch (erro) {
        return false;
      }
    });
  }

  root.ParanaLogCore = Object.freeze({
    validarBackup,
    calcularFrete,
    limiteEntregas: LIMITE_ENTREGAS
  });
})(globalThis);

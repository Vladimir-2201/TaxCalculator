const $ = (id) => document.getElementById(id);

// -------------------------
// Decimal helpers
// -------------------------
const D = (v) => new Decimal(v || 0);

function round2(x) {
  return new Decimal(x).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

// -------------------------
// Formatter (только вывод)
// -------------------------
const formatter = new Intl.NumberFormat('ru-RU', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

function format(x) {
  if (x === null || x === undefined || x === "") return "—";
  return formatter.format(new Decimal(x).toNumber());
}

// -------------------------
// Установка значения + цвет
// -------------------------
function setValue(id, value) {
  const el = $(id);

  if (value === null || value === undefined || value === "") {
    el.textContent = "—";
    el.classList.remove("text-danger");
    return;
  }

  const num = new Decimal(value);

  el.textContent = format(num);

  if (num.isNegative()) {
    el.classList.add("text-danger");
  } else {
    el.classList.remove("text-danger");
  }
}

// -------------------------
// Calculations
// -------------------------
function forward({ net, fee, np, vat }) {
  net = D(net);
  fee = D(fee);
  np = D(np);
  vat = D(vat);

  let withFee = round2(net.div(Decimal.sub(1, fee.div(100))));
  let withNp = round2(withFee.div(Decimal.sub(1, np.div(100))));
  let withVat = round2(withNp.mul(Decimal.add(1, vat.div(100))));

  return { withFee, withNp, withVat };
}

function backward({ gross, fee, np, vat }) {
  gross = D(gross);
  fee = D(fee);
  np = D(np);
  vat = D(vat);

  let withoutVat = round2(gross.div(Decimal.add(1, vat.div(100))));
  let withoutNp = round2(withoutVat.mul(Decimal.sub(1, np.div(100))));
  let net = round2(withoutNp.mul(Decimal.sub(1, fee.div(100))));

  return { withoutVat, withoutNp, net };
}

// -------------------------
// State
// -------------------------
let lastChanged = "net";

// -------------------------
// Render
// -------------------------
function render() {
  const net = $("netAmount").value;
  const gross = $("grossAmount").value;
  const vat = $("vat").value;
  const np = $("np").value;
  const fee = $("fee").value;

  if (!vat || !np || fee === "") return;

  // -------------------------
  // FORWARD
  // -------------------------
  if (net && lastChanged === "net") {
    const res = forward({
      net,
      fee,
      np,
      vat
    });

    setValue("r1", res.withFee);
    setValue("r2", res.withNp);
    setValue("r3", res.withVat);
    setValue("rFinal", res.withVat);

    // обратка (визуальная)
    setValue("r4", res.withNp);
    setValue("r5", res.withFee);
    setValue("r6", net);
    setValue("rFinal2", net);
  }

  // -------------------------
  // BACKWARD
  // -------------------------
  if (gross && lastChanged === "gross") {
    const res = backward({
      gross,
      fee,
      np,
      vat
    });

    setValue("r4", res.withoutVat);
    setValue("r5", res.withoutNp);
    setValue("r6", res.net);
    setValue("rFinal2", res.net);

    // пересчёт прямого
    const fwd = forward({
      net: res.net,
      fee,
      np,
      vat
    });

    setValue("r1", fwd.withFee);
    setValue("r2", fwd.withNp);
    setValue("r3", fwd.withVat);
    setValue("rFinal", fwd.withVat);
  }
}

// -------------------------
// Events
// -------------------------
$("netAmount").addEventListener("input", () => {
  lastChanged = "net";
  $("grossAmount").value = "";
  render();
});

$("grossAmount").addEventListener("input", () => {
  lastChanged = "gross";
  $("netAmount").value = "";
  render();
});

$("vat").addEventListener("change", render);
$("np").addEventListener("change", render);
$("fee").addEventListener("input", render);
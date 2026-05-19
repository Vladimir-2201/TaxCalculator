const $ = (id) => document.getElementById(id);

// -------------------------
// Decimal helpers
// -------------------------
const D = (v) => new Decimal(v || 0);

function round2(x) {
  return new Decimal(x).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

// -------------------------
// Formatter (вывод результатов)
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
// Работа с полями ввода
// -------------------------
function getRawValue(el) {
  return el.value.replace(/[\s ]/g, '').replace(',', '.');
}

function formatInputEl(el) {
  const raw = getRawValue(el);
  const num = parseFloat(raw);
  if (!isNaN(num) && raw !== '') {
    el.value = formatter.format(num);
  }
}

function formatInputLive(el) {
  const cursorPos = el.selectionStart;
  const oldVal = el.value;

  // Count significant chars (digits, comma, period) before cursor for cursor restoration
  let sigBefore = 0;
  for (let i = 0; i < cursorPos; i++) {
    if (/[\d,.]/.test(oldVal[i])) sigBefore++;
  }

  // Strip thousands separators, keep digits, comma, period
  const stripped = oldVal.replace(/[^\d,.]/g, '');
  if (stripped === '') return;

  const decSepIdx = stripped.search(/[,.]/);
  const hasDecimal = decSepIdx !== -1;
  const intPart = hasDecimal ? stripped.slice(0, decSepIdx) : stripped;
  const decPart = hasDecimal ? stripped.slice(decSepIdx + 1) : '';

  if (intPart === '') return;

  const intNum = parseInt(intPart, 10);
  const intFormatted = isNaN(intNum) ? intPart :
    new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(intNum);

  const newVal = hasDecimal ? intFormatted + ',' + decPart : intFormatted;

  if (newVal === oldVal) return;
  el.value = newVal;

  // Restore cursor: place after same count of significant chars
  let newPos = newVal.length;
  if (sigBefore > 0) {
    let sig = 0;
    for (let i = 0; i < newVal.length; i++) {
      if (/[\d,]/.test(newVal[i])) sig++;
      if (sig === sigBefore) { newPos = i + 1; break; }
    }
  } else {
    newPos = 0;
  }

  el.setSelectionRange(newPos, newPos);
}

// -------------------------
// Пропись числа
// -------------------------
function numberToWords(num) {
  const n = parseFloat(num);
  if (isNaN(n) || n < 0) return "";

  const int = Math.floor(n);
  const frac = Math.round((n - int) * 100);

  const onesMasc = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const onesFem  = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const teens = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
                 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const tens  = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят',
                 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const hunds = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот',
                 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

  function chunk(n, fem) {
    if (n === 0) return [];
    const parts = [];
    const h   = Math.floor(n / 100);
    const rem = n % 100;
    if (h) parts.push(hunds[h]);
    if (rem >= 10 && rem < 20) {
      parts.push(teens[rem - 10]);
    } else {
      const t = Math.floor(rem / 10);
      const o = rem % 10;
      if (t) parts.push(tens[t]);
      if (o) parts.push(fem ? onesFem[o] : onesMasc[o]);
    }
    return parts;
  }

  function decline(n, forms) {
    const mod10  = n % 10;
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 19) return forms[2];
    if (mod10 === 1) return forms[0];
    if (mod10 >= 2 && mod10 <= 4) return forms[1];
    return forms[2];
  }

  const parts = [];
  const billions  = Math.floor(int / 1000000000);
  const millions  = Math.floor((int % 1000000000) / 1000000);
  const thousands = Math.floor((int % 1000000) / 1000);
  const rest      = int % 1000;

  if (billions)  { parts.push(...chunk(billions,  false)); parts.push(decline(billions,  ['миллиард', 'миллиарда', 'миллиардов'])); }
  if (millions)  { parts.push(...chunk(millions,  false)); parts.push(decline(millions,  ['миллион',  'миллиона',  'миллионов']));  }
  if (thousands) { parts.push(...chunk(thousands, true));  parts.push(decline(thousands, ['тысяча',   'тысячи',    'тысяч']));      }
  if (rest)      { parts.push(...chunk(rest, false)); }
  if (int === 0) parts.push('ноль');

  parts.push(decline(int, ['рубль', 'рубля', 'рублей']));

  if (frac > 0) {
    parts.push(String(frac).padStart(2, '0'));
    parts.push(decline(frac, ['копейка', 'копейки', 'копеек']));
  }

  const result = parts.join(' ');
  return result.charAt(0).toUpperCase() + result.slice(1);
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

function setWords(id, numericValue) {
  const el = $(id);
  if (!el) return;
  if (numericValue === null || numericValue === undefined) {
    el.textContent = "";
    return;
  }
  el.textContent = numberToWords(numericValue);
}

function updateInputWords(inputEl, wordsId) {
  const raw = getRawValue(inputEl);
  const num = parseFloat(raw);
  const el  = $(wordsId);
  if (!el) return;
  if (raw === '' || isNaN(num)) {
    el.textContent = "(сумма не указана)";
  } else {
    el.textContent = numberToWords(num);
  }
}

// -------------------------
// Calculations
// -------------------------
function forward({ net, fee, np, vat }) {
  net = D(net); fee = D(fee); np = D(np); vat = D(vat);
  let withFee = round2(net.div(Decimal.sub(1, fee.div(100))));
  let withNp  = round2(withFee.div(Decimal.sub(1, np.div(100))));
  let withVat = round2(withNp.mul(Decimal.add(1, vat.div(100))));
  return { withFee, withNp, withVat };
}

function backward({ gross, fee, np, vat }) {
  gross = D(gross); fee = D(fee); np = D(np); vat = D(vat);
  let withoutVat = round2(gross.div(Decimal.add(1, vat.div(100))));
  let withoutNp  = round2(withoutVat.mul(Decimal.sub(1, np.div(100))));
  let net        = round2(withoutNp.mul(Decimal.sub(1, fee.div(100))));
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
  const net   = getRawValue($("netAmount"));
  const gross = getRawValue($("grossAmount"));
  const vat   = $("vat").value;
  const np    = $("np").value;
  const fee   = $("fee").value;

  if (!vat || !np || fee === "") return;

  // FORWARD
  if (net && lastChanged === "net") {
    const res = forward({ net, fee, np, vat });
    setValue("r1", res.withFee);
    setValue("r2", res.withNp);
    setValue("r3", res.withVat);
    setValue("rFinal", res.withVat);
    setWords("rFinalWords", res.withVat.toNumber());

    setValue("r4", res.withNp);
    setValue("r5", res.withFee);
    setValue("r6", net);
    setValue("rFinal2", net);
    setWords("rFinal2Words", parseFloat(net));
  }

  // BACKWARD
  if (gross && lastChanged === "gross") {
    const res = backward({ gross, fee, np, vat });
    setValue("r4", res.withoutVat);
    setValue("r5", res.withoutNp);
    setValue("r6", res.net);
    setValue("rFinal2", res.net);
    setWords("rFinal2Words", res.net.toNumber());

    const fwd = forward({ net: res.net, fee, np, vat });
    setValue("r1", fwd.withFee);
    setValue("r2", fwd.withNp);
    setValue("r3", fwd.withVat);
    setValue("rFinal", fwd.withVat);
    setWords("rFinalWords", fwd.withVat.toNumber());
  }
}

// -------------------------
// Events
// -------------------------
const netInput   = $("netAmount");
const grossInput = $("grossAmount");

netInput.addEventListener('focus', function () {
  const raw = getRawValue(this);
  if (raw) this.value = raw;
  this.select();
});
netInput.addEventListener('blur', function () { formatInputEl(this); });
netInput.addEventListener("input", () => {
  formatInputLive(netInput);
  lastChanged = "net";
  grossInput.value = "";
  $("grossAmountWords").textContent = "(сумма не указана)";
  updateInputWords(netInput, "netAmountWords");
  render();
});

grossInput.addEventListener('focus', function () {
  const raw = getRawValue(this);
  if (raw) this.value = raw;
  this.select();
});
grossInput.addEventListener('blur', function () { formatInputEl(this); });
grossInput.addEventListener("input", () => {
  formatInputLive(grossInput);
  lastChanged = "gross";
  netInput.value = "";
  $("netAmountWords").textContent = "(сумма не указана)";
  updateInputWords(grossInput, "grossAmountWords");
  render();
});

$("vat").addEventListener("change", render);
$("np").addEventListener("change", render);
$("fee").addEventListener("input", render);

// Инициализация прописей
updateInputWords(netInput,   "netAmountWords");
updateInputWords(grossInput, "grossAmountWords");

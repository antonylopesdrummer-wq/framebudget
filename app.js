'use strict';

// The planner keeps edits in memory. A JSON file is the portable project.
const byId = (id) => document.getElementById(id);
const icons = {
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4',
  reset: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  plus: 'M12 4v16M4 12h16',
  duplicate: 'M8 8h12v12H8zM4 15V4h11',
  remove: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7m4-7v7',
};
const copy = {
  pt: {
    load: 'Abrir JSON',
    save: 'Salvar JSON',
    csv: 'Exportar CSV',
    reset: 'Restaurar exemplo',
    title: 'Orçamento de vídeo com IA',
    intro: 'Planeje as cenas, as variações e o custo de cada tentativa.',
    used: 'Créditos previstos',
    value: 'Custo estimado',
    extra: 'Recarga necessária',
    budget: 'Saldo de créditos',
    packCredits: 'Créditos por pacote',
    packUsd: 'Pacote em USD',
    rateHint: 'Os preços do exemplo são fictícios. Use os valores do seu plano.',
    shots: 'Cenas',
    labels: [
      'Nome da cena',
      'Duração (s)',
      'Versões',
      'Tentativas',
      'Créd. / geração',
      'Subtotal',
      '',
    ],
    add: 'Adicionar cena',
    newShot: 'Nova cena',
    duplicate: 'Duplicar cena',
    remove: 'Remover cena',
    countTitle: 'Como preencher',
    countTip:
      'Conte a primeira geração como uma tentativa por versão. Informe os créditos de uma geração completa e atualize esse valor se a duração mudar.',
    whatif: 'E se precisar de mais uma tentativa?',
    again: (credits, usd, total) =>
      'Mais uma geração por versão somaria ' +
      credits +
      ' créditos (' +
      usd +
      '). O total passaria para ' +
      total +
      '.',
    tooMany: 'O cenário extra ultrapassa o limite de 100 tentativas por versão.',
    of: 'de',
    unit: 'por crédito',
    remaining: 'créditos restantes',
    due: 'créditos em falta',
    renders: 'gerações',
    oneRender: 'geração',
    oneLeft: 'crédito restante',
    oneDue: 'crédito em falta',
    enough: 'Saldo suficiente',
    packs: (n) => (n === 1 ? '1 pacote extra' : num(n) + ' pacotes extras'),
    seconds: 's de material final',
    privacy: 'Seu plano fica nesta aba. Salve o JSON antes de sair.',
    confirm: 'Substituir o plano atual? Salve o JSON primeiro se quiser manter suas edições.',
    invalid:
      'Verifique os campos marcados. Use números inteiros e até duas casas decimais no preço.',
    overflow: 'Valor fora da faixa de cálculo. Diminua o preço ou a quantidade de gerações.',
    fileError: 'Não foi possível abrir esse plano. Use um JSON do Framebudget de até 1 MB.',
    sampleNames: ['Cena de abertura', 'Detalhe do produto', 'Encerramento'],
    lang: 'Switch to English',
  },
  en: {
    load: 'Open JSON',
    save: 'Save JSON',
    csv: 'Export CSV',
    reset: 'Restore example',
    title: 'AI video budget',
    intro: 'Plan each shot, its variations and the cost of every take.',
    used: 'Projected credits',
    value: 'Estimated cost',
    extra: 'Top-up needed',
    budget: 'Available credits',
    packCredits: 'Credits per pack',
    packUsd: 'Pack price in USD',
    rateHint: 'The example uses fictional prices. Enter the values from your plan.',
    shots: 'Shots',
    labels: ['Shot name', 'Length (s)', 'Versions', 'Attempts', 'Credits / render', 'Subtotal', ''],
    add: 'Add shot',
    newShot: 'New shot',
    duplicate: 'Duplicate shot',
    remove: 'Remove shot',
    countTitle: 'How to count takes',
    countTip:
      'Include the first render in the attempts per version. Enter credits for a full render and adjust that figure if the duration changes.',
    whatif: 'What if you need one more take?',
    again: (credits, usd, total) =>
      'One extra take per version would add ' +
      credits +
      ' credits (' +
      usd +
      '), bringing the total to ' +
      total +
      '.',
    tooMany: 'This scenario exceeds 100 attempts per version.',
    of: 'of',
    unit: 'per credit',
    remaining: 'credits left',
    due: 'credits short',
    renders: 'renders',
    oneRender: 'render',
    oneLeft: 'credit left',
    oneDue: 'credit short',
    enough: 'Balance covers the plan',
    packs: (n) => (n === 1 ? '1 extra pack' : num(n) + ' extra packs'),
    seconds: 's of final footage',
    privacy: 'Your plan lives in this tab. Save the JSON before leaving.',
    confirm: 'Replace the current plan? Save a JSON copy first to keep your edits.',
    invalid:
      'Check the highlighted fields. Use whole numbers and up to two decimal places for the price.',
    overflow: 'Amount exceeds supported precision. Reduce the price or render count.',
    fileError: 'Could not open this plan. Use a Framebudget JSON file up to 1 MB.',
    sampleNames: ['Opening shot', 'Product detail', 'Closing shot'],
    lang: 'Mudar para português',
  },
};
let language = navigator.language?.startsWith('pt') ? 'pt' : 'en';
let t = copy[language];
let changed = false;
let sample = true;
const rates = ['budget', 'packCredits', 'packUsd'];
const keys = ['name', 'seconds', 'versions', 'attempts', 'credits'];
const limits = [null, [1, 3600], [1, 100], [1, 100], [0, 100000]];
const locale = () => (language === 'pt' ? 'pt-BR' : 'en-US');
const num = (value) => value.toLocaleString(locale());
const usd = (value, digits = 2) =>
  value.toLocaleString(locale(), {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  });
const set = (id, text) => {
  byId(id).textContent = text;
};
function addIcon(btn, name) {
  const ns = 'http://www.w3.org/2000/svg';
  const icon = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', icons[name]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.append(path);
  btn.prepend(icon);
}
function paintLabels() {
  document.documentElement.lang = locale();
  document.title = t.title + ' · Framebudget';
  document.querySelectorAll('[data-t]').forEach((el) => {
    el.textContent = t[el.dataset.t];
  });
  set('lang', language === 'pt' ? 'EN' : 'PT');
  for (const id of ['lang', 'load', 'save']) {
    byId(id).setAttribute('aria-label', t[id]);
    byId(id).title = t[id];
  }
  byId('titles').replaceChildren(
    ...t.labels.map((text) => {
      const span = document.createElement('span');
      span.textContent = text;
      return span;
    }),
  );
}
function readShot(row) {
  return Object.fromEntries(
    keys.map((key) => {
      const el = row.querySelector('[name="' + key + '"]');
      return [key, key === 'name' ? el.value : el.valueAsNumber];
    }),
  );
}
function readPlan() {
  const plan = Object.fromEntries(rates.map((key) => [key, byId(key).valueAsNumber]));
  plan.shots = Array.from(byId('rows').children, readShot);
  return plan;
}
function refreshRows() {
  const rows = byId('rows').children;
  set('length', rows.length);
  byId('add').disabled = rows.length >= 100;
  Array.from(rows).forEach((row, i) => {
    const index = String(i + 1).padStart(2, '0');
    row.querySelector('label').dataset.index = index;
    row.querySelectorAll('label').forEach((label, k) => {
      label.querySelector('span').textContent = t.labels[k];
      label.querySelector('input').setAttribute('aria-label', t.labels[k] + ' · ' + index);
    });
    for (const action of ['duplicate', 'remove']) {
      const button = row.querySelector('.' + action);
      button.disabled = action === 'remove' ? rows.length === 1 : rows.length >= 100;
      button.title = t[action] + ' ' + index;
      button.setAttribute('aria-label', button.title);
    }
  });
  calculate();
}
function makeRow(shot) {
  const row = document.createElement('div');
  row.className = 'columns shot';
  keys.forEach((key, index) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.name = key;
    input.required = true;
    if (key !== 'name') {
      input.type = 'number';
      input.inputMode = 'numeric';
      [input.min, input.max] = limits[index];
    } else input.type = 'text';
    input.value = shot[key];
    label.append(document.createElement('span'), input);
    row.append(label);
  });
  const amount = document.createElement('div');
  amount.className = 'subtotal';
  amount.append(document.createElement('b'), document.createElement('small'));
  const tools = document.createElement('div');
  tools.className = 'tools';
  for (const action of ['duplicate', 'remove']) {
    const button = document.createElement('button');
    button.className = action;
    addIcon(button, action);
    button.onclick = () => {
      if (action === 'remove') {
        const next = row.nextElementSibling || row.previousElementSibling;
        row.remove();
        next?.querySelector('input').focus();
      } else {
        const clone = makeRow(readShot(row));
        row.after(clone);
        clone.querySelector('input').select();
      }
      changed = true;
      sample = false;
      refreshRows();
    };
    tools.append(button);
  }
  row.append(amount, tools);
  return row;
}
function populate(plan) {
  rates.forEach((key) => {
    byId(key).value = plan[key];
  });
  byId('rows').replaceChildren(...plan.shots.map(makeRow));
  changed = false;
  refreshRows();
}
function example() {
  sample = true;
  populate({
    budget: 1000,
    packCredits: 1200,
    packUsd: 60,
    shots: [
      { name: t.sampleNames[0], seconds: 5, versions: 2, attempts: 3, credits: 40 },
      { name: t.sampleNames[1], seconds: 10, versions: 3, attempts: 2, credits: 80 },
      { name: t.sampleNames[2], seconds: 5, versions: 1, attempts: 2, credits: 40 },
    ],
  });
}
function calculate() {
  const plan = readPlan();
  const boxes = byId('rows').querySelectorAll('.subtotal');
  document.querySelectorAll('[name="name"]').forEach((input) => {
    input.setAttribute(
      'aria-invalid',
      String(!input.value.trim() || Array.from(input.value).length > 80),
    );
  });
  let result;
  try {
    result = Framebudget.estimate(plan);
  } catch (err) {
    set('status', err.message.includes('cent precision') ? t.overflow : t.invalid);
    for (const id of [
      'rate',
      'credits',
      'of',
      'pct',
      'balance',
      'cost',
      'extra',
      'packs',
      'renders',
      'seconds',
      'again',
    ])
      set(id, '—');
    boxes.forEach((box) => {
      box.firstChild.textContent = '—';
      box.lastChild.textContent = '';
    });
    byId('bar').style.width = '0%';
    byId('csv').disabled = byId('save').disabled = true;
    return;
  }
  set('status', '');
  byId('csv').disabled = byId('save').disabled = false;
  const { totalCredits, totalRenders, totalSeconds, balance, packsNeeded, topUpUsd, costUsd } =
    result;
  const percent = plan.budget ? (totalCredits * 100) / plan.budget : null;
  set('credits', num(totalCredits));
  set('of', t.of + ' ' + num(plan.budget));
  set('pct', percent === null ? '—' : num(Math.round(percent * 10) / 10) + '%');
  byId('bar').style.width = Math.min(percent ?? (totalCredits ? 100 : 0), 100) + '%';
  document.querySelector('.summary').classList.toggle('over', balance < 0);
  set(
    'balance',
    num(Math.abs(balance)) +
      ' ' +
      (balance === 1 ? t.oneLeft : balance === -1 ? t.oneDue : balance < 0 ? t.due : t.remaining),
  );
  set('cost', usd(costUsd));
  set('extra', usd(topUpUsd));
  set('renders', num(totalRenders) + ' ' + (totalRenders === 1 ? t.oneRender : t.renders));
  set('packs', packsNeeded ? t.packs(packsNeeded) : t.enough);
  set('seconds', num(totalSeconds) + ' ' + t.seconds);
  set(
    'rate',
    usd(
      plan.packUsd / plan.packCredits,
      Math.min(12, Math.max(6, Math.ceil(Math.log10(plan.packCredits)) + 2)),
    ) +
      ' ' +
      t.unit,
  );
  result.shots.forEach((shot, i) => {
    boxes[i].firstChild.textContent = num(shot.totalCredits) + ' cr';
    boxes[i].lastChild.textContent = usd(shot.costUsd);
  });
  // Ask the same engine to price an additional take, without mutating this plan.
  try {
    if (plan.shots.some((s) => s.attempts >= 100)) set('again', t.tooMany);
    else {
      const extra = Framebudget.estimate({
        ...plan,
        shots: plan.shots.map((s) => ({ ...s, attempts: 1 })),
      });
      const more = Framebudget.estimate({
        ...plan,
        shots: plan.shots.map((s) => ({ ...s, attempts: s.attempts + 1 })),
      });
      set('again', t.again(num(extra.totalCredits), usd(extra.costUsd), usd(more.costUsd)));
    }
  } catch {
    set('again', t.overflow);
  }
}
function download(format) {
  const plan = readPlan();
  const csv = format === 'csv';
  const text = csv ? '\uFEFF' + Framebudget.toCSV(plan) : JSON.stringify(plan, null, 2) + '\n';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([text], { type: csv ? 'text/csv;charset=utf-8' : 'application/json' }),
  );
  link.download = 'framebudget.' + format;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
byId('load').onclick = () => byId('file').click();
byId('file').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 1000000) throw new Error();
    const plan = JSON.parse(await file.text());
    Framebudget.estimate(plan);
    if (changed && !confirm(t.confirm)) return;
    sample = false;
    populate(plan);
  } catch {
    set('status', t.fileError);
  }
};
byId('save').onclick = () => download('json');
byId('csv').onclick = () => download('csv');
byId('add').onclick = () => {
  const row = makeRow({ name: t.newShot, seconds: 5, versions: 1, attempts: 1, credits: 0 });
  byId('rows').append(row);
  sample = false;
  changed = true;
  refreshRows();
  row.querySelector('input').select();
};
byId('reset').onclick = () => {
  if (!changed || confirm(t.confirm)) example();
};
byId('lang').onclick = () => {
  language = language === 'pt' ? 'en' : 'pt';
  t = copy[language];
  paintLabels();
  if (sample) example();
  else refreshRows();
};
document.querySelector('main').addEventListener('input', (event) => {
  if (event.target.type === 'file') return;
  sample = false;
  changed = true;
  calculate();
});
document.querySelectorAll('[data-icon]').forEach((button) => addIcon(button, button.dataset.icon));
paintLabels();
example();

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const els = {
    valor: $('valor'), km: $('km'), clear: $('clear'), themeBtn: $('themeBtn'),
    openCar: $('openCar'), carMeta: $('carMeta'),
    result: $('result'), cur: $('cur'), bigVal: $('bigVal'), hint: $('hint'), exampleBtn: $('exampleBtn'),
    segCusto: $('segCusto'), segSobra: $('segSobra'),
    fuelVal: $('fuelVal'), legMaint: $('legMaint'), maintVal: $('maintVal'),
    legSobra: $('legSobra'), sobraVal: $('sobraVal'),
    costVal: $('costVal'), perKm: $('perKm'), marginVal: $('marginVal'),
    dialog: $('carDialog'), form: $('carForm'), closeSheet: $('closeSheet'), cancelSheet: $('cancelSheet'),
    saveCarBtn: $('saveCar'), errSave: $('errSave'),
    fConsumo: $('fConsumo'), fPreco: $('fPreco'), fManut: $('fManut'),
    ctlConsumo: $('ctlConsumo'), ctlPreco: $('ctlPreco'), ctlManut: $('ctlManut'),
    errConsumo: $('errConsumo'), errPreco: $('errPreco'), errManut: $('errManut'),
  };
  els.big = els.bigVal.parentElement;

  const STORAGE_KEY = 'sobra.carro.v2';
  const LEGACY_KEY = 'sobra.carro.v1';
  const THEME_KEY = 'sobra.tema';
  const DEFAULTS = { consumo: 12, preco: 5.89, manutencao: 0 };
  const EXAMPLE = { valor: '28,60', km: '14,0' };

  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const dec2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dec1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const decMax2 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const dec0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });

  /* Meio centavo arredonda para cima, simétrico para negativos (ex.: 92,5 -> 93; -92,5 -> -93). */
  const round2 = (v) => {
    const s = v < 0 ? -1 : 1;
    return s * Math.round((Math.abs(v) + Number.EPSILON) * 100) / 100;
  };
  const roundDiv = (num, den) => {
    const s = (num < 0) !== (den < 0) ? -1 : 1;
    return s * Math.round(Math.abs(num) / Math.abs(den)) || 0;
  };
  const moneyC = (cents) => {
    const n = cents || 0;
    return (n < 0 ? '−' : '') + brl.format(Math.abs(n) / 100);
  };
  const percentInt = (p) => (p === 0 ? '0%' : `${p < 0 ? '−' : ''}${dec0.format(Math.abs(p))}%`);

  let car = loadCar();

  /* ---------- tema (claro / escuro) ---------- */
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  let themeTimer = 0;

  function applyTheme(theme, persist) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#0C1310' : '#F3F4EF');
    if (els.themeBtn) {
      const label = dark ? 'Mudar para o tema claro' : 'Mudar para o tema escuro';
      els.themeBtn.setAttribute('aria-label', label);
      els.themeBtn.setAttribute('title', label);
    }
    if (persist) {
      try { localStorage.setItem(THEME_KEY, dark ? 'escuro' : 'claro'); } catch (e) { /* segue sem salvar */ }
    }
  }

  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);

  if (els.themeBtn) {
    els.themeBtn.addEventListener('click', () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce) {
        document.documentElement.classList.add('theme-anim');
        window.clearTimeout(themeTimer);
        themeTimer = window.setTimeout(() => document.documentElement.classList.remove('theme-anim'), 320);
      }
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (mqDark) {
    const onSystemChange = (e) => {
      let saved = null;
      try { saved = localStorage.getItem(THEME_KEY); } catch (err) { /* ignora */ }
      if (!saved) applyTheme(e.matches ? 'dark' : 'light', false);
    };
    if (mqDark.addEventListener) mqDark.addEventListener('change', onSystemChange);
    else if (mqDark.addListener) mqDark.addListener(onSystemChange);
  }

  /* ---------- persistência do carro (à prova de falha) ---------- */
  function loadCar() {
    const out = { ...DEFAULTS };
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) raw = localStorage.getItem(LEGACY_KEY);
      if (!raw) return out;
      const p = JSON.parse(raw);
      /* Guarda e usa sempre centavos inteiros (evita valores como 0,004 que
         arredondariam para zero e quebrariam a conta). */
      const cents = (x) => ((typeof x === 'number' || typeof x === 'string') ? Math.round(Number(x) * 100) : NaN);
      const c = cents(p.consumo);
      if (Number.isFinite(c) && c > 0) out.consumo = c / 100;
      const pr = cents(p.preco);
      if (Number.isFinite(pr) && pr > 0) out.preco = pr / 100;
      const m = cents(p.manutencao);
      if (Number.isFinite(m) && m >= 0) out.manutencao = m / 100;
      return out;
    } catch (e) {
      return { ...DEFAULTS };
    }
  }

  function saveCar() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(car)); return true; } catch (e) { return false; }
  }

  /* ---------- números ---------- */
  function parseNum(str) {
    if (typeof str !== 'string') return NaN;
    const s = str.trim().replace(/\s/g, '');
    if (!s) return NaN;
    let t = s;
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    if (!/^-?\d*\.?\d+$/.test(t)) return NaN;
    const v = Number(t);
    return Number.isFinite(v) ? v : NaN;
  }

  /* Máscara automática: o usuário digita só dígitos e a vírgula entra sozinha.
     - valor: 2 casas (2345 -> 23,45)
     - distância: 1 casa (145 -> 14,5 | 140 -> 14,0) */
  function maskDigits(el, decimals, maxDigits) {
    let digits = el.value.replace(/\D/g, '');
    if (!digits) { el.value = ''; return; }
    digits = digits.replace(/^0+(?=\d)/, '');
    if (digits.length > maxDigits) digits = digits.slice(0, maxDigits);
    const n = Number(digits) / Math.pow(10, decimals);
    el.value = decimals === 2 ? dec2.format(n) : dec1.format(n);
  }

  /* ---------- resumo do carro ---------- */
  function renderSummary() {
    const parts = [
      `${decMax2.format(car.consumo)} km/L`,
      `Etanol R$ ${dec2.format(car.preco)}/L`,
    ];
    if (car.manutencao > 0) parts.push(`manutenção R$ ${dec2.format(car.manutencao)}/km`);
    els.carMeta.replaceChildren();
    parts.forEach((text, i) => {
      if (i > 0) els.carMeta.append(' · ');
      const span = document.createElement('span');
      span.className = 'chunk';
      span.textContent = text;
      els.carMeta.append(span);
    });
  }

  /* ---------- ajuste dos números ao cartão ---------- */
  /* Medidor oculto: mede a largura real do texto com a mesma fonte do elemento. */
  const meas = document.createElement('span');
  meas.setAttribute('aria-hidden', 'true');
  meas.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;pointer-events:none;transition:none';
  document.body.appendChild(meas);

  function measureText(el, text, size) {
    const cs = getComputedStyle(el);
    meas.style.fontFamily = cs.fontFamily;
    meas.style.fontWeight = cs.fontWeight;
    meas.style.fontStyle = cs.fontStyle;
    meas.style.fontVariantNumeric = cs.fontVariantNumeric;
    meas.style.letterSpacing = cs.letterSpacing;
    meas.style.fontSize = `${size}px`;
    meas.textContent = text;
    return meas.getBoundingClientRect().width;
  }

  function fitBig() {
    const el = els.big;
    el.style.fontSize = '';
    el.style.flexWrap = '';
    if (!el.clientWidth) return;
    const base = parseFloat(getComputedStyle(el).fontSize);
    const avail = el.clientWidth;
    const text = els.cur.textContent + ' ' + els.bigVal.textContent;
    const curSize = parseFloat(getComputedStyle(els.cur).fontSize);
    const curW = measureText(els.cur, els.cur.textContent, curSize);
    const gap = 6;
    let size = base;
    while (size > 18 && curW + gap + measureText(els.bigVal, els.bigVal.textContent, size) > avail - 1) size -= 1;
    const valW = measureText(els.bigVal, els.bigVal.textContent, size);
    if (size < base) el.style.fontSize = `${size}px`;
    if (curW + gap + valW > avail - 1) el.style.flexWrap = 'wrap';
  }

  function fitStats() {
    const list = [els.costVal, els.perKm, els.marginVal];
    for (const el of list) {
      el.style.fontSize = '';
      el.style.whiteSpace = '';
      el.style.overflowWrap = '';
    }
    if (!list[0].clientWidth) return;
    const base = parseFloat(getComputedStyle(list[0]).fontSize);
    let common = base;
    const cramped = [];
    for (const el of list) {
      const avail = el.clientWidth;
      const text = el.textContent;
      let size = base;
      while (size > 11 && measureText(el, text, size) > avail - 1) size -= 1;
      common = Math.min(common, size);
      cramped.push(measureText(el, text, size) > avail - 1);
    }
    list.forEach((el, i) => {
      if (common < base) el.style.fontSize = `${common}px`;
      if (cramped[i]) {
        el.style.whiteSpace = 'normal';
        el.style.overflowWrap = 'anywhere';
      }
    });
  }

  /* Diminui a fonte do campo só quando o valor não cabe (ex.: 9.999.999,99). */
  function fitInput(el) {
    el.style.fontSize = '';
    if (!el.clientWidth || !el.value) return;
    const base = parseFloat(getComputedStyle(el).fontSize);
    const avail = el.clientWidth;
    let size = base;
    while (size > 15 && measureText(el, el.value, size) > avail - 1) size -= 1;
    if (size < base) el.style.fontSize = `${size}px`;
  }

  function fitNumbers() {
    fitBig();
    fitStats();
    fitInput(els.valor);
    fitInput(els.km);
  }

  /* ---------- cálculo e renderização ---------- */
  function setEmpty(hint) {
    els.result.dataset.state = 'empty';
    els.result.dataset.tone = 'none';
    els.cur.hidden = false;
    els.cur.textContent = 'R$';
    els.bigVal.textContent = '0,00';
    els.hint.textContent = hint;
    els.segCusto.style.width = '0%';
    els.segSobra.style.width = '0%';
    els.fuelVal.textContent = '—';
    els.maintVal.textContent = '—';
    els.sobraVal.textContent = '—';
    els.costVal.textContent = '—';
    els.perKm.textContent = '—';
    els.marginVal.textContent = '—';
    els.perKm.classList.remove('neg');
    els.marginVal.classList.remove('neg');
    fitNumbers();
  }

  function recompute() {
    const hasText = els.valor.value.trim() !== '' || els.km.value.trim() !== '';
    els.clear.hidden = !hasText;

    const valor = parseNum(els.valor.value);
    const km = parseNum(els.km.value);
    const hasV = Number.isFinite(valor) && valor > 0;
    const hasK = Number.isFinite(km) && km > 0;

    if (!hasV || !hasK) {
      setEmpty(hasV ? 'Agora informe a distância em km.'
        : hasK ? 'Agora informe o valor da corrida.'
        : 'Digite o valor e os km da oferta.');
      return;
    }

    /* Conta toda em centavos inteiros (combustível e manutenção são arredondados
       antes de somar): Combustível + Manutenção = Custo e Custo + Sobra = Valor,
       sem erros de ponto flutuante em meio centavo. */
    const valorC = Math.round(valor * 100);
    const kmD = Math.round(km * 10);
    const cc = Math.max(1, Math.round(car.consumo * 100));
    const pc = Math.max(0, Math.round(car.preco * 100));
    const mc = Math.max(0, Math.round(car.manutencao * 100));

    const fuelC = Math.round((kmD * pc * 10) / cc);     // (km/consumo)*preço, em centavos
    const maintC = Math.round((kmD * mc) / 10);         // km*manutenção, em centavos
    const costC = fuelC + maintC;
    const profitC = valorC - costC;
    const perKmC = roundDiv(profitC * 10, kmD);         // sobra por km, em centavos
    const marginPct = roundDiv(profitC * 100, valorC);  // margem, em % inteira
    const hasMaint = mc > 0;

    let sub;
    if (profitC < 0) sub = `Essa oferta não cobre o custo de ${moneyC(costC)}.`;
    else if (profitC === 0) sub = 'Essa oferta só paga o custo. Não sobra nada.';
    else sub = `${moneyC(perKmC)} por km rodado.`;

    els.result.dataset.state = 'ready';
    els.result.dataset.tone = profitC < 0 ? 'bad' : 'ok';

    els.cur.hidden = false;
    els.cur.textContent = profitC < 0 ? '−R$' : 'R$';
    els.bigVal.textContent = dec2.format(Math.abs(profitC) / 100);
    els.hint.textContent = sub;

    const costPct = profitC > 0 ? Math.max(0, Math.min(100, (costC / valorC) * 100)) : 100;
    const sobraPct = profitC > 0 ? Math.max(0, Math.min(100, 100 - costPct)) : 0;
    els.segCusto.style.width = `${costPct}%`;
    els.segSobra.style.width = `${sobraPct}%`;

    els.fuelVal.textContent = moneyC(fuelC);
    els.legMaint.hidden = !hasMaint;
    els.maintVal.textContent = moneyC(maintC);
    els.legSobra.hidden = profitC <= 0;
    els.sobraVal.textContent = moneyC(profitC);

    els.costVal.textContent = moneyC(costC);
    els.perKm.textContent = moneyC(perKmC);
    els.marginVal.textContent = percentInt(marginPct);
    els.perKm.classList.toggle('neg', perKmC < 0);
    els.marginVal.classList.toggle('neg', marginPct < 0);
    fitNumbers();
  }

  /* ---------- campos da oferta ---------- */
  els.valor.addEventListener('input', () => { maskDigits(els.valor, 2, 9); recompute(); });
  els.km.addEventListener('input', () => { maskDigits(els.km, 1, 6); recompute(); });

  els.valor.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); els.km.focus(); }
  });
  els.km.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); els.km.blur(); }
  });

  els.clear.addEventListener('click', () => {
    els.valor.value = '';
    els.km.value = '';
    recompute();
    els.valor.focus();
  });

  els.exampleBtn.addEventListener('click', () => {
    els.valor.value = EXAMPLE.valor;
    els.km.value = EXAMPLE.km;
    recompute();
  });

  /* ---------- folha "Meu carro" ---------- */
  const SHEET_FIELDS = [
    { key: 'consumo', input: els.fConsumo, ctl: els.ctlConsumo, err: els.errConsumo },
    { key: 'preco', input: els.fPreco, ctl: els.ctlPreco, err: els.errPreco },
    { key: 'manutencao', input: els.fManut, ctl: els.ctlManut, err: els.errManut },
  ];

  function clearErrors() {
    for (const f of SHEET_FIELDS) {
      f.err.hidden = true;
      f.err.textContent = '';
      f.ctl.classList.remove('invalid');
      f.input.removeAttribute('aria-invalid');
    }
    els.errSave.hidden = true;
    els.errSave.textContent = '';
  }
  function setError(key, msg) {
    const f = SHEET_FIELDS.find((x) => x.key === key);
    if (!f) return;
    f.err.textContent = msg;
    f.err.hidden = false;
    f.ctl.classList.add('invalid');
    f.input.setAttribute('aria-invalid', 'true');
  }

  function openCarSheet() {
    els.fConsumo.value = decMax2.format(car.consumo);
    els.fPreco.value = dec2.format(car.preco);
    els.fManut.value = dec2.format(car.manutencao);
    clearErrors();
    if (typeof els.dialog.showModal === 'function') els.dialog.showModal();
    else els.dialog.setAttribute('open', '');
    els.fConsumo.focus();
    els.fConsumo.select();
  }
  function closeCarSheet() {
    if (typeof els.dialog.close === 'function') els.dialog.close();
    else els.dialog.removeAttribute('open');
  }

  /* O Salvar não depende do envio nativo do formulário: alguns previews em
     iframe sandbox bloqueiam o submit. O clique no botão e o Enter salvam direto. */
  function saveCarFromSheet() {
    clearErrors();
    const consumoRaw = parseNum(els.fConsumo.value);
    const precoRaw = parseNum(els.fPreco.value);
    const manutRaw = els.fManut.value.trim();
    const manut = manutRaw === '' ? 0 : parseNum(manutRaw);
    const consumo = round2(consumoRaw);
    const preco = round2(precoRaw);

    let firstBad = null;
    const fail = (key, msg, input) => { setError(key, msg); if (!firstBad) firstBad = input; };

    if (!Number.isFinite(consumoRaw) || consumoRaw <= 0) fail('consumo', 'Informe um consumo maior que zero.', els.fConsumo);
    else if (consumo <= 0) fail('consumo', 'Informe um consumo de pelo menos 0,01 km/L.', els.fConsumo);
    else if (consumo > 100) fail('consumo', 'Informe um consumo de até 100 km/L.', els.fConsumo);
    if (!Number.isFinite(precoRaw) || precoRaw <= 0) fail('preco', 'Informe o preço do litro.', els.fPreco);
    else if (preco <= 0) fail('preco', 'Informe um preço de pelo menos R$ 0,01.', els.fPreco);
    else if (preco > 100) fail('preco', 'Informe um preço de até R$ 100 por litro.', els.fPreco);
    if (!Number.isFinite(manut) || manut < 0) fail('manutencao', 'Valor inválido. Use zero ou deixe em branco.', els.fManut);
    else if (manut > 100) fail('manutencao', 'Use um valor de até R$ 100 por km.', els.fManut);

    if (firstBad) { firstBad.focus(); return; }

    const prev = car;
    car = {
      consumo,
      preco,
      manutencao: round2(manut) || 0,
    };
    if (!saveCar()) {
      car = prev;
      els.errSave.textContent = 'Não foi possível salvar neste navegador. Verifique se ele não está em modo privado e tente de novo.';
      els.errSave.hidden = false;
      return;
    }
    renderSummary();
    recompute();
    closeCarSheet();
  }

  els.openCar.addEventListener('click', openCarSheet);
  els.closeSheet.addEventListener('click', closeCarSheet);
  els.cancelSheet.addEventListener('click', closeCarSheet);
  els.saveCarBtn.addEventListener('click', saveCarFromSheet);
  els.dialog.addEventListener('click', (e) => { if (e.target === els.dialog) closeCarSheet(); });
  for (const f of SHEET_FIELDS) {
    f.input.addEventListener('input', () => {
      f.err.hidden = true;
      f.ctl.classList.remove('invalid');
      f.input.removeAttribute('aria-invalid');
      els.errSave.hidden = true;
    });
    f.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveCarFromSheet(); }
    });
  }
  /* Fallback para navegadores que enviam o formulário pelo teclado. */
  els.form.addEventListener('submit', (e) => { e.preventDefault(); saveCarFromSheet(); });

  /* ---------- início ---------- */
  window.addEventListener('resize', fitNumbers);
  renderSummary();
  recompute();

  /* ---------- PWA (fora do file://) ---------- */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();

// FinanzApp — Finanzas Personales

/* ============ CATEGORÍAS ============ */
const CATS = {
  'Alimentación': {
    kw: ['supermercado','mercado','comida','restaurante','almuerzo','desayuno','cena','pollo','carne','pizza','hamburguesa','cafe','coffee','panaderia','verduras','frutas','mariscos','sushi','tacos','sandwich','helado','wingstop','dominos','mcdonald','burger','kfc','subway','oxxo','tianguis'],
    icon: '🍽️', necessary: true, color: '#FF6B6B'
  },
  'Transporte': {
    kw: ['uber','taxi','gasolina','nafta','metro','bus','pasaje','peaje','estacionamiento','didi','cabify','boleto','tren','avion','vuelo','parking','combustible','indriver','autobus'],
    icon: '🚗', necessary: true, color: '#4ECDC4'
  },
  'Vivienda': {
    kw: ['alquiler','renta','hipoteca','agua','luz','electricidad','gas','internet','cable','mantenimiento','condominio','cfe','telmex','izzi','totalplay','megacable'],
    icon: '🏠', necessary: true, color: '#45B7D1'
  },
  'Entretenimiento': {
    kw: ['netflix','spotify','cine','teatro','juego','bar','cerveza','fiesta','amazon prime','disney','hbo','videojuego','concierto','discoteca','club','crunchyroll','youtube premium','apple tv','twitch'],
    icon: '🎮', necessary: false, color: '#96CEB4'
  },
  'Salud': {
    kw: ['medico','doctor','farmacia','medicina','hospital','consulta','dentista','gimnasio','vitaminas','laboratorio','cirugia','nutriologo','psicologo','salud'],
    icon: '💊', necessary: true, color: '#FFEAA7'
  },
  'Educación': {
    kw: ['curso','libro','universidad','colegio','escuela','taller','capacitacion','clase','udemy','platzi','seminario','maestria','certificacion','educacion'],
    icon: '📚', necessary: true, color: '#DDA0DD'
  },
  'Ropa': {
    kw: ['ropa','zapatos','calzado','vestido','camisa','pantalon','tienda','moda','tenis','sneakers','bolsa','accesorios','zara','hm','shein','liverpool'],
    icon: '👕', necessary: false, color: '#F0A500'
  },
  'Servicios': {
    kw: ['telefono','celular','seguro','suscripcion','factura','banco','comision','att','telcel','movistar','credito','tarjeta','membresia'],
    icon: '📱', necessary: true, color: '#6C5CE7'
  },
  'Otros': { kw: [], icon: '📦', necessary: false, color: '#A8A8A8' }
};

/* ============ ESTADO ============ */
let currentPage = 'dashboard';
let currentPeriod = 'month';
let currentType = 'expense';
let currentNecessary = true;
let charts = {};

/* ============ STORAGE ============ */
function getTx() {
  return JSON.parse(localStorage.getItem('finanzapp_v1') || '[]');
}

function saveTx(txs) {
  localStorage.setItem('finanzapp_v1', JSON.stringify(txs));
}

function addTx(tx) {
  const txs = getTx();
  tx.id = Date.now();
  txs.unshift(tx);
  saveTx(txs);
}

function deleteTx(id) {
  saveTx(getTx().filter(t => t.id !== id));
}

/* ============ AUTO-CATEGORIZAR ============ */
function norm(str) {
  return str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function autoCategory(description) {
  const text = norm(description);
  for (const [name, cat] of Object.entries(CATS)) {
    if (name === 'Otros') continue;
    if (cat.kw.some(kw => text.includes(norm(kw)))) return name;
  }
  return 'Otros';
}

/* ============ FECHAS ============ */
function getDateRange(period) {
  const now = new Date();
  let start, end;
  if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (period === 'week') {
    start = new Date(now);
    start.setDate(now.getDate() - now.getDay());
    start.setHours(0, 0, 0, 0);
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } else {
    start = new Date(now.getFullYear(), 0, 1);
    end = new Date(now.getFullYear(), 11, 31);
  }
  return { start, end };
}

function filterByPeriod(txs, period) {
  const { start, end } = getDateRange(period);
  return txs.filter(t => {
    const d = new Date(t.date + 'T12:00:00');
    return d >= start && d <= end;
  });
}

function fmtDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getLast6Months() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      label: d.toLocaleDateString('es-MX', { month: 'short', year: '2-digit' })
    });
  }
  return months;
}

/* ============ FORMATO MONEDA ============ */
function fmt(n) {
  const abs = Math.abs(n);
  const s = new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', minimumFractionDigits: 2
  }).format(abs);
  return n < 0 ? `-${s}` : s;
}

/* ============ TOAST ============ */
let toastTimer;
function showToast(msg, type = 'ok') {
  const t = document.getElementById('toast');
  t.textContent = (type === 'ok' ? '✅ ' : '❌ ') + msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

/* ============ NAVEGACIÓN ============ */
function navigate(page) {
  currentPage = page;
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.querySelectorAll('.mobile-nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  const navEl = document.querySelector(`.nav-item[data-page="${page}"]`);
  if (navEl) navEl.classList.add('active');
  const mobileEl = document.querySelector(`.mobile-nav-item[data-page="${page}"]`);
  if (mobileEl) mobileEl.classList.add('active');
  window.scrollTo(0, 0);
  renderPage(page);
}

function renderPage(page) {
  if (page === 'dashboard') renderDashboard();
  else if (page === 'transactions') renderTransactions();
  else if (page === 'reports') renderReports();
  else if (page === 'analysis') renderAnalysis();
}

/* ============ DASHBOARD ============ */
function renderDashboard() {
  const txs = filterByPeriod(getTx(), currentPeriod);
  const income = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const savings = income - expense;
  const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;

  document.getElementById('kpi-income').textContent = fmt(income);
  document.getElementById('kpi-expense').textContent = fmt(expense);
  document.getElementById('kpi-savings').textContent = fmt(savings);
  document.getElementById('kpi-savings-rate').textContent = `Tasa de ahorro: ${savingsRate}%`;

  const balEl = document.getElementById('kpi-balance');
  balEl.textContent = fmt(savings);
  balEl.style.color = savings >= 0 ? 'var(--income)' : 'var(--expense)';

  renderBarChart(txs, currentPeriod);
  renderCategoryChart(txs);
  renderRecentTx(txs.slice(0, 7));
}

function renderBarChart(txs, period) {
  const ctx = document.getElementById('chart-income-expense');
  if (!ctx) return;
  destroyChart('ie');

  let labels = [], incomeData = [], expenseData = [];

  if (period === 'month') {
    labels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5'];
    incomeData = new Array(5).fill(0);
    expenseData = new Array(5).fill(0);
    txs.forEach(t => {
      const w = Math.min(Math.floor((new Date(t.date + 'T12:00:00').getDate() - 1) / 7), 4);
      if (t.type === 'income') incomeData[w] += t.amount;
      else expenseData[w] += t.amount;
    });
  } else if (period === 'week') {
    labels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    incomeData = new Array(7).fill(0);
    expenseData = new Array(7).fill(0);
    txs.forEach(t => {
      const d = new Date(t.date + 'T12:00:00').getDay();
      if (t.type === 'income') incomeData[d] += t.amount;
      else expenseData[d] += t.amount;
    });
  } else {
    labels = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    incomeData = new Array(12).fill(0);
    expenseData = new Array(12).fill(0);
    txs.forEach(t => {
      const m = new Date(t.date + 'T12:00:00').getMonth();
      if (t.type === 'income') incomeData[m] += t.amount;
      else expenseData[m] += t.amount;
    });
  }

  charts['ie'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Ingresos', data: incomeData, backgroundColor: 'rgba(16,185,129,0.75)', borderRadius: 5, borderSkipped: false },
        { label: 'Gastos', data: expenseData, backgroundColor: 'rgba(239,68,68,0.75)', borderRadius: 5, borderSkipped: false }
      ]
    },
    options: barChartOptions()
  });
}

function renderCategoryChart(txs) {
  const wrap = document.getElementById('chart-categories-wrap');
  const expenses = txs.filter(t => t.type === 'expense');
  const catTotals = {};
  expenses.forEach(t => { catTotals[t.category] = (catTotals[t.category] || 0) + t.amount; });

  const labels = Object.keys(catTotals);
  const data = Object.values(catTotals);
  const colors = labels.map(l => CATS[l]?.color || '#A8A8A8');

  destroyChart('cat');

  if (!labels.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">📊</div><p>Sin gastos en este período</p></div>`;
    return;
  }

  if (!wrap.querySelector('canvas')) {
    wrap.innerHTML = '<canvas id="chart-categories"></canvas>';
  }

  const ctx = document.getElementById('chart-categories');
  charts['cat'] = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data, backgroundColor: colors, borderWidth: 0, hoverOffset: 6 }] },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'right', labels: { color: '#94A3B8', font: { size: 12 }, padding: 14, boxWidth: 14 } },
        tooltip: { callbacks: { label: c => ` ${c.label}: ${fmt(c.raw)}` } }
      }
    }
  });
}

function renderRecentTx(txs) {
  const el = document.getElementById('recent-list');
  if (!txs.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">💸</div><p>No hay movimientos.<br><a href="#" class="link-register" style="color:var(--accent);font-weight:600">Registra tu primer movimiento →</a></p></div>`;
    el.querySelector('.link-register')?.addEventListener('click', e => { e.preventDefault(); navigate('register'); });
    return;
  }
  el.innerHTML = txs.map(t => txHTML(t)).join('');
  bindDeleteButtons(el, () => { renderDashboard(); });
}

/* ============ TX HTML ============ */
function txHTML(t) {
  const cat = CATS[t.category] || CATS['Otros'];
  let badges = '';
  if (t.type === 'expense') {
    badges += `<span class="badge ${t.necessary ? 'badge-nec' : 'badge-unnec'}">${t.necessary ? 'Necesario' : 'Innecesario'}</span>`;
  } else if (t.source) {
    badges += `<span class="badge badge-source">${t.source}</span>`;
  }
  const note = t.notes ? `· ${t.notes}` : '';
  return `
    <div class="tx-item">
      <div class="tx-left">
        <div class="tx-icon">${cat.icon}</div>
        <div>
          <div class="tx-desc">${escHtml(t.description)}</div>
          <div class="tx-meta">${escHtml(t.category)} ${badges} <span>${note}</span></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <div class="tx-right">
          <div class="tx-amount ${t.type}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</div>
          <div class="tx-date">${fmtDate(t.date)}</div>
        </div>
        <button class="tx-delete" data-id="${t.id}" title="Eliminar">✕</button>
      </div>
    </div>`;
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function bindDeleteButtons(container, onDelete) {
  container.querySelectorAll('.tx-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteTx(Number(btn.dataset.id));
      showToast('Transacción eliminada');
      onDelete();
    });
  });
}

/* ============ TRANSACCIONES ============ */
function renderTransactions() {
  const typeVal = document.getElementById('ft-type').value;
  const catVal = document.getElementById('ft-category').value;
  const monthVal = document.getElementById('ft-month').value;

  let txs = getTx();
  if (typeVal !== 'all') txs = txs.filter(t => t.type === typeVal);
  if (catVal !== 'all') txs = txs.filter(t => t.category === catVal);
  if (monthVal) {
    const [y, m] = monthVal.split('-').map(Number);
    txs = txs.filter(t => {
      const d = new Date(t.date + 'T12:00:00');
      return d.getFullYear() === y && d.getMonth() === m - 1;
    });
  }

  const el = document.getElementById('tx-list');
  if (!txs.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>Sin resultados con esos filtros</p></div>`;
    return;
  }
  el.innerHTML = txs.map(t => txHTML(t)).join('');
  bindDeleteButtons(el, () => renderTransactions());
}

/* ============ REPORTES ============ */
function renderReports() {
  renderSavingsTrend();
  renderNecessaryChart();
  renderMonthlyEvolution();
}

function renderSavingsTrend() {
  const ctx = document.getElementById('chart-savings-trend');
  if (!ctx) return;
  destroyChart('st');

  const txs = getTx();
  const months = getLast6Months();
  const savingsData = months.map(({ year, month }) => {
    const f = txs.filter(t => { const d = new Date(t.date + 'T12:00:00'); return d.getFullYear() === year && d.getMonth() === month; });
    return f.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
           - f.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  });

  charts['st'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months.map(m => m.label),
      datasets: [{
        label: 'Ahorro neto',
        data: savingsData,
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245,158,11,0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#F59E0B',
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: barChartOptions()
  });
}

function renderNecessaryChart() {
  const wrap = document.getElementById('chart-necessary-wrap');
  destroyChart('nec');

  const now = new Date();
  const expenses = getTx().filter(t => {
    const d = new Date(t.date + 'T12:00:00');
    return t.type === 'expense' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const necessary = expenses.filter(t => t.necessary).reduce((s, t) => s + t.amount, 0);
  const unnecessary = expenses.filter(t => !t.necessary).reduce((s, t) => s + t.amount, 0);

  if (!necessary && !unnecessary) {
    wrap.innerHTML = `<div class="empty-state"><div class="empty-icon">📊</div><p>Sin gastos registrados este mes</p></div>`;
    return;
  }

  if (!wrap.querySelector('canvas')) wrap.innerHTML = '<canvas id="chart-necessary"></canvas>';
  const ctx = document.getElementById('chart-necessary');

  charts['nec'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Necesarios', 'Innecesarios'],
      datasets: [{ data: [necessary, unnecessary], backgroundColor: ['#10B981', '#EF4444'], borderWidth: 0, hoverOffset: 6 }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#94A3B8', padding: 16 } },
        tooltip: { callbacks: { label: c => ` ${c.label}: ${fmt(c.raw)}` } }
      }
    }
  });
}

function renderMonthlyEvolution() {
  const ctx = document.getElementById('chart-monthly');
  if (!ctx) return;
  destroyChart('mo');

  const txs = getTx();
  const months = getLast6Months();
  const incomeData = [], expenseData = [];

  months.forEach(({ year, month }) => {
    const f = txs.filter(t => { const d = new Date(t.date + 'T12:00:00'); return d.getFullYear() === year && d.getMonth() === month; });
    incomeData.push(f.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0));
    expenseData.push(f.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0));
  });

  charts['mo'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months.map(m => m.label),
      datasets: [
        { label: 'Ingresos', data: incomeData, backgroundColor: 'rgba(16,185,129,0.75)', borderRadius: 5, borderSkipped: false },
        { label: 'Gastos', data: expenseData, backgroundColor: 'rgba(239,68,68,0.75)', borderRadius: 5, borderSkipped: false }
      ]
    },
    options: barChartOptions()
  });
}

/* ============ ANÁLISIS ============ */
function renderAnalysis() {
  const now = new Date();
  const allTx = getTx();
  const monthTx = allTx.filter(t => {
    const d = new Date(t.date + 'T12:00:00');
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const income = monthTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expenses = monthTx.filter(t => t.type === 'expense');
  const totalExp = expenses.reduce((s, t) => s + t.amount, 0);
  const savings = income - totalExp;
  const savingsRate = income > 0 ? (savings / income) * 100 : 0;

  renderRule5030(income, expenses, savingsRate);
  renderQuadrant(allTx);
  renderRecommendations(income, expenses, totalExp, savings, savingsRate);
  renderUnnecessary(expenses);
}

function renderRule5030(income, expenses, savingsRate) {
  const el = document.getElementById('rule-5030');
  if (!income) {
    el.innerHTML = '<p style="color:var(--muted);font-size:0.88rem">Registra ingresos para ver el análisis 50/30/20.</p>';
    return;
  }

  const necessPct = Math.round((expenses.filter(t => t.necessary).reduce((s, t) => s + t.amount, 0) / income) * 100);
  const wantsPct = Math.round((expenses.filter(t => !t.necessary).reduce((s, t) => s + t.amount, 0) / income) * 100);
  const savPct = Math.round(savingsRate);

  el.innerHTML = `
    <p style="font-size:0.78rem;color:var(--muted);margin-bottom:16px;line-height:1.5">
      Distribuye: <strong style="color:var(--text)">50%</strong> necesidades · <strong style="color:var(--text)">30%</strong> deseos · <strong style="color:var(--text)">20%</strong> ahorro
    </p>
    ${ruleBar('Necesidades', necessPct, 50, '#45B7D1')}
    ${ruleBar('Deseos', wantsPct, 30, '#F0A500')}
    ${ruleBar('Ahorro', savPct, 20, '#10B981')}
  `;
}

function ruleBar(label, actual, target, color) {
  const ok = actual <= target;
  const capped = Math.min(actual, 100);
  const barColor = ok ? color : '#EF4444';
  const status = ok ? '✓' : '↑';
  return `
    <div class="rule-item">
      <div class="rule-label" style="font-size:0.76rem">${label} (${target}%)</div>
      <div class="rule-bar-wrap">
        <div class="rule-bar" style="width:${capped}%;background:${barColor}"></div>
      </div>
      <div class="rule-pct" style="color:${barColor}">${status} ${actual}%</div>
    </div>`;
}

function renderQuadrant(allTx) {
  const el = document.getElementById('quadrant-info');
  const sources = [...new Set(allTx.filter(t => t.type === 'income').map(t => t.source || 'Empleo'))];
  const hasInvest = sources.includes('Inversión');
  const hasBiz = sources.includes('Negocio');
  const hasFree = sources.includes('Freelance');

  const current = hasInvest ? 'I' : hasBiz ? 'D' : hasFree ? 'AE' : 'E';
  const names = { E: 'Empleado', AE: 'Autoempleado', D: 'Dueño', I: 'Inversor' };
  const desc = {
    E: 'Trabajas para otros. Tu ingreso depende completamente de tu tiempo.',
    AE: 'Trabajas para ti mismo. Más libertad, pero sigues cambiando tiempo por dinero.',
    D: 'Tu negocio trabaja para ti. El sistema genera ingresos aunque no estés.',
    I: 'Tu dinero trabaja para ti. Generas ingresos pasivos.'
  };
  const next = {
    E: 'Desarrolla un ingreso extra: freelance, servicio o pequeño negocio.',
    AE: 'Automatiza tu trabajo y delega para crear un sistema que opere sin ti.',
    D: 'Reinvierte las ganancias de tu negocio en activos que generen rendimientos.',
    I: '¡Llegaste! Diversifica tus inversiones y reduce riesgo.'
  };

  const qCards = ['E','AE','D','I'].map(q => `
    <div class="q-card ${q === current ? 'current' : ''}">
      <div class="q-card-label">${q}</div>
      <div class="q-card-name">${names[q]}</div>
    </div>`).join('');

  el.innerHTML = `
    <div class="q-grid">${qCards}</div>
    <p style="font-size:0.83rem;color:var(--muted);line-height:1.5">${desc[current]}</p>
    <div class="next-step"><strong>Próximo paso:</strong> ${next[current]}</div>`;

  document.querySelectorAll('.q-step').forEach((s, i) => {
    const order = ['E','AE','D','I'];
    s.classList.toggle('active', order[i] === current);
  });
}

function renderRecommendations(income, expenses, totalExp, savings, savingsRate) {
  const el = document.getElementById('recommendations');
  if (!income) {
    el.innerHTML = '<p style="color:var(--muted);font-size:0.88rem">Registra tus ingresos del mes para recibir recomendaciones personalizadas.</p>';
    return;
  }

  const recs = [];
  const sr = Math.round(savingsRate);

  if (sr < 0) {
    recs.push({ icon: '🚨', title: '¡Gastas más de lo que ganas!', text: `Tienes un déficit de ${fmt(Math.abs(savings))}. Es urgente reducir gastos inmediatamente.` });
  } else if (sr < 10) {
    recs.push({ icon: '⚠️', title: 'Ahorro crítico', text: `Solo ahorras ${sr}% de tus ingresos. El mínimo recomendado es 20%. Revisa tus gastos innecesarios.` });
  } else if (sr < 20) {
    recs.push({ icon: '📈', title: 'Mejora tu tasa de ahorro', text: `Ahorras ${sr}%, vas bien pero puedes mejorar. La meta es llegar al 20% o más.` });
  } else {
    recs.push({ icon: '🎉', title: '¡Excelente tasa de ahorro!', text: `Ahorras ${sr}% de tus ingresos. Estás por encima del promedio. ¡Sigue así!` });
  }

  const unnecTotal = expenses.filter(t => !t.necessary).reduce((s, t) => s + t.amount, 0);
  const unnecPct = income > 0 ? (unnecTotal / income) * 100 : 0;
  if (unnecPct > 25) {
    recs.push({ icon: '💸', title: 'Gastos innecesarios elevados', text: `${Math.round(unnecPct)}% de tus ingresos va a gastos innecesarios (${fmt(unnecTotal)}).` });
  }

  const entertainTotal = expenses.filter(t => t.category === 'Entretenimiento').reduce((s, t) => s + t.amount, 0);
  if (income > 0 && (entertainTotal / income) > 0.15) {
    recs.push({ icon: '🎮', title: 'Entretenimiento por encima del límite', text: `Gastas ${Math.round((entertainTotal / income) * 100)}% en entretenimiento. Intenta mantenerlo por debajo del 15%.` });
  }

  if (savings > 0) {
    recs.push({ icon: '📈', title: 'Pon tu ahorro a trabajar', text: `Tienes ${fmt(savings)} disponibles este mes. Considera: CETES, ETFs, fondos de inversión o una cuenta de ahorro con rendimientos.` });
  }

  const foodTotal = expenses.filter(t => t.category === 'Alimentación').reduce((s, t) => s + t.amount, 0);
  if (income > 0 && (foodTotal / income) > 0.3) {
    recs.push({ icon: '🍽️', title: 'Alimentación elevada', text: `Gastas ${Math.round((foodTotal / income) * 100)}% en alimentación. Cocinar en casa puede reducir este gasto significativamente.` });
  }

  recs.push({ icon: '📚', title: 'Sigue aprendiendo de finanzas', text: 'Libros recomendados: "Padre Rico Padre Pobre" (Kiyosaki), "El Hombre más Rico de Babilonia", "Psicología del Dinero" (Morgan Housel).' });

  el.innerHTML = recs.map(r => `
    <div class="rec-item">
      <div class="rec-icon">${r.icon}</div>
      <div>
        <div class="rec-title">${r.title}</div>
        <div class="rec-text">${r.text}</div>
      </div>
    </div>`).join('');
}

function renderUnnecessary(expenses) {
  const el = document.getElementById('unnecessary-list');
  const unnec = expenses.filter(t => !t.necessary).sort((a, b) => b.amount - a.amount);

  if (!unnec.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">✅</div><p>Sin gastos innecesarios registrados este mes.</p></div>`;
    return;
  }

  const total = unnec.reduce((s, t) => s + t.amount, 0);
  el.innerHTML = `
    <p style="margin-bottom:14px;font-size:0.88rem;color:var(--muted)">Total en gastos innecesarios este mes: <strong style="color:var(--expense)">${fmt(total)}</strong></p>
    ${unnec.map(t => txHTML(t)).join('')}`;

  bindDeleteButtons(el, () => renderAnalysis());
}

/* ============ CHART OPTIONS ============ */
function barChartOptions() {
  return {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#94A3B8', font: { size: 12 }, padding: 16, boxWidth: 14 } },
      tooltip: { callbacks: { label: c => ` ${c.dataset.label}: ${fmt(c.raw)}` } }
    },
    scales: {
      x: { ticks: { color: '#94A3B8', font: { size: 11 } }, grid: { color: 'rgba(51,65,85,0.4)' } },
      y: { ticks: { color: '#94A3B8', font: { size: 11 }, callback: v => fmt(v) }, grid: { color: 'rgba(51,65,85,0.4)' } }
    }
  };
}

function destroyChart(key) {
  if (charts[key]) { charts[key].destroy(); delete charts[key]; }
}

/* ============ FORMULARIO ============ */
function initForm() {
  const dateInput = document.getElementById('f-date');
  dateInput.value = todayISO();

  const descInput = document.getElementById('f-description');
  descInput.addEventListener('input', () => {
    const hint = document.getElementById('f-category-hint');
    if (descInput.value.length > 2) {
      const cat = autoCategory(descInput.value);
      hint.textContent = `Categoría detectada: ${CATS[cat].icon} ${cat}`;
    } else {
      hint.textContent = '';
    }
  });

  document.querySelectorAll('.type-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.type-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentType = tab.dataset.type;
      document.getElementById('fg-necessary').style.display = currentType === 'expense' ? 'flex' : 'none';
      document.getElementById('fg-source').style.display = currentType === 'income' ? 'flex' : 'none';
      document.getElementById('btn-submit-label').textContent = currentType === 'expense' ? 'Registrar Gasto' : 'Registrar Ingreso';
    });
  });

  document.querySelectorAll('.toggle-opt').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.toggle-opt').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentNecessary = btn.dataset.val === 'true';
    });
  });

  document.getElementById('tx-form').addEventListener('submit', e => {
    e.preventDefault();

    const description = document.getElementById('f-description').value.trim();
    const amount = parseFloat(document.getElementById('f-amount').value);
    const date = document.getElementById('f-date').value;
    const catSel = document.getElementById('f-category').value;
    const notes = document.getElementById('f-notes').value.trim();
    const source = document.getElementById('f-source').value;

    if (!description) { showToast('Escribe una descripción', 'err'); return; }
    if (!amount || amount <= 0) { showToast('Ingresa un monto válido', 'err'); return; }
    if (!date) { showToast('Selecciona una fecha', 'err'); return; }

    const category = catSel || autoCategory(description);

    addTx({
      type: currentType,
      description,
      amount,
      date,
      category,
      necessary: currentType === 'expense' ? currentNecessary : true,
      source: currentType === 'income' ? source : null,
      notes
    });

    resetForm();
    showToast(`${currentType === 'income' ? 'Ingreso' : 'Gasto'} registrado`);
    navigate('dashboard');
  });
}

function resetForm() {
  document.getElementById('f-description').value = '';
  document.getElementById('f-amount').value = '';
  document.getElementById('f-date').value = todayISO();
  document.getElementById('f-category').value = '';
  document.getElementById('f-notes').value = '';
  document.getElementById('f-category-hint').textContent = '';
  document.querySelectorAll('.toggle-opt').forEach(b => b.classList.remove('active'));
  document.querySelector('.toggle-opt[data-val="true"]').classList.add('active');
  currentNecessary = true;
}

/* ============ INIT ============ */
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item, .mobile-nav-item').forEach(item => {
    item.addEventListener('click', e => { e.preventDefault(); navigate(item.dataset.page); });
  });

  document.querySelectorAll('.period-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.period-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentPeriod = tab.dataset.period;
      renderDashboard();
    });
  });

  ['ft-type', 'ft-category', 'ft-month'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderTransactions);
  });

  document.getElementById('ft-clear').addEventListener('click', () => {
    document.getElementById('ft-type').value = 'all';
    document.getElementById('ft-category').value = 'all';
    document.getElementById('ft-month').value = '';
    renderTransactions();
  });

  const now = new Date();
  document.getElementById('ft-month').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  document.getElementById('report-month').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  initForm();
  renderDashboard();
});

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

const formatRatio = (value) => `${value.toFixed(1)}%`;

const formatDecimal = (value) => value.toFixed(2);

const palette = {
  Trail: '#5ae2ff',
  Legwise: '#ff86e6',
  PDH_PDL: '#a5ff7a',
};

document.addEventListener('DOMContentLoaded', () => {
  const dataUrl = 'data/strategy-series.json';
  fetch(dataUrl)
    .then((res) => res.json())
    .then((payload) => {
      const { summary, series } = payload;
      updateCards(summary);
      renderCharts(series);
    })
    .catch((err) => console.error('Unable to load dashboard data:', err));
});

function updateCards(summary) {
  document
    .querySelectorAll('[data-strategy]')
    .forEach((card) => {
      const key = card.getAttribute('data-strategy');
      const stats = summary[key];
      if (!stats) return;
      card.querySelectorAll('[data-metric]').forEach((node) => {
        const metric = node.getAttribute('data-metric');
        if (metric === 'total_pnl') node.textContent = formatCurrency(stats[metric]);
        else if (metric === 'win_rate') node.textContent = formatRatio(stats[metric]);
        else if (metric === 'sharpe_leg') node.textContent = formatDecimal(stats[metric]);
        else if (metric === 'trades') node.textContent = stats[metric].toLocaleString();
      });
    });
}

function renderCharts(series) {
  const trailSeries = series.Trail?.map((point) => ({ date: point.date, value: point.equity }));
  const legSeries = series.Legwise?.map((point) => ({ date: point.date, value: point.equity }));
  const pdhSeries = series.PDH_PDL?.map((point) => ({ date: point.date, value: point.equity }));
  const labelSet = new Set([
    ...(trailSeries?.map((point) => point.date) ?? []),
    ...(legSeries?.map((point) => point.date) ?? []),
    ...(pdhSeries?.map((point) => point.date) ?? []),
  ]);
  const labels = Array.from(labelSet).sort();

  const equityDatasets = [
    { label: 'Trail equity', data: alignSeries(labels, trailSeries), borderColor: palette.Trail },
    { label: 'Legwise equity', data: alignSeries(labels, legSeries), borderColor: palette.Legwise },
    { label: 'PDH/PDL equity', data: alignSeries(labels, pdhSeries), borderColor: palette.PDH_PDL },
  ];

  const ctxEquity = document.getElementById('equityChart');
  new Chart(ctxEquity, {
    type: 'line',
    data: {
      labels,
      datasets: equityDatasets.map((dataset) => ({
        ...dataset,
        tension: 0.35,
        fill: false,
        borderWidth: 2,
        spanGaps: true,
      })),
    },
    options: chartOptions('Equity (₹)', '#1d2745'),
  });

  const drawdownDatasets = [
    { label: 'Trail drawdown', data: alignSeries(labels, series.Trail_drawdown, 'drawdown'), borderColor: palette.Trail },
    { label: 'Legwise drawdown', data: alignSeries(labels, series.Legwise_drawdown, 'drawdown'), borderColor: palette.Legwise },
    { label: 'PDH/PDL drawdown', data: alignSeries(labels, series.PDH_PDL_drawdown, 'drawdown'), borderColor: palette.PDH_PDL },
  ];

  const ctxDrawdown = document.getElementById('drawdownChart');
  new Chart(ctxDrawdown, {
    type: 'line',
    data: {
      labels,
      datasets: drawdownDatasets.map((dataset) => ({
        ...dataset,
        tension: 0.35,
        borderWidth: 2,
        spanGaps: true,
      })),
    },
    options: chartOptions('Drawdown (₹)', '#1b1f2d', true),
  });
}

function alignSeries(labels, dataset, key = 'value') {
  if (!dataset) return labels.map(() => null);
  const map = new Map(dataset.map((point) => [point.date, point[key]]));
  return labels.map((lbl) => (map.has(lbl) ? map.get(lbl) : null));
}

function chartOptions(title, background, inverted = false) {
  return {
    scales: {
      x: {
        ticks: { color: '#cbe0ff' },
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
      },
      y: {
        ticks: { color: '#cbe0ff' },
        grid: { color: 'rgba(255, 255, 255, 0.05)' },
        beginAtZero: false,
      },
    },
    plugins: {
      legend: { labels: { color: '#f9fbff' } },
      title: {
        display: false,
        text: title,
        color: '#f4f7ff',
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const value = context.raw;
            if (value === null || value === undefined) return `${context.dataset.label}: —`;
            const formatted = new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: 'INR',
              maximumFractionDigits: 0,
            }).format(value);
            return `${context.dataset.label}: ${formatted}`;
          },
        },
      },
    },
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: 'index',
    },
  };
}

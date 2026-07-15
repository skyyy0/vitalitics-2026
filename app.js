

const CONFIG = {
  historyLength: 24,
  updateIntervalMs: 3000,
  normalThresholdHR: 100,
  heartRate: { base: 78, min: 58, max: 118, step: 4 },
  spo2: { base: 98, min: 92, max: 100, step: 1 },
};

const state = {
  heartRate: CONFIG.heartRate.base,
  spo2: CONFIG.spo2.base,
  history: [],
  syncInProgress: false,
};

const el = {
  clock: document.getElementById('systemClock'),
  hrValue: document.getElementById('vitalHeartRate'),
  hrTrend: document.getElementById('vitalHeartRateTrend'),
  spo2Value: document.getElementById('vitalSpo2'),
  spo2Trend: document.getElementById('vitalSpo2Trend'),
  syncButton: document.getElementById('syncButton'),
  syncLabel: document.querySelector('.btn-sync-label'),
  log: document.getElementById('telemetryLog'),
  sub9022Row: document.getElementById('rowSub9022'),
  sub9022HR: document.getElementById('sub9022HR'),
  sub9022Spo2: document.getElementById('sub9022Spo2'),
  sub9022Status: document.getElementById('sub9022Status'),
  sub9022Badge: document.getElementById('sub9022Badge'),
  sub9022Updated: document.getElementById('sub9022Updated'),
};

function nowLabel() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function seedHistory() {
  for (let i = 0; i < CONFIG.historyLength; i += 1) {
    const drift = Math.round((Math.random() - 0.5) * 10);
    state.history.push(clamp(CONFIG.heartRate.base + drift, CONFIG.heartRate.min, CONFIG.heartRate.max));
  }
}

function pushLog(text) {
  const entry = document.createElement('li');
  entry.className = 'log-entry';
  entry.innerHTML = `<span class="log-time mono">${nowLabel()}</span><span class="log-text">${text}</span>`;
  el.log.prepend(entry);
  while (el.log.children.length > 8) {
    el.log.removeChild(el.log.lastChild);
  }
}

let biometricChart;

function buildChart() {
  const ctx = document.getElementById('biometricChart').getContext('2d');
  const labels = state.history.map((_, i) => `${23 - i < 0 ? 0 : 23 - i}h`).reverse();

  biometricChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Heart Rate',
          data: [...state.history],
          borderColor: '#5a8fa3',
          backgroundColor: 'transparent',
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 3,
          tension: 0.25,
        },
        {
          label: 'Normal Threshold',
          data: new Array(state.history.length).fill(CONFIG.normalThresholdHR),
          borderColor: '#a8823f',
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0,
          pointHitRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 240 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a2128',
          borderColor: '#333e46',
          borderWidth: 1,
          titleColor: '#e6ebee',
          bodyColor: '#93a1ab',
          padding: 10,
          displayColors: false,
        },
      },
      scales: {
        x: {
          grid: { color: '#1e262c' },
          ticks: { color: '#5c6870', font: { family: 'IBM Plex Mono', size: 10 } },
        },
        y: {
          suggestedMin: CONFIG.heartRate.min - 5,
          suggestedMax: CONFIG.heartRate.max + 5,
          grid: { color: '#1e262c' },
          ticks: { color: '#5c6870', font: { family: 'IBM Plex Mono', size: 10 } },
        },
      },
    },
  });
}

function trendState(value, min, max) {
  if (value < min || value > max) return 'critical';
  const bufferLow = min + (max - min) * 0.12;
  const bufferHigh = max - (max - min) * 0.12;
  if (value <= bufferLow || value >= bufferHigh) return 'elevated';
  return 'stable';
}

function trendLabel(mode) {
  if (mode === 'critical') return 'CRITICAL';
  if (mode === 'elevated') return 'ELEVATED';
  return 'STABLE';
}

function updateVitalsDisplay() {
  el.hrValue.textContent = state.heartRate;
  el.spo2Value.textContent = state.spo2;

  const hrMode = trendState(state.heartRate, CONFIG.heartRate.min + 8, CONFIG.heartRate.max - 8);
  const spo2Mode = trendState(state.spo2, CONFIG.spo2.min + 3, CONFIG.spo2.max);

  el.hrTrend.dataset.state = hrMode;
  el.hrTrend.textContent = trendLabel(hrMode);
  el.spo2Trend.dataset.state = spo2Mode;
  el.spo2Trend.textContent = trendLabel(spo2Mode);
}

function tickTelemetry() {
  const hrDelta = Math.round((Math.random() - 0.5) * 2 * CONFIG.heartRate.step);
  const spo2Delta = Math.round((Math.random() - 0.5) * 2 * CONFIG.spo2.step);

  state.heartRate = clamp(state.heartRate + hrDelta, CONFIG.heartRate.min, CONFIG.heartRate.max);
  state.spo2 = clamp(state.spo2 + spo2Delta, CONFIG.spo2.min, CONFIG.spo2.max);

  state.history.push(state.heartRate);
  if (state.history.length > CONFIG.historyLength) {
    state.history.shift();
  }

  updateVitalsDisplay();

  biometricChart.data.datasets[0].data = [...state.history];
  biometricChart.update('none');
}

function updateClock() {
  el.clock.textContent = nowLabel();
}

function runPredictiveSync() {
  if (state.syncInProgress) return;
  state.syncInProgress = true;

  el.syncButton.disabled = true;
  el.syncButton.classList.add('is-loading');
  el.syncLabel.textContent = 'Executing Algorithmic Computation...';
  pushLog('Predictive Informatics Engine executed for SUB-9022.');

  setTimeout(() => {
    el.sub9022HR.textContent = `132 BPM`;
    el.sub9022Spo2.textContent = `91 %`;
    el.sub9022Status.textContent = 'Sinus Tachycardia Detected';
    el.sub9022Updated.textContent = nowLabel();

    el.sub9022Badge.textContent = 'HIGH RISK';
    el.sub9022Badge.className = 'badge badge-high badge-flash';

    el.sub9022Row.classList.add('is-flagged');

    el.syncButton.disabled = false;
    el.syncButton.classList.remove('is-loading');
    el.syncLabel.textContent = 'Sync Completed';
    pushLog('SUB-9022 classified as high risk: Sinus Tachycardia Detected.');

    state.syncInProgress = false;

    setTimeout(() => {
      el.syncLabel.textContent = 'Execute Data Sync';
    }, 2400);
  }, 2000);
}

function init() {
  seedHistory();
  buildChart();
  updateVitalsDisplay();
  updateClock();

  setInterval(updateClock, 1000);
  setInterval(tickTelemetry, CONFIG.updateIntervalMs);

  el.syncButton.addEventListener('click', runPredictiveSync);

  pushLog('Live telemetry connection opened for Ward ICU-2.');
}

document.addEventListener('DOMContentLoaded', init);
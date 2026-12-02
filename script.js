const ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/v1/health',
    auth: false,
    desc: 'Cek status kesehatan cluster gateway (Publik)',
    payload: { status: 'UP', uptimeSeconds: 184920, redisCache: 'CONNECTED', region: 'id-west-1' }
  },
  {
    method: 'POST',
    path: '/api/v1/auth/verify',
    auth: true,
    desc: 'Verifikasi integritas token JWT pengguna',
    payload: { valid: true, subject: 'azhar.dev', role: 'admin', scopes: ['read:metrics', 'write:orders'] }
  },
  {
    method: 'GET',
    path: '/api/v1/users',
    auth: true,
    desc: 'Ambil daftar pengguna terproteksi JWT',
    payload: {
      total: 3,
      users: [
        { id: 101, name: 'Muhammad Azhar', role: 'Lead Engineer' },
        { id: 102, name: 'Siti Rahma', role: 'UI Designer' },
        { id: 103, name: 'Budi Santoso', role: 'Backend Dev' }
      ]
    }
  },
  {
    method: 'POST',
    path: '/api/v1/orders',
    auth: true,
    desc: 'Simulasi transaksi pesanan melalui gateway',
    payload: { orderId: 'ORD-2026-9941', status: 'ACCEPTED', queuedToWorker: true }
  }
];

let activeToken = null;
let remainingQuota = 5;

const endpointList = document.getElementById('endpointList');
const jwtBox = document.getElementById('jwtBox');
const quotaText = document.getElementById('quotaText');
const statusBadge = document.getElementById('statusBadge');
const reqPath = document.getElementById('reqPath');
const reqLatency = document.getElementById('reqLatency');
const responsePre = document.getElementById('responsePre');
const logList = document.getElementById('logList');

function renderEndpoints() {
  endpointList.innerHTML = ENDPOINTS.map((ep, idx) => `
    <button class="endpoint-btn" onclick="callEndpoint(${idx})">
      <div style="display:flex;align-items:center;gap:0.6rem;">
        <span class="method-tag ${ep.method}">${ep.method}</span>
        <div>
          <strong style="font-size:0.86rem;font-family:'JetBrains Mono',monospace;">${ep.path}</strong>
          <div style="font-size:0.78rem;color:#5c4b3d;">${ep.desc}</div>
        </div>
      </div>
      <span class="auth-req">${ep.auth ? '🔒 JWT' : '🌐 Publik'}</span>
    </button>
  `).join('');
}

function addLog(method, path, code) {
  const li = document.createElement('li');
  const time = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  li.textContent = `[${time}] ${method} ${path} -> HTTP ${code}`;
  logList.prepend(li);
}

window.callEndpoint = function(idx) {
  const ep = ENDPOINTS[idx];
  const latency = Math.floor(12 + Math.random() * 35);
  reqPath.textContent = `${ep.method} ${ep.path}`;
  reqLatency.textContent = `${latency} ms`;

  if (remainingQuota <= 0) {
    statusBadge.textContent = '429 Too Many Requests';
    statusBadge.className = 'status-badge status-429';
    responsePre.textContent = JSON.stringify({
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Kuota Redis rate-limiter habis. Klik Reset Kuota untuk melanjutkan simulasi.',
      retryAfterSeconds: 15
    }, null, 2);
    addLog(ep.method, ep.path, 429);
    return;
  }

  remainingQuota -= 1;
  quotaText.textContent = `${remainingQuota} / 5`;

  if (ep.auth && !activeToken) {
    statusBadge.textContent = '401 Unauthorized';
    statusBadge.className = 'status-badge status-401';
    responsePre.textContent = JSON.stringify({
      error: 'UNAUTHORIZED',
      message: 'Token JWT tidak ditemukan. Klik "Generate JWT Token" terlebih dahulu.'
    }, null, 2);
    addLog(ep.method, ep.path, 401);
    return;
  }

  statusBadge.textContent = '200 OK';
  statusBadge.className = 'status-badge status-200';
  responsePre.textContent = JSON.stringify({
    gateway: 'azhar-micro-gw/v2.1',
    authenticated: Boolean(activeToken),
    remainingRateLimit: remainingQuota,
    data: ep.payload
  }, null, 2);
  addLog(ep.method, ep.path, 200);
};

document.getElementById('issueTokenBtn').addEventListener('click', () => {
  const rand = Math.random().toString(36).slice(2, 10);
  activeToken = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJhemhhciIsInJvbGUiOiJhZG1pbiJ9.${rand}`;
  jwtBox.textContent = `Bearer ${activeToken}`;
});

document.getElementById('revokeTokenBtn').addEventListener('click', () => {
  activeToken = null;
  jwtBox.textContent = 'Belum ada token aktif (Mode Publik / Unauthenticated)';
});

document.getElementById('resetQuotaBtn').addEventListener('click', () => {
  remainingQuota = 5;
  quotaText.textContent = '5 / 5';
});

renderEndpoints();

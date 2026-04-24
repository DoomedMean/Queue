<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useQueueStore } from '@/stores/queue'
import { useVoice } from '@/composables/useVoice'

const queue = useQueueStore()
const voice = useVoice()

// Clock
const now = ref(new Date())
let clockTimer: ReturnType<typeof setInterval> | null = null

const timeStr = computed(() => {
  return now.value.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
})

const dateStr = computed(() => {
  return now.value.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
})

// Ticker
const tickerText = computed(() => {
  if (queue.tickerMessages.length === 0) {
    return 'Selamat datang di layanan perbankan kami — Silakan ambil nomor antrian dan tunggu panggilan petugas     •     Jam operasional: Senin – Jumat 08.00 – 15.00 WIB'
  }
  return queue.tickerMessages.join('   •   ')
})

// Watch for new announcements and trigger voice
watch(
  () => queue.announcementQueue.length,
  (newLen) => {
    if (newLen > 0) {
      const payload = queue.shiftAnnouncementQueue()
      if (payload) {
        voice.announce(payload.queueNumber, payload.counterName, payload.serviceName)
      }
    }
  },
)

// Status indicator label
const connectionLabel = computed(() => {
  switch (queue.connectionState) {
    case 'connected':
      return 'Terhubung'
    case 'connecting':
      return 'Menghubungkan...'
    case 'reconnecting':
      return 'Menghubungkan ulang...'
    default:
      return 'Tidak terhubung'
  }
})

// Service color map
const serviceColors: Record<string, string> = {
  Teller: '#2563eb',
  'Customer Service': '#059669',
  Kredit: '#b45309',
  Investasi: '#6d28d9',
  'Priority Banking': '#b8860b',
  'Trade Finance': '#0e7490',
  'Safe Deposit Box': '#4b5563',
}

function getServiceColor(name: string): string {
  return serviceColors[name] ?? '#6b7280'
}

onMounted(async () => {
  clockTimer = setInterval(() => {
    now.value = new Date()
  }, 1000)

  // Connect to SignalR; if backend not available, show mock data
  await queue.connect()
  if (queue.connectionState !== 'connected') {
    queue.initMockData()
  }
})

onUnmounted(() => {
  if (clockTimer) clearInterval(clockTimer)
  voice.cancelAll()
  queue.disconnect()
})
</script>

<template>
  <div class="display-root">
    <!-- ── Header ── -->
    <header class="display-header">
      <div class="header-brand">
        <div class="brand-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"
            />
          </svg>
        </div>
        <div>
          <div class="brand-title">LAYANAN NASABAH</div>
          <div class="brand-subtitle">Banking Queue Management</div>
        </div>
      </div>

      <div class="header-center">
        <div class="clock-time">{{ timeStr }}</div>
        <div class="clock-date">{{ dateStr }}</div>
      </div>

      <div class="header-right">
        <RouterLink to="/take" class="btn-admin btn-take-queue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M16.5 6v.75a3.75 3.75 0 0 1-7.5 0V6m-2.25 9H18a2.25 2.25 0 0 0 2.25-2.25v-7.5A2.25 2.25 0 0 0 18 3H6a2.25 2.25 0 0 0-2.25 2.25v7.5A2.25 2.25 0 0 0 6 15Zm7.5 5.25H9.75A2.25 2.25 0 0 1 7.5 18v-.75h9V18a2.25 2.25 0 0 1-2.25 2.25Z"
            />
          </svg>
          Ambil Nomor
        </RouterLink>
        <RouterLink to="/admin" class="btn-admin">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3"
            />
          </svg>
          Admin
        </RouterLink>
        <div class="status-badge" :class="`status-${queue.connectionState}`">
          <span class="status-dot"></span>
          {{ connectionLabel }}
        </div>
        <div class="stat-pills">
          <div class="stat-pill">
            <span class="stat-value">{{ queue.totalServing }}</span>
            <span class="stat-label">Dilayani</span>
          </div>
          <div class="stat-pill stat-pill--waiting">
            <span class="stat-value">{{ queue.totalWaiting }}</span>
            <span class="stat-label">Menunggu</span>
          </div>
        </div>
      </div>
    </header>

    <!-- ── Main Body ── -->
    <main class="display-body">
      <!-- Left: Serving -->
      <section class="panel panel-serving">
        <div class="panel-title">
          <span class="panel-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
              />
            </svg>
          </span>
          SEDANG DILAYANI — NOW SERVING
        </div>

        <div class="serving-grid">
          <TransitionGroup name="card" tag="div" class="serving-cards">
            <div
              v-for="item in queue.servingList"
              :key="item.id"
              class="serving-card"
              :class="{ 'is-new': item.isNew }"
              :style="{ '--service-color': getServiceColor(item.serviceName) }"
            >
              <div class="card-counter">{{ item.counterName }}</div>
              <div class="card-number">{{ item.queueNumber }}</div>
              <div class="card-service" :style="{ background: getServiceColor(item.serviceName) }">
                {{ item.serviceName }}
              </div>
            </div>
          </TransitionGroup>

          <div v-if="queue.servingList.length === 0" class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
              />
            </svg>
            <p>Belum ada antrian yang dilayani</p>
          </div>
        </div>
      </section>

      <!-- Divider -->
      <div class="panel-divider"></div>

      <!-- Right: Waiting -->
      <section class="panel panel-waiting">
        <div class="panel-title">
          <span class="panel-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z"
              />
            </svg>
          </span>
          NOMOR MENUNGGU — WAITING
        </div>

        <div class="waiting-grid">
          <TransitionGroup name="badge" tag="div" class="waiting-badges">
            <div
              v-for="item in queue.waitingList"
              :key="item.id"
              class="waiting-badge"
              :style="{ '--service-color': getServiceColor(item.serviceName) }"
            >
              <div class="badge-number">{{ item.queueNumber }}</div>
              <div class="badge-service">{{ item.serviceName }}</div>
            </div>
          </TransitionGroup>

          <div v-if="queue.waitingList.length === 0" class="empty-state empty-state--sm">
            <p>Tidak ada antrian menunggu</p>
          </div>
        </div>
      </section>
    </main>

    <!-- ── Ticker ── -->
    <footer class="display-footer">
      <div class="ticker-icon">
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path
            d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
          />
        </svg>
      </div>
      <div class="ticker-wrapper">
        <div class="ticker-track">
          <span class="ticker-text">{{ tickerText }}</span>
          <span class="ticker-text" aria-hidden="true">{{ tickerText }}</span>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
/* ── Root ── */
.display-root {
  display: flex;
  flex-direction: column;
  height: 100vh;
  width: 100vw;
  background: #07090f;
  color: #e2e8f0;
  font-family:
    'Segoe UI',
    system-ui,
    -apple-system,
    sans-serif;
  overflow: hidden;
}

/* ── Header ── */
.display-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 2rem;
  background: linear-gradient(135deg, #080b12 0%, #0f1624 50%, #0a0e1a 100%);
  border-bottom: 1px solid #1a2744;
  flex-shrink: 0;
  gap: 1rem;
}

.header-brand {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 220px;
}

.brand-icon {
  width: 40px;
  height: 40px;
  color: #c9a84c;
  flex-shrink: 0;
}

.brand-icon svg {
  width: 100%;
  height: 100%;
}

.brand-title {
  font-size: 1.1rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #f0f9ff;
}

.brand-subtitle {
  font-size: 0.65rem;
  letter-spacing: 0.15em;
  color: #64748b;
  text-transform: uppercase;
}

.header-center {
  text-align: center;
  flex: 1;
}

.clock-time {
  font-size: 2.4rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #e8d5a3;
  line-height: 1;
  letter-spacing: 0.05em;
  text-shadow: 0 0 24px rgba(201, 168, 76, 0.4);
}

.clock-date {
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: 0.15rem;
  text-transform: capitalize;
  letter-spacing: 0.05em;
}

.header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  min-width: 220px;
}

.btn-admin {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.8rem;
  border-radius: 0.4rem;
  border: 1px solid #1e3a5f;
  background: transparent;
  color: #64748b;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  text-decoration: none;
  transition: all 0.15s;
  align-self: flex-end;
}
.btn-admin svg {
  width: 13px;
  height: 13px;
}
.btn-admin:hover {
  border-color: #c9a84c;
  color: #c9a84c;
  background: rgba(201, 168, 76, 0.06);
}

.btn-take-queue {
  border-color: #2563eb;
  color: #2563eb;
}
.btn-take-queue:hover {
  border-color: #2563eb;
  color: #fff;
  background: #2563eb;
}

.status-badge {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  text-transform: uppercase;
}

.status-badge.status-connected {
  background: rgba(16, 185, 129, 0.15);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.status-badge.status-connecting,
.status-badge.status-reconnecting {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.3);
}

.status-badge.status-disconnected {
  background: rgba(239, 68, 68, 0.15);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.3);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.status-connected .status-dot {
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.3;
  }
}

.stat-pills {
  display: flex;
  gap: 0.5rem;
}

.stat-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.25rem 0.75rem;
  background: rgba(30, 45, 74, 0.6);
  border: 1px solid #1e2d4a;
  border-radius: 0.5rem;
  min-width: 60px;
}

.stat-pill--waiting {
  border-color: rgba(251, 191, 36, 0.3);
  background: rgba(251, 191, 36, 0.05);
}

.stat-value {
  font-size: 1.25rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #c9a84c;
  line-height: 1;
}

.stat-pill--waiting .stat-value {
  color: #fbbf24;
}

.stat-label {
  font-size: 0.55rem;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-top: 0.15rem;
}

/* ── Body ── */
.display-body {
  display: flex;
  flex: 1;
  overflow: hidden;
  padding: 1.25rem;
  gap: 1.25rem;
}

.panel {
  display: flex;
  flex-direction: column;
  background: linear-gradient(145deg, #0d1117 0%, #131a2a 100%);
  border: 1px solid #1e2d4a;
  border-radius: 1rem;
  padding: 1rem 1.25rem;
  overflow: hidden;
}

.panel-serving {
  flex: 0 0 55%;
}

.panel-waiting {
  flex: 1;
}

.panel-divider {
  width: 1px;
  background: linear-gradient(to bottom, transparent, #1e3a5f 20%, #1e3a5f 80%, transparent);
  flex-shrink: 0;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  color: #475569;
  text-transform: uppercase;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid #1e2d4a;
  flex-shrink: 0;
}

.panel-icon {
  width: 18px;
  height: 18px;
  color: #38bdf8;
  flex-shrink: 0;
}

.panel-icon svg {
  width: 100%;
  height: 100%;
}

/* ── Serving Cards ── */
.serving-grid {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.serving-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
  padding: 0.25rem;
}

.serving-card {
  position: relative;
  background: linear-gradient(145deg, #0f172a 0%, #1e293b 100%);
  border: 2px solid var(--service-color, #3b82f6);
  border-radius: 0.875rem;
  padding: 1.25rem 1rem 1rem;
  text-align: center;
  overflow: hidden;
  transition: transform 0.2s ease;
  box-shadow:
    0 0 20px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(255, 255, 255, 0.03) inset;
}

.serving-card::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at 50% 0%,
    rgba(var(--service-color-raw, 59, 130, 246), 0.12) 0%,
    transparent 70%
  );
  pointer-events: none;
}

.serving-card.is-new {
  animation: card-flash 0.4s ease 0s 6 alternate;
}

@keyframes card-flash {
  from {
    border-color: #ffd700;
    box-shadow: 0 0 30px rgba(255, 215, 0, 0.7);
  }
  to {
    border-color: var(--service-color, #3b82f6);
    box-shadow: none;
  }
}

.card-counter {
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.15em;
  color: #64748b;
  text-transform: uppercase;
  margin-bottom: 0.5rem;
}

.card-number {
  font-size: 3.5rem;
  font-weight: 900;
  letter-spacing: 0.02em;
  color: #f8fafc;
  line-height: 1;
  margin-bottom: 0.75rem;
  text-shadow: 0 0 30px rgba(255, 255, 255, 0.15);
  font-variant-numeric: tabular-nums;
}

.card-service {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #fff;
  padding: 0.2rem 0.75rem;
  border-radius: 9999px;
}

/* ── Waiting Badges ── */
.waiting-grid {
  flex: 1;
  overflow-y: auto;
}

.waiting-badges {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 0.75rem;
  padding: 0.25rem;
}

.waiting-badge {
  background: linear-gradient(145deg, #0f172a, #1a2235);
  border: 1px solid rgba(var(--service-color-raw, 100, 116, 139), 0.4);
  border-left: 3px solid var(--service-color, #6b7280);
  border-radius: 0.625rem;
  padding: 0.75rem 0.5rem;
  text-align: center;
  transition: all 0.2s ease;
}

.badge-number {
  font-size: 1.5rem;
  font-weight: 800;
  color: #e2e8f0;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  margin-bottom: 0.3rem;
}

.badge-service {
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #64748b;
}

/* ── Empty states ── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  height: 100%;
  min-height: 150px;
  color: #334155;
}

.empty-state svg {
  width: 48px;
  height: 48px;
  opacity: 0.4;
}

.empty-state p {
  font-size: 0.8rem;
  letter-spacing: 0.05em;
}

.empty-state--sm {
  min-height: 80px;
}

/* ── Footer / Ticker ── */
.display-footer {
  display: flex;
  align-items: center;
  background: linear-gradient(90deg, #060c1a 0%, #0d1631 50%, #060c1a 100%);
  border-top: 1px solid #1e2d4a;
  height: 42px;
  flex-shrink: 0;
  overflow: hidden;
}

.ticker-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 100%;
  background: #8a6a1a;
  color: #fff;
  flex-shrink: 0;
}

.ticker-icon svg {
  width: 16px;
  height: 16px;
}

.ticker-wrapper {
  flex: 1;
  overflow: hidden;
  height: 100%;
  display: flex;
  align-items: center;
}

.ticker-track {
  display: flex;
  gap: 4rem;
  white-space: nowrap;
  animation: ticker-scroll 40s linear infinite;
}

.ticker-text {
  font-size: 0.8rem;
  color: #94a3b8;
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

@keyframes ticker-scroll {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}

/* ── TransitionGroup animations ── */
.card-enter-active {
  transition: all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.card-leave-active {
  transition: all 0.3s ease;
}
.card-enter-from {
  opacity: 0;
  transform: scale(0.8) translateY(-10px);
}
.card-leave-to {
  opacity: 0;
  transform: scale(0.9) translateY(10px);
}

.badge-enter-active {
  transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.badge-leave-active {
  transition: all 0.25s ease;
}
.badge-enter-from {
  opacity: 0;
  transform: scale(0.7);
}
.badge-leave-to {
  opacity: 0;
  transform: scale(0.85);
}

/* ── Scrollbar styling ── */
.serving-grid::-webkit-scrollbar,
.waiting-grid::-webkit-scrollbar {
  width: 4px;
}
.serving-grid::-webkit-scrollbar-track,
.waiting-grid::-webkit-scrollbar-track {
  background: transparent;
}
.serving-grid::-webkit-scrollbar-thumb,
.waiting-grid::-webkit-scrollbar-thumb {
  background: #1e3a5f;
  border-radius: 2px;
}
</style>

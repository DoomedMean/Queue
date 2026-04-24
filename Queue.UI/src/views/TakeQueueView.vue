<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useAdminStore } from '@/stores/admin'
import { useQueueStore } from '@/stores/queue'

const admin = useAdminStore()
const queue = useQueueStore()

const availableServices = [
  {
    name: 'Teller',
    prefix: 'A',
    icon: 'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z',
    color: '#2563eb',
  },
  {
    name: 'Customer Service',
    prefix: 'C',
    icon: 'M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 0 1-.825-.242m9.345-8.334a2.126 2.126 0 0 0-.476-.095 48.64 48.64 0 0 0-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0 0 11.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155',
    color: '#059669',
  },
  {
    name: 'Kredit',
    prefix: 'K',
    icon: 'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z',
    color: '#b45309',
  },
  {
    name: 'Investasi',
    prefix: 'I',
    icon: 'M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941',
    color: '#6d28d9',
  },
  {
    name: 'Priority Banking',
    prefix: 'P',
    icon: 'M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.563.563 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z',
    color: '#b8860b',
  },
  {
    name: 'Trade Finance',
    prefix: 'F',
    icon: 'M12 21a9.004 9.004 0 0 0 8.716-6.747M12 21a9.004 9.004 0 0 1-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 0 1 7.843 4.582M12 3a8.997 8.997 0 0 0-7.843 4.582m15.686 0A11.953 11.953 0 0 1 12 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0 1 21 12c0 .778-.099 1.533-.284 2.253M3.284 14.253A8.959 8.959 0 0 1 3 12c0-1.065.18-2.086.504-3.036',
    color: '#0e7490',
  },
  {
    name: 'Safe Deposit Box',
    prefix: 'S',
    icon: 'M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z',
    color: '#4b5563',
  },
]

const selectedService = ref<string | null>(null)
const ticket = ref<string | null>(null)
const isLoading = ref(false)
const waitingCount = computed(() => {
  if (!selectedService.value) return 0
  return queue.waitingList.filter((w) => w.serviceName === selectedService.value).length
})

function selectService(name: string) {
  selectedService.value = name
  ticket.value = null
}

async function takeNumber() {
  if (!selectedService.value || isLoading.value) return
  isLoading.value = true
  try {
    await admin.addQueue(selectedService.value)
    // grab the last added number from activity log
    const last = admin.activityLog.find(
      (l) => l.type === 'added' && l.serviceName === selectedService.value,
    )
    ticket.value = last?.queueNumber ?? null
  } finally {
    isLoading.value = false
  }
}

function reset() {
  selectedService.value = null
  ticket.value = null
}

onMounted(async () => {
  await queue.connect()
  if (queue.connectionState !== 'connected') {
    queue.initMockData()
  }
})
</script>

<template>
  <div class="take-root">
    <!-- ── Nav Bar ── -->
    <header class="take-header">
      <div class="take-brand">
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
          <div class="take-brand-title">AMBIL NOMOR ANTRIAN</div>
          <div class="take-brand-sub">Pilih layanan yang Anda butuhkan</div>
        </div>
      </div>
      <nav class="take-nav">
        <RouterLink to="/" class="take-nav-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.641 0-8.574-3.007-9.964-7.178Z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
          </svg>
          Display
        </RouterLink>
        <RouterLink to="/admin" class="take-nav-btn take-nav-btn--admin">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3"
            />
          </svg>
          Admin
        </RouterLink>
      </nav>
    </header>

    <!-- ── Body ── -->
    <main class="take-body">
      <!-- ── TICKET VIEW ── -->
      <Transition name="ticket-pop">
        <div v-if="ticket" class="ticket-overlay">
          <div class="ticket-card">
            <div class="ticket-header">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.5 6v.75a3.75 3.75 0 0 1-7.5 0V6m-2.25 9H18a2.25 2.25 0 0 0 2.25-2.25v-7.5A2.25 2.25 0 0 0 18 3H6a2.25 2.25 0 0 0-2.25 2.25v7.5A2.25 2.25 0 0 0 6 15Zm7.5 5.25H9.75A2.25 2.25 0 0 1 7.5 18v-.75h9V18a2.25 2.25 0 0 1-2.25 2.25Z"
                />
              </svg>
              Nomor Antrian Anda
            </div>

            <div
              class="ticket-service-tag"
              :style="{
                background:
                  availableServices.find((s) => s.name === selectedService)?.color ?? '#6b7280',
              }"
            >
              {{ selectedService }}
            </div>

            <div class="ticket-number">{{ ticket }}</div>

            <div class="ticket-info">
              <div class="ticket-info-row">
                <span>Menunggu di depan Anda</span>
                <strong>{{ waitingCount > 0 ? waitingCount - 1 : 0 }} orang</strong>
              </div>
              <div class="ticket-info-row">
                <span>Harap perhatikan layar display</span>
              </div>
            </div>

            <div class="ticket-divider"></div>

            <p class="ticket-notice">Simpan nomor ini. Anda akan dipanggil sesuai urutan.</p>

            <button class="btn-take-again" @click="reset">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Ambil Nomor Lain
            </button>
          </div>
        </div>
      </Transition>

      <!-- ── SERVICE SELECTION ── -->
      <div v-if="!ticket" class="service-section">
        <h2 class="section-title">Pilih Layanan</h2>
        <p class="section-sub">Sentuh layanan yang Anda perlukan</p>

        <div class="service-grid">
          <button
            v-for="svc in availableServices"
            :key="svc.name"
            class="service-card"
            :class="{ 'is-selected': selectedService === svc.name }"
            :style="{ '--svc-color': svc.color }"
            @click="selectService(svc.name)"
          >
            <div class="svc-icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path stroke-linecap="round" stroke-linejoin="round" :d="svc.icon" />
              </svg>
            </div>
            <div class="svc-name">{{ svc.name }}</div>
            <div class="svc-waiting">
              {{ queue.waitingList.filter((w) => w.serviceName === svc.name).length }} menunggu
            </div>
            <div v-if="selectedService === svc.name" class="svc-check">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            </div>
          </button>
        </div>

        <Transition name="slide-up">
          <div v-if="selectedService" class="take-action-bar">
            <div class="selected-info">
              <span
                class="selected-dot"
                :style="{
                  background: availableServices.find((s) => s.name === selectedService)?.color,
                }"
              ></span>
              <strong>{{ selectedService }}</strong>
              <span class="selected-queue-count">· {{ waitingCount }} orang menunggu</span>
            </div>
            <button class="btn-take" :disabled="isLoading" @click="takeNumber">
              <svg
                v-if="!isLoading"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.5 6v.75a3.75 3.75 0 0 1-7.5 0V6m-2.25 9H18a2.25 2.25 0 0 0 2.25-2.25v-7.5A2.25 2.25 0 0 0 18 3H6a2.25 2.25 0 0 0-2.25 2.25v7.5A2.25 2.25 0 0 0 6 15Zm7.5 5.25H9.75A2.25 2.25 0 0 1 7.5 18v-.75h9V18a2.25 2.25 0 0 1-2.25 2.25Z"
                />
              </svg>
              <svg
                v-else
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="spin"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              {{ isLoading ? 'Memproses...' : 'Ambil Nomor Antrian' }}
            </button>
          </div>
        </Transition>
      </div>
    </main>
  </div>
</template>

<style scoped>
/* ── Root ── */
.take-root {
  min-height: 100vh;
  height: 100%;
  background: #f0f4f8;
  display: flex;
  flex-direction: column;
  font-family: 'Inter', 'Segoe UI', sans-serif;
  overflow-y: auto;
}

/* ── Header ── */
.take-header {
  background: #1e3a5f;
  padding: 0.9rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.25);
}

.take-brand {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.brand-icon {
  width: 44px;
  height: 44px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-icon svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

.take-brand-title {
  font-size: 1rem;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.06em;
}

.take-brand-sub {
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 1px;
}

.take-nav {
  display: flex;
  gap: 0.6rem;
}

.take-nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 1rem;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
  transition:
    background 0.15s,
    color 0.15s;
}

.take-nav-btn svg {
  width: 16px;
  height: 16px;
}

.take-nav-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.take-nav-btn--admin {
  background: rgba(255, 200, 80, 0.15);
  border-color: rgba(255, 200, 80, 0.3);
  color: #ffd970;
}

.take-nav-btn--admin:hover {
  background: rgba(255, 200, 80, 0.28);
  color: #ffe898;
}

/* ── Body ── */
.take-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2.5rem 1.5rem 6rem;
  position: relative;
}

/* ── Section ── */
.service-section {
  width: 100%;
  max-width: 960px;
  text-align: center;
}

.section-title {
  font-size: 1.6rem;
  font-weight: 700;
  color: #1e3a5f;
  margin: 0 0 0.3rem;
}

.section-sub {
  font-size: 0.95rem;
  color: #6b7280;
  margin: 0 0 2rem;
}

/* ── Service Grid ── */
.service-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.service-card {
  position: relative;
  background: #fff;
  border: 2px solid transparent;
  border-radius: 16px;
  padding: 1.6rem 1rem 1.2rem;
  cursor: pointer;
  transition:
    transform 0.15s,
    box-shadow 0.15s,
    border-color 0.15s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.07);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
  text-align: center;
}

.service-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: var(--svc-color);
}

.service-card.is-selected {
  border-color: var(--svc-color);
  background: color-mix(in srgb, var(--svc-color) 8%, #fff);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--svc-color) 18%, transparent);
}

.svc-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--svc-color) 15%, #fff);
  display: flex;
  align-items: center;
  justify-content: center;
}

.svc-icon-wrap svg {
  width: 26px;
  height: 26px;
  color: var(--svc-color);
}

.svc-name {
  font-size: 0.9rem;
  font-weight: 700;
  color: #1e293b;
}

.svc-waiting {
  font-size: 0.75rem;
  color: #6b7280;
}

.svc-check {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--svc-color);
  display: flex;
  align-items: center;
  justify-content: center;
}

.svc-check svg {
  width: 13px;
  height: 13px;
  color: #fff;
}

/* ── Action Bar ── */
.take-action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: #fff;
  border-top: 1px solid #e2e8f0;
  padding: 1rem 2rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1);
  z-index: 50;
}

.selected-info {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.95rem;
  color: #1e293b;
}

.selected-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.selected-queue-count {
  color: #6b7280;
  font-weight: 400;
}

.btn-take {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 2rem;
  background: #1e3a5f;
  color: #fff;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 700;
  cursor: pointer;
  transition:
    background 0.15s,
    transform 0.1s;
}

.btn-take:hover:not(:disabled) {
  background: #16304f;
  transform: scale(1.02);
}

.btn-take:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-take svg {
  width: 20px;
  height: 20px;
}

/* ── Ticket Overlay ── */
.ticket-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1.5rem;
}

.ticket-card {
  background: #fff;
  border-radius: 20px;
  padding: 2.5rem 2rem;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.ticket-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.ticket-header svg {
  width: 18px;
  height: 18px;
}

.ticket-service-tag {
  padding: 0.35rem 1.1rem;
  border-radius: 999px;
  color: #fff;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.ticket-number {
  font-size: 5rem;
  font-weight: 900;
  color: #1e3a5f;
  line-height: 1;
  letter-spacing: -0.02em;
}

.ticket-info {
  width: 100%;
  background: #f8fafc;
  border-radius: 10px;
  padding: 0.9rem 1.2rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.ticket-info-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.85rem;
  color: #475569;
}

.ticket-divider {
  width: 100%;
  border-top: 2px dashed #e2e8f0;
}

.ticket-notice {
  font-size: 0.8rem;
  color: #94a3b8;
  margin: 0;
}

.btn-take-again {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.5rem;
  padding: 0.7rem 1.8rem;
  background: #1e3a5f;
  color: #fff;
  border: none;
  border-radius: 10px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-take-again:hover {
  background: #16304f;
}

.btn-take-again svg {
  width: 16px;
  height: 16px;
}

/* ── Spinner ── */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.spin {
  animation: spin 0.8s linear infinite;
}

/* ── Transitions ── */
.slide-up-enter-active,
.slide-up-leave-active {
  transition:
    opacity 0.25s,
    transform 0.25s;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.ticket-pop-enter-active {
  transition:
    opacity 0.2s,
    transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}
.ticket-pop-leave-active {
  transition: opacity 0.15s;
}
.ticket-pop-enter-from {
  opacity: 0;
  transform: scale(0.85);
}
.ticket-pop-leave-to {
  opacity: 0;
}

/* ── Responsive: Tablet (≤ 768px) ── */
@media (max-width: 768px) {
  .take-header {
    padding: 0.75rem 1.25rem;
    gap: 0.75rem;
  }

  .take-brand-title {
    font-size: 0.85rem;
  }

  .take-brand-sub {
    display: none;
  }

  .brand-icon {
    width: 36px;
    height: 36px;
  }

  .brand-icon svg {
    width: 20px;
    height: 20px;
  }

  .take-nav-btn {
    padding: 0.4rem 0.75rem;
    font-size: 0.78rem;
  }

  .take-body {
    padding: 2rem 1rem 7rem;
  }

  .section-title {
    font-size: 1.35rem;
  }

  .section-sub {
    font-size: 0.875rem;
    margin-bottom: 1.5rem;
  }

  .service-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 0.75rem;
  }

  .service-card {
    padding: 1.25rem 0.75rem 1rem;
  }

  .svc-icon-wrap {
    width: 44px;
    height: 44px;
  }

  .svc-icon-wrap svg {
    width: 22px;
    height: 22px;
  }

  .svc-name {
    font-size: 0.82rem;
  }

  .take-action-bar {
    padding: 0.875rem 1.25rem;
  }

  .btn-take {
    padding: 0.65rem 1.5rem;
    font-size: 0.9rem;
  }

  .ticket-card {
    padding: 2rem 1.5rem;
  }

  .ticket-number {
    font-size: 4rem;
  }
}

/* ── Responsive: Mobile (≤ 480px) ── */
@media (max-width: 480px) {
  .take-header {
    padding: 0.65rem 1rem;
    flex-wrap: wrap;
  }

  .take-brand-title {
    font-size: 0.8rem;
    letter-spacing: 0.03em;
  }

  /* Show only icon in nav buttons on small screens */
  .take-nav-btn span,
  .take-nav-btn {
    font-size: 0;
  }

  .take-nav-btn svg {
    width: 18px;
    height: 18px;
  }

  .take-nav-btn {
    padding: 0.5rem 0.6rem;
    gap: 0;
  }

  .take-body {
    padding: 1.5rem 0.75rem 8rem;
  }

  .section-title {
    font-size: 1.2rem;
  }

  .section-sub {
    font-size: 0.82rem;
    margin-bottom: 1.25rem;
  }

  /* 2 columns on mobile */
  .service-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.6rem;
  }

  .service-card {
    padding: 1rem 0.6rem 0.875rem;
    border-radius: 12px;
    gap: 0.4rem;
  }

  .svc-icon-wrap {
    width: 40px;
    height: 40px;
    border-radius: 10px;
  }

  .svc-icon-wrap svg {
    width: 20px;
    height: 20px;
  }

  .svc-name {
    font-size: 0.78rem;
  }

  .svc-waiting {
    font-size: 0.68rem;
  }

  /* Stack action bar vertically */
  .take-action-bar {
    flex-direction: column;
    align-items: stretch;
    padding: 0.875rem 1rem;
    gap: 0.625rem;
  }

  .selected-info {
    font-size: 0.85rem;
    justify-content: center;
  }

  .btn-take {
    width: 100%;
    justify-content: center;
    padding: 0.85rem 1rem;
    font-size: 0.95rem;
    border-radius: 10px;
  }

  /* Ticket */
  .ticket-overlay {
    padding: 1rem;
    align-items: flex-end;
  }

  .ticket-card {
    padding: 1.75rem 1.25rem 1.5rem;
    border-radius: 16px;
    max-width: 100%;
    gap: 0.875rem;
  }

  .ticket-number {
    font-size: 3.5rem;
  }

  .ticket-info {
    padding: 0.75rem 1rem;
  }

  .ticket-info-row {
    font-size: 0.8rem;
  }

  .btn-take-again {
    width: 100%;
    justify-content: center;
    padding: 0.75rem 1rem;
  }
}

/* ── Responsive: Small phones (≤ 360px) ── */
@media (max-width: 360px) {
  .service-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 0.5rem;
  }

  .service-card {
    padding: 0.875rem 0.5rem 0.75rem;
  }

  .svc-icon-wrap {
    width: 36px;
    height: 36px;
  }

  .svc-icon-wrap svg {
    width: 18px;
    height: 18px;
  }

  .ticket-number {
    font-size: 3rem;
  }
}
</style>

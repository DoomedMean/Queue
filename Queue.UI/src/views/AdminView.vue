<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useQueueStore } from '@/stores/queue'
import { useAdminStore } from '@/stores/admin'
import { useVoice } from '@/composables/useVoice'

const { announce: voiceAnnounce } = useVoice()

const queue = useQueueStore()
const admin = useAdminStore()

// Watch announcement queue and play voice
watch(
  () => queue.announcementQueue.length,
  (newLen) => {
    if (newLen > 0) {
      const payload = queue.shiftAnnouncementQueue()
      if (payload) {
        voiceAnnounce(payload.queueNumber, payload.counterName)
      }
    }
  },
)

// ── Add Queue form ──
const showAddForm = ref(false)
const addServiceName = ref(admin.counters[0]?.serviceName ?? 'Teller')
const addCustomNumber = ref('')

// ── Add Counter form ──
const showAddCounter = ref(false)
const newCounterName = ref('')
const newCounterService = ref('Teller')
const availableServices = [
  'Teller',
  'Customer Service',
  'Kredit',
  'Investasi',
  'Priority Banking',
  'Trade Finance',
  'Safe Deposit Box',
]

// ── Dev Tools (temporary — remove before production) ──
const showDevTools = ref(false)
const devService = ref('Teller')
const devCounter = ref(admin.counters[0]?.name ?? 'Teller 1')

function devSimulateCall() {
  const prefix: Record<string, string> = {
    Teller: 'A',
    'Customer Service': 'C',
    Kredit: 'K',
    Investasi: 'I',
    'Priority Banking': 'P',
    'Trade Finance': 'F',
    'Safe Deposit Box': 'S',
  }
  const p = prefix[devService.value] ?? 'X'
  const n = String(Math.floor(Math.random() * 900) + 100)
  const num = `${p}${n}`
  // Add to waiting first, then call
  queue.addToWaiting(num, devService.value)
  setTimeout(() => {
    queue.handleQueueCalledAdmin({
      queueNumber: num,
      counterName: devCounter.value,
      serviceName: devService.value,
    })
  }, 400)
}

function devAddBulk() {
  const services = availableServices.slice(0, 4)
  const prefix: Record<string, string> = {
    Teller: 'A',
    'Customer Service': 'C',
    Kredit: 'K',
    Investasi: 'I',
    'Priority Banking': 'P',
    'Trade Finance': 'F',
    'Safe Deposit Box': 'S',
  }
  services.forEach((svc) => {
    for (let i = 0; i < 3; i++) {
      const n = String(Math.floor(Math.random() * 900) + 100)
      queue.addToWaiting(`${prefix[svc] ?? 'X'}${n}`, svc)
    }
  })
}

function devClearAll() {
  queue.servingList.splice(0)
  queue.waitingList.splice(0)
}

// ── Confirm dialog ──
const confirmDialog = ref<{ message: string; action: () => void } | null>(null)

function confirm(message: string, action: () => void) {
  confirmDialog.value = { message, action }
}

function doConfirm() {
  confirmDialog.value?.action()
  confirmDialog.value = null
}

// ── Activity log filter ──
const logFilter = ref<'all' | 'called' | 'completed' | 'added' | 'skipped'>('all')
const filteredLog = computed(() => {
  if (logFilter.value === 'all') return admin.activityLog
  return admin.activityLog.filter((l) => l.type === logFilter.value)
})

// ── Service color map (shared) ──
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

const logTypeLabel: Record<string, string> = {
  called: 'Dipanggil',
  completed: 'Selesai',
  skipped: 'Dilewati',
  added: 'Ditambah',
}

const logTypeClass: Record<string, string> = {
  called: 'log-called',
  completed: 'log-completed',
  skipped: 'log-skipped',
  added: 'log-added',
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

async function submitAddQueue() {
  if (!addServiceName.value) return
  await admin.addQueue(addServiceName.value, addCustomNumber.value)
  addCustomNumber.value = ''
  showAddForm.value = false
}

function submitAddCounter() {
  if (!newCounterName.value.trim()) return
  admin.addCounter({ name: newCounterName.value.trim(), serviceName: newCounterService.value })
  newCounterName.value = ''
  showAddCounter.value = false
}

onMounted(async () => {
  await queue.connect()
  if (queue.connectionState !== 'connected') {
    queue.initMockData()
  }
})

onUnmounted(() => {
  // do not disconnect — display page may still be open
})
</script>

<template>
  <div class="admin-root">
    <!-- ── Sidebar ── -->
    <aside class="sidebar">
      <div class="sidebar-header">
        <div class="brand-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3"
            />
          </svg>
        </div>
        <div>
          <div class="brand-title">Admin Panel</div>
          <div class="brand-sub">Banking Queue</div>
        </div>
      </div>

      <div class="sidebar-section-label">COUNTER / TELLER</div>

      <nav class="counter-list">
        <button
          v-for="counter in admin.counters"
          :key="counter.name"
          class="counter-btn"
          :class="{ active: admin.selectedCounter.name === counter.name }"
          @click="admin.selectCounter(counter)"
        >
          <span
            class="counter-dot"
            :style="{ background: getServiceColor(counter.serviceName) }"
          ></span>
          <div class="counter-btn-text">
            <span class="counter-name">{{ counter.name }}</span>
            <span class="counter-service">{{ counter.serviceName }}</span>
          </div>
          <span
            v-if="queue.waitingList.filter((w) => w.serviceName === counter.serviceName).length > 0"
            class="counter-badge"
          >
            {{ queue.waitingList.filter((w) => w.serviceName === counter.serviceName).length }}
          </span>
        </button>
      </nav>

      <button class="btn-ghost btn-add-counter" @click="showAddCounter = !showAddCounter">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        Tambah Counter
      </button>

      <Transition name="slide-down">
        <form v-if="showAddCounter" class="mini-form" @submit.prevent="submitAddCounter">
          <input
            v-model="newCounterName"
            class="input"
            placeholder="Nama loket, e.g. Loket 5"
            required
          />
          <select v-model="newCounterService" class="input">
            <option v-for="s in availableServices" :key="s" :value="s">{{ s }}</option>
          </select>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary btn-sm">Simpan</button>
            <button type="button" class="btn btn-ghost btn-sm" @click="showAddCounter = false">
              Batal
            </button>
          </div>
        </form>
      </Transition>

      <!-- Connection status -->
      <div class="sidebar-footer">
        <div class="status-badge" :class="`status-${queue.connectionState}`">
          <span class="status-dot"></span>
          <span>{{
            queue.connectionState === 'connected'
              ? 'Terhubung'
              : queue.connectionState === 'reconnecting'
                ? 'Menghubungkan ulang...'
                : queue.connectionState === 'connecting'
                  ? 'Menghubungkan...'
                  : 'Offline (Demo)'
          }}</span>
        </div>
        <a href="/" class="link-display" target="_blank">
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
          Lihat Display
        </a>
      </div>
    </aside>

    <!-- ── Main Content ── -->
    <main class="admin-main">
      <!-- Toast notifications -->
      <Transition name="toast">
        <div v-if="admin.successMessage" class="toast toast-success">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            />
          </svg>
          {{ admin.successMessage }}
        </div>
      </Transition>
      <Transition name="toast">
        <div v-if="admin.errorMessage" class="toast toast-error">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
            />
          </svg>
          {{ admin.errorMessage }}
        </div>
      </Transition>

      <!-- ── Top bar ── -->
      <div class="main-topbar">
        <div>
          <h1 class="page-title">{{ admin.selectedCounter.name }}</h1>
          <div
            class="page-service-tag"
            :style="{ background: getServiceColor(admin.selectedCounter.serviceName) }"
          >
            {{ admin.selectedCounter.serviceName }}
          </div>
        </div>
        <div class="topbar-actions">
          <RouterLink to="/" class="btn btn-back">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
              />
            </svg>
            Display
          </RouterLink>
          <RouterLink to="/take" class="btn btn-take-queue-admin">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M16.5 6v.75a3.75 3.75 0 0 1-7.5 0V6m-2.25 9H18a2.25 2.25 0 0 0 2.25-2.25v-7.5A2.25 2.25 0 0 0 18 3H6a2.25 2.25 0 0 0-2.25 2.25v7.5A2.25 2.25 0 0 0 6 15Zm7.5 5.25H9.75A2.25 2.25 0 0 1 7.5 18v-.75h9V18a2.25 2.25 0 0 1-2.25 2.25Z"
              />
            </svg>
            Ambil Nomor
          </RouterLink>
          <button class="btn btn-dev" @click="showDevTools = !showDevTools">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0 0 21 18V6a2.25 2.25 0 0 0-2.25-2.25H5.25A2.25 2.25 0 0 0 3 6v12a2.25 2.25 0 0 0 2.25 2.25Z"
              />
            </svg>
            Dev Tools
          </button>
          <button class="btn btn-secondary" @click="showAddForm = !showAddForm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Tambah Antrian
          </button>
        </div>
      </div>

      <!-- Add queue form -->
      <Transition name="slide-down">
        <div v-if="showAddForm" class="add-queue-form card">
          <div class="card-title">Tambah Nomor Antrian Baru</div>
          <form class="inline-form" @submit.prevent="submitAddQueue">
            <div class="form-group">
              <label class="form-label">Layanan</label>
              <select v-model="addServiceName" class="input">
                <option v-for="s in availableServices" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Nomor (opsional)</label>
              <input
                v-model="addCustomNumber"
                class="input"
                placeholder="Otomatis jika kosong"
                maxlength="10"
              />
            </div>
            <div class="form-group form-group--action">
              <button type="submit" class="btn btn-primary" :disabled="admin.isLoading">
                Tambahkan
              </button>
              <button type="button" class="btn btn-ghost" @click="showAddForm = false">
                Batal
              </button>
            </div>
          </form>
        </div>
      </Transition>

      <!-- ── DEV TOOLS (temporary — remove before production) ── -->
      <Transition name="slide-down">
        <div v-if="showDevTools" class="devtools-panel">
          <div class="devtools-header">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
              />
            </svg>
            DEV TOOLS — Hapus sebelum production
          </div>

          <div class="devtools-controls">
            <div class="devtools-group">
              <label class="devtools-label">Layanan</label>
              <select v-model="devService" class="input input-sm">
                <option v-for="s in availableServices" :key="s" :value="s">{{ s }}</option>
              </select>
            </div>
            <div class="devtools-group">
              <label class="devtools-label">Counter tujuan</label>
              <select v-model="devCounter" class="input input-sm">
                <option v-for="c in admin.counters" :key="c.name" :value="c.name">
                  {{ c.name }}
                </option>
              </select>
            </div>
            <button
              class="btn btn-dev-action"
              title="Tambah 1 nomor acak ke antrian, lalu panggil ke counter pilihan"
              @click="devSimulateCall"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"
                />
              </svg>
              Simulasi Panggil
            </button>
            <button
              class="btn btn-dev-action"
              title="Tambah 12 nomor (3 per layanan, 4 layanan)"
              @click="devAddBulk"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                />
              </svg>
              Isi Antrian (12 nomor)
            </button>
            <button
              class="btn btn-dev-danger"
              title="Hapus semua data antrian"
              @click="confirm('Reset semua data antrian?', devClearAll)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                />
              </svg>
              Reset Semua
            </button>
            <button
              class="btn btn-dev-neutral"
              title="Muat ulang mock data awal"
              @click="queue.initMockData()"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Muat Mock Data
            </button>
          </div>
        </div>
      </Transition>

      <!-- ── Stats row ── -->
      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-number stat-waiting">{{ admin.waitingForSelectedService.length }}</div>
          <div class="stat-label">Menunggu</div>
        </div>
        <div class="stat-card">
          <div class="stat-number stat-serving">{{ queue.totalServing }}</div>
          <div class="stat-label">Dilayani (semua loket)</div>
        </div>
        <div class="stat-card">
          <div class="stat-number stat-done">
            {{ admin.activityLog.filter((l) => l.type === 'completed').length }}
          </div>
          <div class="stat-label">Selesai hari ini</div>
        </div>
        <div class="stat-card">
          <div class="stat-number stat-total">{{ queue.totalWaiting }}</div>
          <div class="stat-label">Total menunggu</div>
        </div>
      </div>

      <!-- ── Content Grid ── -->
      <div class="content-grid">
        <!-- Left: Action Panel -->
        <div class="col-actions">
          <!-- Currently serving this counter -->
          <div class="card">
            <div class="card-title">Sedang Dilayani</div>
            <div v-if="admin.servingAtSelectedCounter" class="serving-now">
              <div class="serving-number">
                {{ admin.servingAtSelectedCounter.queueNumber }}
              </div>
              <div
                class="serving-service"
                :style="{ background: getServiceColor(admin.servingAtSelectedCounter.serviceName) }"
              >
                {{ admin.servingAtSelectedCounter.serviceName }}
              </div>
              <div class="serving-time">
                Dipanggil pukul
                {{ formatTime(admin.servingAtSelectedCounter.calledAt) }}
              </div>
              <button
                class="btn btn-complete"
                :disabled="admin.isLoading"
                @click="
                  confirm(
                    `Tandai nomor ${admin.servingAtSelectedCounter?.queueNumber} sebagai selesai?`,
                    admin.completeCurrentQueue,
                  )
                "
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
                Selesai Dilayani
              </button>
            </div>
            <div v-else class="empty-serving">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                />
              </svg>
              <p>Loket kosong</p>
            </div>
          </div>

          <!-- Call next -->
          <div class="card">
            <div class="card-title">Panggil Berikutnya</div>
            <div class="next-preview">
              <div class="next-label">Antrian selanjutnya:</div>
              <div v-if="admin.nextInLine" class="next-number">
                {{ admin.nextInLine.queueNumber }}
              </div>
              <div v-else class="next-empty">— kosong —</div>
            </div>
            <div class="call-next-actions">
              <button
                class="btn btn-call"
                :disabled="admin.isLoading || !admin.nextInLine"
                @click="admin.announceNextQueue()"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 1 1 0-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 0 1-1.44-4.282m3.102.069a18.03 18.03 0 0 1-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 0 1 8.835 2.535M10.34 6.66a23.847 23.847 0 0 1 8.835-2.535m0 0A23.74 23.74 0 0 1 18.795 3m.38 1.125a23.91 23.91 0 0 1 1.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 0 0 1.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 0 1 0 3.46"
                  />
                </svg>
                Panggil (Umumkan)
              </button>
              <button
                class="btn btn-serve"
                :disabled="admin.isLoading || !admin.nextInLine"
                @click="admin.callNext()"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                  />
                </svg>
                Mulai Layani
              </button>
            </div>
          </div>

          <!-- All counters overview -->
          <div class="card">
            <div class="card-title">Semua Loket</div>
            <div class="counters-overview">
              <div
                v-for="counter in admin.counters"
                :key="counter.name"
                class="counter-row"
                :class="{ 'counter-row--active': admin.selectedCounter.name === counter.name }"
              >
                <div
                  class="counter-row-dot"
                  :style="{ background: getServiceColor(counter.serviceName) }"
                ></div>
                <div class="counter-row-info">
                  <div class="counter-row-name">{{ counter.name }}</div>
                  <div class="counter-row-service">{{ counter.serviceName }}</div>
                </div>
                <div class="counter-row-status">
                  <template v-if="queue.servingList.find((s) => s.counterName === counter.name)">
                    <span class="tag-serving">{{
                      queue.servingList.find((s) => s.counterName === counter.name)?.queueNumber
                    }}</span>
                  </template>
                  <template v-else>
                    <span class="tag-idle">Kosong</span>
                  </template>
                </div>
                <button
                  class="btn-icon"
                  title="Hapus loket"
                  @click="
                    confirm(`Hapus ${counter.name}?`, () => admin.removeCounter(counter.name))
                  "
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Middle: Waiting queue for selected service -->
        <div class="col-queue">
          <div class="card card-fill">
            <div class="card-title-row">
              <span class="card-title"
                >Antrian Menunggu — {{ admin.selectedCounter.serviceName }}</span
              >
              <span class="count-badge">{{ admin.waitingForSelectedService.length }}</span>
            </div>

            <div v-if="admin.waitingForSelectedService.length === 0" class="empty-state">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"
                />
              </svg>
              <p>Tidak ada antrian menunggu</p>
            </div>

            <TransitionGroup v-else name="row" tag="div" class="queue-table">
              <div
                v-for="(item, idx) in admin.waitingForSelectedService"
                :key="item.id"
                class="queue-row"
                :class="{ 'queue-row--first': idx === 0 }"
              >
                <div class="queue-row-pos">{{ idx + 1 }}</div>
                <div class="queue-row-number">{{ item.queueNumber }}</div>
                <div class="queue-row-time">{{ formatTime(item.registeredAt) }}</div>
                <div class="queue-row-actions">
                  <button
                    class="btn btn-sm btn-primary"
                    :disabled="admin.isLoading"
                    @click="admin.announceQueue(item.queueNumber)"
                  >
                    Panggil
                  </button>
                  <button
                    class="btn btn-sm btn-serve"
                    :disabled="admin.isLoading"
                    @click="admin.callSpecific(item.queueNumber)"
                  >
                    Layani
                  </button>
                  <button
                    class="btn btn-sm btn-danger"
                    :disabled="admin.isLoading"
                    @click="
                      confirm(`Lewati nomor ${item.queueNumber}?`, () =>
                        admin.skipQueue(item.queueNumber),
                      )
                    "
                  >
                    Lewati
                  </button>
                </div>
              </div>
            </TransitionGroup>
          </div>
        </div>

        <!-- Right: Activity Log -->
        <div class="col-log">
          <div class="card card-fill">
            <div class="card-title-row">
              <span class="card-title">Riwayat Aktivitas</span>
              <span class="count-badge">{{ admin.activityLog.length }}</span>
            </div>

            <div class="log-filters">
              <button
                v-for="f in ['all', 'called', 'completed', 'added', 'skipped'] as const"
                :key="f"
                class="filter-chip"
                :class="{ active: logFilter === f }"
                @click="logFilter = f"
              >
                {{ f === 'all' ? 'Semua' : logTypeLabel[f] }}
              </button>
            </div>

            <div v-if="filteredLog.length === 0" class="empty-state">
              <p>Belum ada aktivitas</p>
            </div>

            <TransitionGroup v-else name="row" tag="div" class="log-list">
              <div v-for="entry in filteredLog" :key="entry.id" class="log-entry">
                <div class="log-left">
                  <span class="log-type" :class="logTypeClass[entry.type]">
                    {{ logTypeLabel[entry.type] }}
                  </span>
                  <span class="log-number">{{ entry.queueNumber }}</span>
                  <span v-if="entry.counterName" class="log-meta">{{ entry.counterName }}</span>
                </div>
                <div class="log-time">{{ formatTime(entry.timestamp) }}</div>
              </div>
            </TransitionGroup>
          </div>
        </div>
      </div>
    </main>

    <!-- ── Confirm Dialog ── -->
    <Transition name="modal">
      <div v-if="confirmDialog" class="modal-overlay" @click.self="confirmDialog = null">
        <div class="modal">
          <div class="modal-body">{{ confirmDialog.message }}</div>
          <div class="modal-actions">
            <button class="btn btn-primary" @click="doConfirm">Ya, lanjutkan</button>
            <button class="btn btn-ghost" @click="confirmDialog = null">Batal</button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* ── Root layout ── */
.admin-root {
  display: flex;
  height: 100vh;
  width: 100vw;
  background: #0b0f1a;
  color: #cbd5e1;
  font-family:
    'Segoe UI',
    system-ui,
    -apple-system,
    sans-serif;
  overflow: hidden;
}

/* ── Sidebar ── */
.sidebar {
  width: 240px;
  flex-shrink: 0;
  background: #0d1117;
  border-right: 1px solid #1e2d4a;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overflow-x: hidden;
}

.sidebar::-webkit-scrollbar {
  width: 4px;
}
.sidebar::-webkit-scrollbar-track {
  background: transparent;
}
.sidebar::-webkit-scrollbar-thumb {
  background: #1e3a5f;
  border-radius: 2px;
}

.sidebar-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1.25rem 1rem;
  border-bottom: 1px solid #1e2d4a;
  flex-shrink: 0;
}

.brand-icon {
  width: 36px;
  height: 36px;
  color: #38bdf8;
  flex-shrink: 0;
}
.brand-icon svg {
  width: 100%;
  height: 100%;
}
.brand-title {
  font-size: 0.9rem;
  font-weight: 700;
  color: #f0f9ff;
  line-height: 1.2;
}
.brand-sub {
  font-size: 0.6rem;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.sidebar-section-label {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  color: #334155;
  padding: 1rem 1rem 0.4rem;
}

.counter-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 0.5rem;
}

.counter-btn {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.75rem;
  border-radius: 0.5rem;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.15s;
  text-align: left;
  width: 100%;
}

.counter-btn:hover {
  background: #161b2e;
  color: #e2e8f0;
}
.counter-btn.active {
  background: #1e3a5f;
  color: #e2e8f0;
}

.counter-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.counter-btn-text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.counter-name {
  font-size: 0.8rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.counter-service {
  font-size: 0.6rem;
  color: #475569;
}

.counter-badge {
  background: #1e3a5f;
  color: #38bdf8;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.45rem;
  border-radius: 9999px;
  flex-shrink: 0;
}
.counter-btn.active .counter-badge {
  background: #0ea5e9;
  color: #fff;
}

.btn-ghost {
  background: transparent;
  border: 1px dashed #1e3a5f;
  color: #475569;
  cursor: pointer;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.75rem;
  transition: all 0.15s;
}
.btn-ghost:hover {
  border-color: #38bdf8;
  color: #38bdf8;
}

.btn-add-counter {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0.75rem 0.5rem 0;
  width: calc(100% - 1rem);
}
.btn-add-counter svg {
  width: 14px;
  height: 14px;
}

.mini-form {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  border-top: 1px solid #1e2d4a;
  margin-top: 0.5rem;
}

.sidebar-footer {
  margin-top: auto;
  padding: 1rem;
  border-top: 1px solid #1e2d4a;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.link-display {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.7rem;
  color: #475569;
  text-decoration: none;
  transition: color 0.15s;
}
.link-display:hover {
  color: #38bdf8;
}
.link-display svg {
  width: 14px;
  height: 14px;
}

/* ── Status badge ── */
.status-badge {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.status-connected {
  color: #10b981;
}
.status-connecting,
.status-reconnecting {
  color: #f59e0b;
}
.status-disconnected {
  color: #ef4444;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
  flex-shrink: 0;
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

/* ── Main area ── */
.admin-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 1.25rem 1.5rem;
  gap: 1rem;
  position: relative;
}

/* ── Toast ── */
.toast {
  position: absolute;
  top: 1rem;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.25rem;
  border-radius: 0.625rem;
  font-size: 0.8rem;
  font-weight: 500;
  pointer-events: none;
  white-space: nowrap;
}
.toast svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.toast-success {
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.4);
  color: #6ee7b7;
}
.toast-error {
  background: rgba(239, 68, 68, 0.15);
  border: 1px solid rgba(239, 68, 68, 0.4);
  color: #fca5a5;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-8px);
}

/* ── Top bar ── */
.main-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.page-title {
  font-size: 1.4rem;
  font-weight: 800;
  color: #f0f9ff;
  line-height: 1;
  margin-bottom: 0.35rem;
}
.page-service-tag {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #fff;
  padding: 0.15rem 0.6rem;
  border-radius: 9999px;
}

.topbar-actions {
  display: flex;
  gap: 0.5rem;
}

/* ── Buttons ── */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1.1rem;
  border-radius: 0.5rem;
  border: none;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.btn svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}
.btn-sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.72rem;
}

.btn-primary {
  background: #0ea5e9;
  color: #fff;
}
.btn-primary:hover:not(:disabled) {
  background: #0284c7;
}

.btn-secondary {
  background: #1e3a5f;
  color: #cbd5e1;
}
.btn-secondary:hover:not(:disabled) {
  background: #1e4a7f;
  color: #f0f9ff;
}

.btn-danger {
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.3);
}
.btn-danger:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.25);
}

.btn-serve {
  background: linear-gradient(135deg, #059669, #10b981);
  color: #fff;
}
.btn-serve:hover:not(:disabled) {
  background: linear-gradient(135deg, #047857, #059669);
}

.btn-complete {
  width: 100%;
  justify-content: center;
  background: linear-gradient(135deg, #059669, #10b981);
  color: #fff;
  padding: 0.75rem;
  font-size: 0.875rem;
  border-radius: 0.625rem;
  margin-top: 0.75rem;
}
.btn-complete:hover:not(:disabled) {
  background: linear-gradient(135deg, #047857, #059669);
}

.btn-call {
  width: 100%;
  justify-content: center;
  background: linear-gradient(135deg, #0ea5e9, #3b82f6);
  color: #fff;
  padding: 0.85rem;
  font-size: 0.875rem;
  border-radius: 0.625rem;
  letter-spacing: 0.02em;
}
.btn-call:hover:not(:disabled) {
  background: linear-gradient(135deg, #0284c7, #2563eb);
}

.btn-icon {
  width: 24px;
  height: 24px;
  border: none;
  background: transparent;
  color: #334155;
  cursor: pointer;
  border-radius: 0.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
  flex-shrink: 0;
}
.btn-icon:hover {
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
}
.btn-icon svg {
  width: 14px;
  height: 14px;
}

/* ── Stats row ── */
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
  flex-shrink: 0;
}

.stat-card {
  background: #0d1117;
  border: 1px solid #1e2d4a;
  border-radius: 0.75rem;
  padding: 0.875rem 1rem;
  text-align: center;
}
.stat-number {
  font-size: 2rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.stat-label {
  font-size: 0.62rem;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-top: 0.25rem;
}
.stat-waiting {
  color: #fbbf24;
}
.stat-serving {
  color: #38bdf8;
}
.stat-done {
  color: #34d399;
}
.stat-total {
  color: #a78bfa;
}

/* ── Content grid ── */
.content-grid {
  display: grid;
  grid-template-columns: 280px 1fr 260px;
  gap: 1rem;
  flex: 1;
  overflow: hidden;
  min-height: 0;
}

.col-actions {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow-y: auto;
}
.col-queue {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.col-log {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.col-actions::-webkit-scrollbar {
  width: 3px;
}
.col-actions::-webkit-scrollbar-track {
  background: transparent;
}
.col-actions::-webkit-scrollbar-thumb {
  background: #1e3a5f;
  border-radius: 2px;
}

/* ── Cards ── */
.card {
  background: #0d1117;
  border: 1px solid #1e2d4a;
  border-radius: 0.875rem;
  padding: 1rem 1.1rem;
}

.card-fill {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.card-title {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.15em;
  color: #475569;
  text-transform: uppercase;
  margin-bottom: 0.875rem;
}

.card-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.75rem;
  flex-shrink: 0;
}

.count-badge {
  background: #1e3a5f;
  color: #38bdf8;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.1rem 0.5rem;
  border-radius: 9999px;
}

/* ── Add queue form ── */
.add-queue-form {
  flex-shrink: 0;
}
.inline-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}
.form-group--action {
  flex-direction: row;
  align-items: flex-end;
  gap: 0.5rem;
  padding-top: 1.25rem;
}
.form-label {
  font-size: 0.65rem;
  color: #64748b;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.input {
  background: #0b0f1a;
  border: 1px solid #1e3a5f;
  color: #e2e8f0;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.8rem;
  outline: none;
  font-family: inherit;
  transition: border-color 0.15s;
  min-width: 140px;
}
.input:focus {
  border-color: #38bdf8;
}
.input::placeholder {
  color: #334155;
}
option {
  background: #0d1117;
}

/* ── Serving now ── */
.serving-now {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
}
.serving-number {
  font-size: 3rem;
  font-weight: 900;
  color: #f8fafc;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.serving-service {
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #fff;
  padding: 0.15rem 0.65rem;
  border-radius: 9999px;
}
.serving-time {
  font-size: 0.65rem;
  color: #475569;
}

.empty-serving {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  color: #334155;
  padding: 1rem 0;
}
.empty-serving svg {
  width: 32px;
  height: 32px;
  opacity: 0.4;
}
.empty-serving p {
  font-size: 0.75rem;
}

.call-next-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* ── Call next ── */
.next-preview {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.75rem;
  padding: 0.75rem;
  background: #0b0f1a;
  border-radius: 0.625rem;
  border: 1px solid #1e3a5f;
}
.next-label {
  font-size: 0.65rem;
  color: #475569;
}
.next-number {
  font-size: 1.5rem;
  font-weight: 800;
  color: #38bdf8;
  font-variant-numeric: tabular-nums;
  margin-left: auto;
}
.next-empty {
  font-size: 0.8rem;
  color: #334155;
  margin-left: auto;
}

/* ── Counters overview ── */
.counters-overview {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.counter-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.5rem 0.6rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  transition: all 0.15s;
}
.counter-row--active {
  background: rgba(14, 165, 233, 0.07);
  border-color: #1e3a5f;
}

.counter-row-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.counter-row-info {
  flex: 1;
  min-width: 0;
}
.counter-row-name {
  font-size: 0.75rem;
  font-weight: 600;
  color: #e2e8f0;
}
.counter-row-service {
  font-size: 0.6rem;
  color: #475569;
}

.tag-serving {
  font-size: 0.7rem;
  font-weight: 700;
  color: #38bdf8;
  background: rgba(14, 165, 233, 0.1);
  padding: 0.15rem 0.5rem;
  border-radius: 0.25rem;
}
.tag-idle {
  font-size: 0.65rem;
  color: #334155;
}

/* ── Queue table ── */
.queue-table {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  overflow-y: auto;
  flex: 1;
  padding-right: 0.25rem;
}
.queue-table::-webkit-scrollbar {
  width: 3px;
}
.queue-table::-webkit-scrollbar-track {
  background: transparent;
}
.queue-table::-webkit-scrollbar-thumb {
  background: #1e3a5f;
  border-radius: 2px;
}

.queue-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 0.75rem;
  background: #0b0f1a;
  border: 1px solid #1e2d4a;
  border-radius: 0.625rem;
  transition: all 0.2s;
}

.queue-row--first {
  border-color: rgba(14, 165, 233, 0.4);
  background: rgba(14, 165, 233, 0.04);
}

.queue-row-pos {
  font-size: 0.7rem;
  color: #334155;
  font-weight: 700;
  width: 20px;
  text-align: right;
  flex-shrink: 0;
}
.queue-row-number {
  font-size: 1.1rem;
  font-weight: 800;
  color: #e2e8f0;
  font-variant-numeric: tabular-nums;
  flex: 1;
}
.queue-row-time {
  font-size: 0.65rem;
  color: #475569;
  flex-shrink: 0;
}
.queue-row-actions {
  display: flex;
  gap: 0.4rem;
  flex-shrink: 0;
}

/* ── Log ── */
.log-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.75rem;
  flex-shrink: 0;
}

.filter-chip {
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  border: 1px solid #1e3a5f;
  background: transparent;
  color: #475569;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.filter-chip.active,
.filter-chip:hover {
  border-color: #38bdf8;
  color: #38bdf8;
  background: rgba(14, 165, 233, 0.08);
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  overflow-y: auto;
  flex: 1;
}
.log-list::-webkit-scrollbar {
  width: 3px;
}
.log-list::-webkit-scrollbar-track {
  background: transparent;
}
.log-list::-webkit-scrollbar-thumb {
  background: #1e3a5f;
  border-radius: 2px;
}

.log-entry {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.5rem 0.6rem;
  background: #0b0f1a;
  border-radius: 0.5rem;
  border: 1px solid #1e2d4a;
  gap: 0.5rem;
}

.log-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.log-type {
  font-size: 0.6rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 0.1rem 0.45rem;
  border-radius: 0.25rem;
  flex-shrink: 0;
}

.log-called {
  background: rgba(14, 165, 233, 0.15);
  color: #38bdf8;
}
.log-completed {
  background: rgba(16, 185, 129, 0.15);
  color: #34d399;
}
.log-skipped {
  background: rgba(245, 158, 11, 0.15);
  color: #fbbf24;
}
.log-added {
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
}

.log-number {
  font-size: 0.8rem;
  font-weight: 700;
  color: #e2e8f0;
  font-variant-numeric: tabular-nums;
}
.log-meta {
  font-size: 0.65rem;
  color: #475569;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.log-time {
  font-size: 0.65rem;
  color: #334155;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}

/* ── Empty state ── */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  color: #334155;
  padding: 2rem 0;
  flex: 1;
}
.empty-state svg {
  width: 36px;
  height: 36px;
  opacity: 0.35;
}
.empty-state p {
  font-size: 0.75rem;
}

/* ── Modal ── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}

.modal {
  background: #0d1117;
  border: 1px solid #1e3a5f;
  border-radius: 1rem;
  padding: 1.75rem;
  max-width: 360px;
  width: 90%;
}

.modal-body {
  font-size: 0.9rem;
  color: #e2e8f0;
  margin-bottom: 1.25rem;
  line-height: 1.5;
}
.modal-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
}

.modal-enter-active,
.modal-leave-active {
  transition: all 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal,
.modal-leave-to .modal {
  transform: scale(0.95);
}

/* ── Transition groups ── */
.row-enter-active {
  transition: all 0.3s ease;
}
.row-leave-active {
  transition: all 0.2s ease;
}
.row-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}
.row-leave-to {
  opacity: 0;
  transform: translateX(12px);
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* ── Back button ── */
.btn-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #1e3a5f;
  background: transparent;
  color: #94a3b8;
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-back svg {
  width: 15px;
  height: 15px;
}
.btn-back:hover {
  border-color: #38bdf8;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.06);
}

/* ── Take Queue button (temporary) ── */
.btn-take-queue-admin {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #2563eb;
  background: transparent;
  color: #93c5fd;
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-take-queue-admin svg {
  width: 15px;
  height: 15px;
}
.btn-take-queue-admin:hover {
  background: #2563eb;
  color: #fff;
}

/* ── Dev Tools button ── */
.btn-dev {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.55rem 1rem;
  border-radius: 0.5rem;
  border: 1px dashed rgba(251, 191, 36, 0.5);
  background: rgba(251, 191, 36, 0.06);
  color: #fbbf24;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-dev svg {
  width: 15px;
  height: 15px;
}
.btn-dev:hover {
  background: rgba(251, 191, 36, 0.12);
  border-color: #fbbf24;
}

/* ── Dev Tools panel ── */
.devtools-panel {
  background: rgba(251, 191, 36, 0.04);
  border: 1px dashed rgba(251, 191, 36, 0.35);
  border-radius: 0.75rem;
  padding: 0.875rem 1rem;
  flex-shrink: 0;
}

.devtools-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #f59e0b;
  margin-bottom: 0.75rem;
}
.devtools-header svg {
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}

.devtools-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.6rem;
}

.devtools-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.devtools-label {
  font-size: 0.6rem;
  color: #64748b;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.input-sm {
  padding: 0.4rem 0.6rem;
  font-size: 0.75rem;
  min-width: 120px;
}

.btn-dev-action {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(14, 165, 233, 0.4);
  background: rgba(14, 165, 233, 0.08);
  color: #38bdf8;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-dev-action svg {
  width: 14px;
  height: 14px;
}
.btn-dev-action:hover {
  background: rgba(14, 165, 233, 0.16);
  border-color: #38bdf8;
}

.btn-dev-danger {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 0.5rem;
  border: 1px solid rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.08);
  color: #fca5a5;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-dev-danger svg {
  width: 14px;
  height: 14px;
}
.btn-dev-danger:hover {
  background: rgba(239, 68, 68, 0.16);
  border-color: #ef4444;
}

.btn-dev-neutral {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 0.5rem;
  border: 1px solid #1e3a5f;
  background: transparent;
  color: #64748b;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;
  font-family: inherit;
}
.btn-dev-neutral svg {
  width: 14px;
  height: 14px;
}
.btn-dev-neutral:hover {
  background: #161b2e;
  color: #94a3b8;
  border-color: #475569;
}
</style>

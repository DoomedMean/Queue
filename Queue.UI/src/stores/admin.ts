import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { signalrService } from '@/services/signalrService'
import { useQueueStore } from '@/stores/queue'

export interface Counter {
  name: string
  serviceName: string
}

export interface ActivityLog {
  id: string
  type: 'called' | 'completed' | 'skipped' | 'added'
  queueNumber: string
  counterName?: string
  serviceName?: string
  timestamp: string
}

const DEFAULT_COUNTERS: Counter[] = [
  { name: 'Teller 1', serviceName: 'Teller' },
  { name: 'Teller 2', serviceName: 'Teller' },
  { name: 'CS 1', serviceName: 'Customer Service' },
  { name: 'Priority', serviceName: 'Priority Banking' },
]

const SERVICE_PREFIXES: Record<string, string> = {
  Teller: 'A',
  'Customer Service': 'C',
  Kredit: 'K',
  Investasi: 'I',
  'Priority Banking': 'P',
  'Trade Finance': 'F',
  'Safe Deposit Box': 'S',
}

export const useAdminStore = defineStore('admin', () => {
  const queueStore = useQueueStore()

  const counters = ref<Counter[]>([...DEFAULT_COUNTERS])
  const selectedCounter = ref<Counter>(DEFAULT_COUNTERS[0])
  const activityLog = ref<ActivityLog[]>([])
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)
  const successMessage = ref<string | null>(null)

  // Queue number counters per service (for offline/mock mode)
  const serviceCounters = ref<Record<string, number>>({})

  const servingAtSelectedCounter = computed(() =>
    queueStore.servingList.find((s) => s.counterName === selectedCounter.value.name),
  )

  const waitingForSelectedService = computed(() =>
    queueStore.waitingList.filter((w) => w.serviceName === selectedCounter.value.serviceName),
  )

  const nextInLine = computed(() => waitingForSelectedService.value[0] ?? null)

  function selectCounter(counter: Counter) {
    selectedCounter.value = counter
  }

  function addCounter(counter: Counter) {
    if (!counters.value.find((c) => c.name === counter.name)) {
      counters.value.push(counter)
    }
  }

  function removeCounter(name: string) {
    counters.value = counters.value.filter((c) => c.name !== name)
    if (selectedCounter.value.name === name && counters.value.length > 0) {
      selectedCounter.value = counters.value[0]
    }
  }

  function generateQueueNumber(serviceName: string): string {
    const prefix = SERVICE_PREFIXES[serviceName] ?? serviceName.charAt(0).toUpperCase()
    const current = (serviceCounters.value[serviceName] ?? 0) + 1
    serviceCounters.value[serviceName] = current
    return `${prefix}${String(current).padStart(3, '0')}`
  }

  function log(entry: Omit<ActivityLog, 'id' | 'timestamp'>) {
    activityLog.value.unshift({
      ...entry,
      id: `${Date.now()}-${Math.random()}`,
      timestamp: new Date().toISOString(),
    })
    if (activityLog.value.length > 100) activityLog.value.pop()
  }

  function showSuccess(msg: string) {
    successMessage.value = msg
    errorMessage.value = null
    setTimeout(() => {
      successMessage.value = null
    }, 3000)
  }

  function showError(msg: string) {
    errorMessage.value = msg
    successMessage.value = null
    setTimeout(() => {
      errorMessage.value = null
    }, 4000)
  }

  async function announceQueue(queueNumber: string) {
    const entry = queueStore.waitingList.find((w) => w.queueNumber === queueNumber)
    const serviceName = entry?.serviceName ?? selectedCounter.value.serviceName
    queueStore.announceOnly({ queueNumber, counterName: selectedCounter.value.name, serviceName })
    log({ type: 'called', queueNumber, counterName: selectedCounter.value.name, serviceName })
    showSuccess(`Nomor ${queueNumber} dipanggil.`)
  }

  async function announceNextQueue() {
    if (!nextInLine.value) {
      showError('Tidak ada antrian yang menunggu untuk layanan ini.')
      return
    }
    const { queueNumber } = nextInLine.value
    const serviceName = selectedCounter.value.serviceName
    queueStore.announceOnly({ queueNumber, counterName: selectedCounter.value.name, serviceName })
    log({ type: 'called', queueNumber, counterName: selectedCounter.value.name, serviceName })
    showSuccess(`Nomor ${queueNumber} dipanggil.`)
  }

  async function callNext() {
    if (!nextInLine.value) {
      showError('Tidak ada antrian yang menunggu untuk layanan ini.')
      return
    }
    isLoading.value = true
    try {
      if (queueStore.isConnected) {
        await signalrService.invokeCallNext(
          selectedCounter.value.name,
          selectedCounter.value.serviceName,
        )
      } else {
        // Offline mock: update store directly
        queueStore.handleQueueCalledAdmin({
          queueNumber: nextInLine.value.queueNumber,
          counterName: selectedCounter.value.name,
          serviceName: selectedCounter.value.serviceName,
        })
      }
      log({
        type: 'called',
        queueNumber: nextInLine.value.queueNumber,
        counterName: selectedCounter.value.name,
        serviceName: selectedCounter.value.serviceName,
      })
      showSuccess(`Nomor ${nextInLine.value.queueNumber} berhasil dipanggil.`)
    } catch {
      showError('Gagal memanggil antrian. Periksa koneksi server.')
    } finally {
      isLoading.value = false
    }
  }

  async function callSpecific(queueNumber: string) {
    const entry = queueStore.waitingList.find((w) => w.queueNumber === queueNumber)
    const serviceName = entry?.serviceName ?? selectedCounter.value.serviceName
    isLoading.value = true
    try {
      if (queueStore.isConnected) {
        await signalrService.invokeCallSpecific(
          queueNumber,
          selectedCounter.value.name,
          serviceName,
        )
      } else {
        queueStore.handleQueueCalledAdmin({
          queueNumber,
          counterName: selectedCounter.value.name,
          serviceName,
        })
      }
      log({ type: 'called', queueNumber, counterName: selectedCounter.value.name, serviceName })
      showSuccess(`Nomor ${queueNumber} berhasil dipanggil.`)
    } catch {
      showError('Gagal memanggil nomor. Periksa koneksi server.')
    } finally {
      isLoading.value = false
    }
  }

  async function completeCurrentQueue() {
    const serving = servingAtSelectedCounter.value
    if (!serving) {
      showError('Tidak ada antrian aktif di loket ini.')
      return
    }
    isLoading.value = true
    try {
      if (queueStore.isConnected) {
        await signalrService.invokeComplete(serving.queueNumber, selectedCounter.value.name)
      } else {
        queueStore.removeFromServing(serving.queueNumber, selectedCounter.value.name)
      }
      log({
        type: 'completed',
        queueNumber: serving.queueNumber,
        counterName: selectedCounter.value.name,
        serviceName: serving.serviceName,
      })
      showSuccess(`Nomor ${serving.queueNumber} selesai dilayani.`)
    } catch {
      showError('Gagal menyelesaikan antrian. Periksa koneksi server.')
    } finally {
      isLoading.value = false
    }
  }

  async function skipQueue(queueNumber: string) {
    isLoading.value = true
    try {
      if (queueStore.isConnected) {
        await signalrService.invokeSkip(queueNumber)
      } else {
        queueStore.removeFromWaiting(queueNumber)
      }
      log({ type: 'skipped', queueNumber })
      showSuccess(`Nomor ${queueNumber} dilewati.`)
    } catch {
      showError('Gagal melewati antrian.')
    } finally {
      isLoading.value = false
    }
  }

  async function addQueue(serviceName: string, customNumber?: string) {
    const queueNumber = customNumber?.trim() || generateQueueNumber(serviceName)
    isLoading.value = true
    try {
      if (queueStore.isConnected) {
        await signalrService.invokeAddQueue(queueNumber, serviceName)
      } else {
        queueStore.addToWaiting(queueNumber, serviceName)
      }
      log({ type: 'added', queueNumber, serviceName })
      showSuccess(`Nomor ${queueNumber} ditambahkan ke antrian ${serviceName}.`)
    } catch {
      showError('Gagal menambahkan antrian.')
    } finally {
      isLoading.value = false
    }
  }

  return {
    counters,
    selectedCounter,
    activityLog,
    isLoading,
    errorMessage,
    successMessage,
    servingAtSelectedCounter,
    waitingForSelectedService,
    nextInLine,
    selectCounter,
    addCounter,
    removeCounter,
    announceQueue,
    announceNextQueue,
    callNext,
    callSpecific,
    completeCurrentQueue,
    skipQueue,
    addQueue,
  }
})

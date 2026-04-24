import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import {
  signalrService,
  type ConnectionState,
  type QueueCalledPayload,
  type QueueServingItem,
  type QueueWaitingItem,
} from '@/services/signalrService'

export interface ServingEntry extends QueueServingItem {
  id: string
  isNew: boolean
}

export interface WaitingEntry extends QueueWaitingItem {
  id: string
}

export const useQueueStore = defineStore('queue', () => {
  const connectionState = ref<ConnectionState>('disconnected')
  const servingList = ref<ServingEntry[]>([])
  const waitingList = ref<WaitingEntry[]>([])
  const lastCalledNumber = ref<string>('')
  const lastCalledCounter = ref<string>('')
  const lastCalledService = ref<string>('')
  const tickerMessages = ref<string[]>([])
  const announcementQueue = ref<QueueCalledPayload[]>([])
  let cleanupFns: Array<() => void> = []

  const totalWaiting = computed(() => waitingList.value.length)
  const totalServing = computed(() => servingList.value.length)
  const isConnected = computed(() => connectionState.value === 'connected')

  function initMockData() {
    servingList.value = [
      {
        id: '1',
        queueNumber: 'A012',
        counterName: 'Teller 1',
        serviceName: 'Teller',
        calledAt: new Date().toISOString(),
        isNew: false,
      },
      {
        id: '2',
        queueNumber: 'C003',
        counterName: 'CS 1',
        serviceName: 'Customer Service',
        calledAt: new Date().toISOString(),
        isNew: false,
      },
    ]
    waitingList.value = [
      {
        id: '3',
        queueNumber: 'A013',
        serviceName: 'Teller',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '4',
        queueNumber: 'A014',
        serviceName: 'Teller',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '5',
        queueNumber: 'C004',
        serviceName: 'Customer Service',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '6',
        queueNumber: 'C005',
        serviceName: 'Customer Service',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '7',
        queueNumber: 'K001',
        serviceName: 'Kredit',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '8',
        queueNumber: 'I001',
        serviceName: 'Investasi',
        registeredAt: new Date().toISOString(),
      },
      {
        id: '9',
        queueNumber: 'P002',
        serviceName: 'Priority Banking',
        registeredAt: new Date().toISOString(),
      },
    ]
  }

  async function connect() {
    cleanupFns.forEach((fn) => fn())
    cleanupFns = []

    cleanupFns.push(
      signalrService.onStateChange((state) => {
        connectionState.value = state
      }),
    )

    cleanupFns.push(
      signalrService.onQueueCalled((payload) => {
        handleQueueCalled(payload)
      }),
    )

    cleanupFns.push(
      signalrService.onQueueUpdate((payload) => {
        servingList.value = payload.servingList.map((item) => ({
          ...item,
          id: `${item.queueNumber}-${item.counterName}`,
          isNew: false,
        }))
        waitingList.value = payload.waitingList.map((item) => ({
          ...item,
          id: `${item.queueNumber}-${item.registeredAt}`,
        }))
      }),
    )

    cleanupFns.push(
      signalrService.onAnnouncement((message) => {
        addTicker(message)
      }),
    )

    await signalrService.start()
  }

  function handleQueueCalled(payload: QueueCalledPayload) {
    lastCalledNumber.value = payload.queueNumber
    lastCalledCounter.value = payload.counterName
    lastCalledService.value = payload.serviceName

    // Add or update in serving list
    const existing = servingList.value.find((s) => s.counterName === payload.counterName)
    const entry: ServingEntry = {
      id: `${payload.queueNumber}-${payload.counterName}`,
      queueNumber: payload.queueNumber,
      counterName: payload.counterName,
      serviceName: payload.serviceName,
      calledAt: new Date().toISOString(),
      isNew: true,
    }

    if (existing) {
      const idx = servingList.value.indexOf(existing)
      servingList.value[idx] = entry
    } else {
      servingList.value.push(entry)
    }

    // Remove from waiting list
    waitingList.value = waitingList.value.filter((w) => w.queueNumber !== payload.queueNumber)

    // Add to ticker
    addTicker(
      `Nomor antrian ${payload.queueNumber} — ${payload.serviceName} — silakan menuju ${payload.counterName}`,
    )

    // Queue announcement for voice
    announcementQueue.value.push(payload)

    // Reset isNew after animation
    setTimeout(() => {
      const item = servingList.value.find((s) => s.id === entry.id)
      if (item) item.isNew = false
    }, 3000)
  }

  function addTicker(message: string) {
    tickerMessages.value.push(message)
    if (tickerMessages.value.length > 10) {
      tickerMessages.value.shift()
    }
  }

  function shiftAnnouncementQueue(): QueueCalledPayload | undefined {
    return announcementQueue.value.shift()
  }

  // ── Admin helper mutations (used when offline / no backend) ──────────────

  function announceOnly(payload: QueueCalledPayload) {
    addTicker(
      `Nomor antrian ${payload.queueNumber} — ${payload.serviceName} — silakan menuju ${payload.counterName}`,
    )
    announcementQueue.value.push(payload)
  }

  function handleQueueCalledAdmin(payload: QueueCalledPayload) {
    handleQueueCalled(payload)
  }

  function removeFromServing(queueNumber: string, counterName: string) {
    servingList.value = servingList.value.filter(
      (s) => !(s.queueNumber === queueNumber && s.counterName === counterName),
    )
  }

  function removeFromWaiting(queueNumber: string) {
    waitingList.value = waitingList.value.filter((w) => w.queueNumber !== queueNumber)
  }

  function addToWaiting(queueNumber: string, serviceName: string) {
    const id = `${queueNumber}-${Date.now()}`
    waitingList.value.push({ id, queueNumber, serviceName, registeredAt: new Date().toISOString() })
  }

  function disconnect() {
    cleanupFns.forEach((fn) => fn())
    cleanupFns = []
    signalrService.stop()
  }

  return {
    connectionState,
    servingList,
    waitingList,
    lastCalledNumber,
    lastCalledCounter,
    lastCalledService,
    tickerMessages,
    announcementQueue,
    totalWaiting,
    totalServing,
    isConnected,
    connect,
    disconnect,
    initMockData,
    shiftAnnouncementQueue,
    announceOnly,
    handleQueueCalledAdmin,
    removeFromServing,
    removeFromWaiting,
    addToWaiting,
  }
})

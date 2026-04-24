import * as signalR from '@microsoft/signalr'

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting'

export interface QueueCalledPayload {
  queueNumber: string
  counterName: string
  serviceName: string
}

export interface QueueServingItem {
  queueNumber: string
  counterName: string
  serviceName: string
  calledAt: string
}

export interface QueueWaitingItem {
  queueNumber: string
  serviceName: string
  registeredAt: string
}

export interface QueueUpdatePayload {
  servingList: QueueServingItem[]
  waitingList: QueueWaitingItem[]
}

type EventCallback<T> = (payload: T) => void

class SignalRService {
  private connection: signalR.HubConnection | null = null
  private readonly hubUrl: string
  private queueCalledHandlers: EventCallback<QueueCalledPayload>[] = []
  private queueUpdateHandlers: EventCallback<QueueUpdatePayload>[] = []
  private announcementHandlers: EventCallback<string>[] = []
  private stateChangeHandlers: EventCallback<ConnectionState>[] = []

  constructor() {
    this.hubUrl = import.meta.env.VITE_SIGNALR_HUB_URL ?? 'http://localhost:5000/queueHub'
  }

  async start(): Promise<void> {
    if (this.connection) return

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(this.hubUrl, {
        skipNegotiation: false,
        transport: signalR.HttpTransportType.WebSockets,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(signalR.LogLevel.Warning)
      .build()

    this.connection.onreconnecting(() => this.emitState('reconnecting'))
    this.connection.onreconnected(() => this.emitState('connected'))
    this.connection.onclose(() => this.emitState('disconnected'))

    // Handle queue called event
    this.connection.on('QueueCalled', (payload: QueueCalledPayload) => {
      this.queueCalledHandlers.forEach((h) => h(payload))
    })

    // Handle full queue update event
    this.connection.on('QueueUpdate', (payload: QueueUpdatePayload) => {
      this.queueUpdateHandlers.forEach((h) => h(payload))
    })

    // Handle announcement text
    this.connection.on('Announcement', (message: string) => {
      this.announcementHandlers.forEach((h) => h(message))
    })

    // Also listen for alternative event names some backends may use
    this.connection.on('ReceiveQueueCalled', (payload: QueueCalledPayload) => {
      this.queueCalledHandlers.forEach((h) => h(payload))
    })
    this.connection.on('ReceiveQueueUpdate', (payload: QueueUpdatePayload) => {
      this.queueUpdateHandlers.forEach((h) => h(payload))
    })

    this.emitState('connecting')
    try {
      await this.connection.start()
      this.emitState('connected')
    } catch {
      this.emitState('disconnected')
    }
  }

  async stop(): Promise<void> {
    await this.connection?.stop()
    this.connection = null
    this.emitState('disconnected')
  }

  get state(): ConnectionState {
    if (!this.connection) return 'disconnected'
    switch (this.connection.state) {
      case signalR.HubConnectionState.Connected:
        return 'connected'
      case signalR.HubConnectionState.Connecting:
        return 'connecting'
      case signalR.HubConnectionState.Reconnecting:
        return 'reconnecting'
      default:
        return 'disconnected'
    }
  }

  onQueueCalled(handler: EventCallback<QueueCalledPayload>): () => void {
    this.queueCalledHandlers.push(handler)
    return () => {
      this.queueCalledHandlers = this.queueCalledHandlers.filter((h) => h !== handler)
    }
  }

  onQueueUpdate(handler: EventCallback<QueueUpdatePayload>): () => void {
    this.queueUpdateHandlers.push(handler)
    return () => {
      this.queueUpdateHandlers = this.queueUpdateHandlers.filter((h) => h !== handler)
    }
  }

  onAnnouncement(handler: EventCallback<string>): () => void {
    this.announcementHandlers.push(handler)
    return () => {
      this.announcementHandlers = this.announcementHandlers.filter((h) => h !== handler)
    }
  }

  onStateChange(handler: EventCallback<ConnectionState>): () => void {
    this.stateChangeHandlers.push(handler)
    return () => {
      this.stateChangeHandlers = this.stateChangeHandlers.filter((h) => h !== handler)
    }
  }

  // ── Admin invoke methods ──────────────────────────────────────────────────

  /** Call the next waiting queue for a given counter */
  async invokeCallNext(counterName: string, serviceName: string): Promise<void> {
    await this.connection?.invoke('CallNext', counterName, serviceName)
  }

  /** Manually call a specific queue number to a counter */
  async invokeCallSpecific(
    queueNumber: string,
    counterName: string,
    serviceName: string,
  ): Promise<void> {
    await this.connection?.invoke('CallSpecific', queueNumber, counterName, serviceName)
  }

  /** Mark a queue as completed / done */
  async invokeComplete(queueNumber: string, counterName: string): Promise<void> {
    await this.connection?.invoke('CompleteQueue', queueNumber, counterName)
  }

  /** Register a new queue number into the waiting list */
  async invokeAddQueue(queueNumber: string, serviceName: string): Promise<void> {
    await this.connection?.invoke('AddQueue', queueNumber, serviceName)
  }

  /** Remove / skip a queue entry from the waiting list */
  async invokeSkip(queueNumber: string): Promise<void> {
    await this.connection?.invoke('SkipQueue', queueNumber)
  }

  private emitState(state: ConnectionState): void {
    this.stateChangeHandlers.forEach((h) => h(state))
  }
}

export const signalrService = new SignalRService()

import { ref } from 'vue'

// Singleton state — shared across all useVoice() calls
const isSupported = ref(typeof window !== 'undefined' && 'speechSynthesis' in window)
const isSpeaking = ref(false)
const voiceQueue: string[] = []
let isBusy = false
let voices: SpeechSynthesisVoice[] = []

// Load voices — async on Chrome, sync on Firefox/Safari
function loadVoices() {
  voices = window.speechSynthesis.getVoices()
}

if (isSupported.value) {
  loadVoices()
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
}

function getPreferredVoice(): SpeechSynthesisVoice | null {
  if (voices.length === 0) loadVoices()
  return (
    voices.find((v) => v.lang === 'id-ID') ??
    voices.find((v) => v.lang.startsWith('id')) ??
    voices.find((v) => v.lang.startsWith('en')) ??
    voices[0] ??
    null
  )
}

function speakNow(text: string): void {
  window.speechSynthesis.cancel()

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'id-ID'
  utterance.rate = 0.85
  utterance.pitch = 1.0
  utterance.volume = 1.0

  const voice = getPreferredVoice()
  if (voice) utterance.voice = voice

  // Chrome bug: TTS silently pauses after ~14s and never fires onend.
  // Fix: call resume() every 10s to keep it alive.
  let resumeTimer: ReturnType<typeof setInterval> | null = null

  const done = () => {
    if (resumeTimer) clearInterval(resumeTimer)
    isSpeaking.value = false
    isBusy = false
    processQueue()
  }

  utterance.onstart = () => {
    isSpeaking.value = true
    resumeTimer = setInterval(() => {
      window.speechSynthesis.pause()
      window.speechSynthesis.resume()
    }, 10000)
  }

  utterance.onend = done
  utterance.onerror = done

  isBusy = true
  window.speechSynthesis.speak(utterance)
}

function processQueue(): void {
  if (isBusy || voiceQueue.length === 0) return
  const next = voiceQueue.shift()
  if (next) speakNow(next)
}

export function useVoice() {
  function announce(queueNumber: string, counterName: string): void {
    if (!isSupported.value) return
    const spokenNumber = queueNumber.split('').join(' ')
    const text = `Nomor antrian ${spokenNumber}, silakan menuju loket ${counterName}. Terima kasih`
    voiceQueue.push(text)
    processQueue()
  }

  function announceText(text: string): void {
    if (!isSupported.value) return
    voiceQueue.push(text)
    processQueue()
  }

  function cancelAll(): void {
    voiceQueue.length = 0
    window.speechSynthesis.cancel()
    isSpeaking.value = false
    isBusy = false
  }

  return {
    isSupported,
    isSpeaking,
    announce,
    announceText,
    cancelAll,
  }
}

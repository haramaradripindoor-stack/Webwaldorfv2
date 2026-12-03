'use client'

/**
 * Síntesis de micro-audio procedural cero-peso (Web Audio API).
 * Emite un armónico cálido y breve (<= 15ms de ataque, decaimiento suave)
 * únicamente tras una interacción explícita del usuario.
 */
let sharedAudioCtx: AudioContext | null = null

export function playWarmChime(frequency = 528) {
  if (typeof window === 'undefined') return
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx()
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume()
    }

    const now = sharedAudioCtx.currentTime
    const osc = sharedAudioCtx.createOscillator()
    const gain = sharedAudioCtx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(frequency, now)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.025, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)

    osc.connect(gain)
    gain.connect(sharedAudioCtx.destination)
    osc.start(now)
    osc.stop(now + 0.17)
  } catch {
    // Silencioso si el navegador bloquea AudioContext
  }
}

// Synthesizes public/sounds/leader-change.wav: a short four-note rising chime.
// Run: node scripts/make-chime.mjs
import { mkdirSync, writeFileSync } from 'node:fs'

const SAMPLE_RATE = 22050
const DURATION = 1.25
const NOTES = [
  { frequency: 523.25, start: 0.0, length: 0.7 }, // C5
  { frequency: 659.25, start: 0.1, length: 0.7 }, // E5
  { frequency: 783.99, start: 0.2, length: 0.75 }, // G5
  { frequency: 1046.5, start: 0.32, length: 0.85 }, // C6
]

const total = Math.round(SAMPLE_RATE * DURATION)
const output = new Float32Array(total)

for (const note of NOTES) {
  for (let i = 0; i < total; i++) {
    const t = i / SAMPLE_RATE
    if (t < note.start || t > note.start + note.length) continue
    const noteT = t - note.start
    const attack = Math.min(1, noteT / 0.008)
    const release = note.length - noteT > 0.08 ? Math.exp(-3.5 * (note.length - noteT) / 0.4) : 0
    const envelope = attack * release
    if (envelope <= 0) continue
    // Two partials give the chime a soft, bright tone.
    const fundamental = envelope * (0.72 * Math.sin(2 * Math.PI * note.frequency * noteT) + 0.26 * Math.sin(2 * Math.PI * note.frequency * 2 * noteT))
    const overtone = envelope * (0.12 * Math.sin(2 * Math.PI * note.frequency * 2 * noteT) + 0.04 * Math.sin(2 * Math.PI * note.frequency * 3 * noteT))
    output[i] += fundamental + overtone
  }
}

let peak = 0
for (const value of output) peak = Math.max(peak, Math.abs(value))
const gain = peak > 0 ? 0.72 / peak : 1

const samples = new Int16Array(total)
for (let i = 0; i < total; i++) {
  const value = Math.max(-1, Math.min(1, output[i] * gain))
  samples[i] = Math.round(value * 32767)
}

function wav(data) {
  const buffer = Buffer.alloc(44 + data.length * 2)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + data.length * 2, 4)
  buffer.write('WAVE', 8)
  buffer.write('fmt ', 12)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20) // PCM
  buffer.writeUInt16LE(1, 22) // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24)
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(data.length * 2, 40)
  for (let i = 0; i < data.length; i++) {
    buffer.writeInt16LE(data[i], 44 + i * 2)
  }
  return buffer
}

mkdirSync(new URL('../public/sounds/', import.meta.url), { recursive: true })
writeFileSync(new URL('../public/sounds/leader-change.wav', import.meta.url), wav(samples))
console.log('wrote public/sounds/leader-change.wav')

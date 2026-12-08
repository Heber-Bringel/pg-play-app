#!/usr/bin/env node
// Gera os efeitos sonoros da Roleta Expressiva da Adedonha (issue #209) por
// síntese procedural (PCM 16-bit mono, 22.050 Hz), no mesmo padrão CC0 dos
// demais sons de assets/sons/ (ver assets/sons/CREDITOS.md).
//
// Uso: node scripts/gerar-sons-roleta.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SAMPLE_RATE = 22050;
const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sons');

// Ruído determinístico (LCG) para o arquivo ser sempre idêntico.
function createNoise(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0xffffffff * 2 - 1;
  };
}

function render(durationSeconds, sampleAt) {
  const length = Math.round(durationSeconds * SAMPLE_RATE);
  const samples = new Float64Array(length);
  for (let i = 0; i < length; i += 1) {
    samples[i] = sampleAt(i / SAMPLE_RATE, i);
  }
  return samples;
}

function normalize(samples, peak) {
  let max = 0;
  for (const value of samples) max = Math.max(max, Math.abs(value));
  const gain = max > 0 ? peak / max : 1;
  // Fade-out final de 5 ms para não estalar.
  const fade = Math.round(0.005 * SAMPLE_RATE);
  return samples.map((value, i) => {
    const tail = samples.length - i;
    const fadeGain = tail < fade ? tail / fade : 1;
    return value * gain * fadeGain;
  });
}

function writeWav(fileName, samples) {
  const dataBytes = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  samples.forEach((value, i) => {
    const clamped = Math.max(-1, Math.min(1, value));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  });
  const path = join(OUT_DIR, fileName);
  writeFileSync(path, buffer);
  return { fileName, seconds: samples.length / SAMPLE_RATE, bytes: buffer.length };
}

const TAU = Math.PI * 2;
const dbfs = (db) => 10 ** (db / 20);

// 1) Tique do rolo: clique mecânico curto de caça-níquel a cada letra que passa.
function rouletteTick() {
  const noise = createNoise(209);
  return normalize(
    render(0.045, (t) => {
      const click = noise() * Math.exp(-t / 0.004) * 0.35;
      const body = Math.sin(TAU * 2400 * t) * Math.exp(-t / 0.008) * 0.4;
      const wood = Math.sin(TAU * 1200 * t) * Math.exp(-t / 0.012) * 0.2;
      return click + body + wood;
    }),
    dbfs(-10)
  );
}

// 2) Trava: "clac" grave + sino curto em A5 quando o rolo para na letra.
function rouletteLock() {
  const noise = createNoise(2091);
  let phase = 0;
  return normalize(
    render(0.45, (t) => {
      // Batida grave com frequência caindo de 160 Hz para 80 Hz.
      const freq = 160 - Math.min(t, 0.08) * 1000;
      phase += (TAU * freq) / SAMPLE_RATE;
      const thump = Math.sin(phase) * Math.exp(-t / 0.03) * 0.8;
      const clack = noise() * Math.exp(-t / 0.006) * 0.3;
      const bellT = Math.max(0, t - 0.01);
      const attack = Math.min(1, bellT / 0.003);
      const bell =
        (Math.sin(TAU * 880 * bellT) +
          0.5 * Math.sin(TAU * 1760 * bellT) +
          0.25 * Math.sin(TAU * 2640 * bellT)) *
        Math.exp(-bellT / 0.12) *
        attack *
        0.45;
      return thump + clack + (t >= 0.01 ? bell : 0);
    }),
    dbfs(-6)
  );
}

// 3) Letra revelada: "pop" + arpejo brilhante C6–E6–G6–C7 + cintilância.
function letterReveal() {
  const noise = createNoise(20926);
  const notes = [1046.5, 1318.5, 1568.0, 2093.0];
  let popPhase = 0;
  let smooth = 0;
  return normalize(
    render(0.8, (t) => {
      // Pop: ruído suavizado + varredura grave 600 → 120 Hz.
      smooth = smooth * 0.7 + noise() * 0.3;
      const pop = smooth * Math.exp(-t / 0.02) * 1.2;
      const sweepFreq = 120 + 480 * Math.exp(-t / 0.04);
      popPhase += (TAU * sweepFreq) / SAMPLE_RATE;
      const sweep = Math.sin(popPhase) * Math.exp(-t / 0.06) * 0.6;
      // Arpejo: uma nota a cada 70 ms, com harmônico e decaimento.
      let arp = 0;
      notes.forEach((frequency, index) => {
        const start = 0.05 + index * 0.07;
        const nt = t - start;
        if (nt >= 0) {
          const attack = Math.min(1, nt / 0.004);
          arp +=
            (Math.sin(TAU * frequency * nt) + 0.3 * Math.sin(TAU * frequency * 2 * nt)) *
            Math.exp(-nt / 0.18) *
            attack *
            0.32;
        }
      });
      // Cintilância: ruído agudo modulado a 22 Hz no final.
      const shimmerT = t - 0.25;
      const shimmer =
        shimmerT >= 0
          ? noise() * (0.5 + 0.5 * Math.sin(TAU * 22 * shimmerT)) * Math.exp(-shimmerT / 0.2) * 0.12
          : 0;
      return pop + sweep + arp + shimmer;
    }),
    dbfs(-4)
  );
}

const results = [
  writeWav('roleta-tique.wav', rouletteTick()),
  writeWav('roleta-trava.wav', rouletteLock()),
  writeWav('letra-revelada.wav', letterReveal()),
];
for (const { fileName, seconds, bytes } of results) {
  console.log(`${fileName}: ${seconds.toFixed(3)} s, ${(bytes / 1024).toFixed(1)} KB`);
}

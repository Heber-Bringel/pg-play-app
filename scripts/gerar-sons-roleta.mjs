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

// 1) Clique do rolo: base de cada "tique" de caça-níquel do som de giro.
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

// 1b) Giro: um único som tocado quando o rolo arranca, com os cliques no
// ritmo da curva de desaceleração do rolo (emphasized decelerate, 2,4 s).
function cubicBezier(x1, y1, x2, y2) {
  const coord = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (x) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i += 1) {
      const mid = (lo + hi) / 2;
      if (coord(mid, x1, x2) < x) lo = mid;
      else hi = mid;
    }
    return coord((lo + hi) / 2, y1, y2);
  };
}

function rouletteSpin() {
  const RUN_SECONDS = 2.4; // 4 × motion.duration.long
  const TILES = 51; // 2 voltas pelas ~21 letras da rodada até a sorteada
  const MIN_GAP = 0.05; // motion.duration.short / 3
  const ease = cubicBezier(0.05, 0.7, 0.1, 1);
  const tick = rouletteTick();
  const tickTimes = [];
  let lastTile = 0;
  let lastTime = -1;
  for (let i = 0; i <= RUN_SECONDS * 1000; i += 1) {
    const t = i / 1000;
    const tile = Math.floor(ease(t / RUN_SECONDS) * TILES);
    if (tile > lastTile) {
      lastTile = tile;
      if (t - lastTime >= MIN_GAP) {
        tickTimes.push(t);
        lastTime = t;
      }
    }
  }
  const total = new Float64Array(Math.round((RUN_SECONDS + 0.1) * SAMPLE_RATE));
  for (const t of tickTimes) {
    const offset = Math.round(t * SAMPLE_RATE);
    // Cliques do fim (rolo lento) um pouco mais fortes, como numa catraca parando.
    const gain = 0.75 + 0.25 * (t / RUN_SECONDS);
    for (let i = 0; i < tick.length && offset + i < total.length; i += 1) {
      total[offset + i] += tick[i] * gain;
    }
  }
  return { samples: normalize(total, dbfs(-8)), ticks: tickTimes.length };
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

const spin = rouletteSpin();
const results = [
  writeWav('roleta-giro.wav', spin.samples),
  writeWav('roleta-trava.wav', rouletteLock()),
  writeWav('letra-revelada.wav', letterReveal()),
];
for (const { fileName, seconds, bytes } of results) {
  console.log(`${fileName}: ${seconds.toFixed(3)} s, ${(bytes / 1024).toFixed(1)} KB`);
}
console.log(`roleta-giro.wav: ${spin.ticks} cliques`);

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { parseBlob, selectCover } from "music-metadata";
import "./styles.css";

import song_hindi_1 from "./assets/songs/Hindi/Zara Zara Bahekta Hai - JalRaj - RHTDM - Male Version - Latest Hindi Cover 2020.mp3?url";
import song_janapada_1 from "./assets/songs/janapada/Kempana Gallada Pori Kannada Janapada Dj songs - Circuit Mix - Dj Sagar Bijapur.mp3?url";
import song_janapada_2 from "./assets/songs/janapada/chendull chelavii 🔥 Kannada jenapad song New ✨.mp3?url";
import song_janapada_3 from "./assets/songs/janapada/ಗಿಡ್ಡಿ ಬರ್ತಾಳ ನೋಡ ಹೈಸ್ಕೂಲ !! Giddi bartal noda highschool betta kannada janapada !!Baalu belagundi.mp4?url";
import song_janapada_4 from "./assets/songs/janapada/ಪ್ರೀತಿಯ ಪಾರಿವಾಳ - Preethiya Parivala - Ramesh Kurubagatti - Folk Song -- Ashwini Recording Company.mp3?url";
import song_kannada_1 from "./assets/songs/kannada/Gaalipata -- Minchagi Neenu -- Kannada HD Video Song -- Sonu Nigam -- Ganesh -- Yogaraj Bhat.mp3?url";
import song_kannada_2 from "./assets/songs/kannada/Kantara - Singara Siriye 8K Video Song - Rishab Shetty - Ajaneesh Loknath - Hombale Films.mp3?url";
import song_kannada_3 from "./assets/songs/kannada/Melkote Hudugi Lyrical Video - Prem-Dir - Scarlett Mellish Wilson - V.Harikrishna - Prem Adda.mp3?url";
import song_kannada_4 from "./assets/songs/kannada/Neenire Saniha - Video Song  Kirik Party  Rakshit Shetty, Samyuktha Hegde  Rishab Shetty - Paramvah Music.mp3?url";
import song_kannada_5 from "./assets/songs/kannada/Ninna Gungalli (8D Audio) - Adhvik.mp3?url";

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|flac|ogg|oga|opus|wav|webm|weba|wma)$/i;

const isMobileDevice = () => {
  if (typeof navigator === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

const DEFAULT_SETTINGS = {
  visualizer: "bars",
  sensitivity: 1.15,
  smoothing: 0.72,
  mirror: true,
  glow: 0.75,
  particleMode: true,
  accent: "violet",
  bassBoost: false,
  eqBass: 0,
  eqMid: 0,
  eqTreble: 0,
  colorMode: "solid",
  retroFx: false,
  backgroundPlay: isMobileDevice(),
};

const ACCENTS = {
  violet: "#b56cff",
  cyan: "#35e6ff",
  green: "#5cff9d",
  amber: "#ffc85a",
  pink: "#ff5ccf",
};

function formatTime(value = 0) {
  if (!Number.isFinite(value)) return "0:00";
  const seconds = Math.max(0, Math.floor(value));
  const mins = Math.floor(seconds / 60);
  const secs = String(seconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function formatBytes(bytes = 0) {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit++;
  }
  return `${size.toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

function titleFromFilename(name) {
  return name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim() || "Unknown title";
}

function languageLabel(path = "") {
  const parts = path.split("/").filter(Boolean);
  if (parts.length > 1) return parts[1] || parts[0];
  return "Library";
}

const DB_NAME = "NoirwaveDB";
const STORE_NAME = "FolderStore";
const KEY_NAME = "directoryHandle";

function getStoredHandle() {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => {
      const db = e.target.result;
      try {
        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const getReq = store.get(KEY_NAME);
        getReq.onsuccess = () => resolve(getReq.result || null);
        getReq.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    };
    request.onerror = () => resolve(null);
  });
}

function storeHandle(handle) {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(false);
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = (e) => {
      const db = e.target.result;
      try {
        const transaction = db.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        store.put(handle, KEY_NAME);
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    };
    request.onerror = () => resolve(false);
  });
}

async function fileFromHandle(handle) {
  return handle.getFile();
}

async function readDirectoryHandle(handle, prefix = "") {
  const files = [];
  for await (const [name, entry] of handle.entries()) {
    const nextPath = prefix ? `${prefix}/${name}` : name;
    if (entry.kind === "file") {
      const file = await fileFromHandle(entry);
      if (AUDIO_EXTENSIONS.test(file.name)) {
        Object.defineProperty(file, "libraryPath", { value: nextPath, configurable: true });
        files.push(file);
      }
    } else if (entry.kind === "directory") {
      files.push(...await readDirectoryHandle(entry, nextPath));
    }
  }
  return files;
}

async function enrichFile(file, index) {
  let metadata = null;
  try {
    metadata = await parseBlob(file, { duration: true });
  } catch {
    metadata = null;
  }

  const common = metadata?.common || {};
  const format = metadata?.format || {};
  const cover = selectCover(common.picture);
  let artwork = null;

  if (cover?.data) {
    const blob = new Blob([cover.data], { type: cover.format || "image/jpeg" });
    artwork = URL.createObjectURL(blob);
  }

  const path = file.libraryPath || file.webkitRelativePath || file.name;

  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${index}`,
    file,
    name: common.title || titleFromFilename(file.name),
    artist: common.artist || common.artists?.join(", ") || "Unknown artist",
    album: common.album || "Unknown album",
    albumArtist: common.albumartist || common.albumArtist || "—",
    year: common.year || "—",
    genre: common.genre?.join(", ") || "—",
    track: common.track?.no ?? "—",
    disc: common.disk?.no ?? "—",
    language: common.language || languageLabel(path),
    duration: format.duration || 0,
    bitrate: format.bitrate ? `${Math.round(format.bitrate / 1000)} kbps` : "—",
    sampleRate: format.sampleRate ? `${Math.round(format.sampleRate / 1000)} kHz` : "—",
    codec: format.codec || format.container || file.type || "Audio",
    channels: format.numberOfChannels ? `${format.numberOfChannels} ch` : "—",
    lossless: format.lossless === true,
    size: file.size,
    path,
    artwork,
  };
}

function Visualizer({ analyser, type, sensitivity, smoothing, mirror, glow, particleMode, accent, colorMode, isPlaying }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const particlesRef = useRef([]);
  const burstParticlesRef = useRef([]);
  const peaksRef = useRef([]);
  const gridOffsetRef = useRef(0);
  const rotationRef = useRef(0);
  const dnaPhaseRef = useRef(0);
  const flowerRotationRef = useRef(0);
  const ekgOffsetRef = useRef(0);
  const tunnelOffsetRef = useRef(0);
  const ekgHistoryRef = useRef(new Array(160).fill(0));
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });

  const handlePointerDown = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerRef.current = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true,
    };
  };

  const handlePointerMove = (e) => {
    if (!pointerRef.current.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    pointerRef.current.x = (e.clientX - rect.left) / rect.width;
    pointerRef.current.y = (e.clientY - rect.top) / rect.height;
  };

  const handlePointerUp = () => {
    pointerRef.current.active = false;
  };

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / rect.width;
    const clickY = (e.clientY - rect.top) / rect.height;

    // Spawn 18 particles with outward velocities
    const count = 18;
    const newParticles = [];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 0.0035 + 0.001;
      newParticles.push({
        x: clickX,
        y: clickY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 4.5 + 1.5,
        life: 1.0,
        decay: Math.random() * 0.018 + 0.012,
      });
    }
    burstParticlesRef.current.push(...newParticles);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let disposed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const staticColor = ACCENTS[accent] || ACCENTS.violet;

    const hexToRgb = (hex) => {
      const raw = hex.replace("#", "");
      const n = parseInt(raw, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };

    const staticRgb = hexToRgb(staticColor);

    const hslToRgb = (h, s, l) => {
      s /= 100;
      l /= 100;
      const k = (n) => (n + h / 30) % 12;
      const a = s * Math.min(l, 1 - l);
      const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
      return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
    };

    if (particlesRef.current.length === 0) {
      particlesRef.current = Array.from({ length: 75 }, () => ({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 2.5 + 0.5,
        speed: Math.random() * 0.0008 + 0.0002,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    const draw = () => {
      if (disposed) return;
      if (document.hidden) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);

      let data;
      if (analyser) {
        data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
      } else {
        const dataSize = 128;
        data = new Uint8Array(dataSize);
        if (isPlaying) {
          const time = performance.now() * 0.0035;
          for (let i = 0; i < dataSize; i++) {
            const freqRatio = i / dataSize;
            let val = 0;
            const beat = Math.pow(Math.sin(time * 2.5), 4) * 0.6 + 0.4;
            if (freqRatio < 0.15) {
              val = (Math.sin(time * 6 + i * 0.4) * 0.35 + 0.65) * beat * 210;
            } else if (freqRatio < 0.6) {
              val = (Math.cos(time * 4.5 + i * 0.25) * 0.4 + 0.6) * (1.1 - freqRatio) * 150 * (0.85 + beat * 0.15);
            } else {
              val = (Math.sin(time * 9 + i * 0.7) * 0.3 + 0.4 + Math.random() * 0.3) * (1.0 - freqRatio) * 90;
            }
            data[i] = Math.max(0, Math.min(255, val));
          }
        }
      }

      const average = data.length
        ? data.reduce((a, v) => a + v, 0) / data.length / 255
        : 0;

      let r, g, b, color;
      if (colorMode === "reactive") {
        const hue = (220 + average * 150 + ((data[0] || 0) / 255) * 80) % 360;
        [r, g, b] = hslToRgb(hue, 100, 68);
        color = `rgb(${r},${g},${b})`;
      } else if (colorMode === "rainbow") {
        const hue = (performance.now() * 0.015) % 360;
        [r, g, b] = hslToRgb(hue, 100, 68);
        color = `rgb(${r},${g},${b})`;
      } else {
        [r, g, b] = staticRgb;
        color = staticColor;
      }

      const baseline = height * 0.52;
      const intensity = Math.min(1.5, average * sensitivity + 0.15);

      if (average > 0.001) {
        const musicMotion = average * sensitivity;
        gridOffsetRef.current += 0.003 + musicMotion * 0.035;
        rotationRef.current += 0.0006 + musicMotion * 0.008;
        dnaPhaseRef.current += 0.008 + musicMotion * 0.075;
        flowerRotationRef.current += 0.002 + musicMotion * 0.022;
        ekgOffsetRef.current += 0.0015 + musicMotion * 0.02;
        tunnelOffsetRef.current += 0.0004 + musicMotion * 0.0075;
      }

      // Update EKG history buffer
      const ekgHistory = ekgHistoryRef.current;
      ekgHistory.shift();
      if (average > 0.001) {
        const bassVal = Math.max(
          (data[0] || 0) / 255,
          (data[1] || 0) / 255,
          (data[2] || 0) / 255
        );
        let pulse = bassVal;
        if (pulse > 0.58) {
          pulse = Math.pow(pulse, 2.5) * 1.5;
        } else {
          pulse = pulse * 0.14 + (Math.random() - 0.5) * 0.02;
        }
        ekgHistory.push(pulse);
      } else {
        ekgHistory.push(0);
      }

      if (particleMode) {
        for (const p of particlesRef.current) {
          const pointer = pointerRef.current;
          if (pointer.active) {
            const pdx = pointer.x - p.x;
            const pdy = pointer.y - p.y;
            const pdist = Math.sqrt(pdx * pdx + pdy * pdy) || 0.001;
            p.x += (pdx / pdist) * 0.0016;
            p.y += (pdy / pdist) * 0.0016;
          }
          p.y -= p.speed * (1 + intensity * 3);
          if (p.y < -0.02) {
            p.y = 1.02;
            p.x = Math.random();
          }
          const alpha = 0.06 + intensity * 0.18;
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x * width, p.y * height, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw and animate interactive burst particles
      const burstParticles = burstParticlesRef.current;
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        const pointer = pointerRef.current;
        if (pointer.active) {
          const pdx = pointer.x - p.x;
          const pdy = pointer.y - p.y;
          const pdist = Math.sqrt(pdx * pdx + pdy * pdy) || 0.001;
          const pullForce = 0.0004 / (pdist + 0.02);
          p.vx += (pdx / pdist) * pullForce;
          p.vy += (pdy / pdist) * pullForce;
        } else {
          p.vy += 0.00035;
        }
        p.x += p.vx * (1 + intensity * 1.5);
        p.y += p.vy * (1 + intensity * 1.5);
        p.life -= p.decay;

        const cx = 0.5;
        const cy = 0.52;
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 0.001;

        if (type === "circle" || type === "double-ring" || type === "flower") {
          const radialVal = (data[Math.floor(dist * data.length * 0.4)] || 0) / 255;
          const radiusRatio = 0.16 + radialVal * 0.18 * sensitivity;
          if (dist < radiusRatio) {
            const push = 0.015 * (1.0 + radialVal * sensitivity);
            p.vx = (dx / dist) * push;
            p.vy = (dy / dist) * push;
            p.life -= 0.04;
          }
        } else {
          const sourceIdx = Math.floor(Math.max(0, Math.min(0.99, p.x)) * data.length * 0.8);
          const freqVal = (data[sourceIdx] || 0) / 255;
          const visYRatio = (baseline - freqVal * height * 0.46 * sensitivity) / height;
          if (p.y >= visYRatio) {
            p.y = visYRatio - 0.002;
            p.vy = -Math.abs(p.vy) * 0.62 - (freqVal * 0.008 * sensitivity);
            p.vx += (Math.random() - 0.5) * 0.003;
          }
        }

        if (p.life <= 0 || p.x < -0.05 || p.x > 1.05 || p.y < -0.05 || p.y > 1.05) {
          burstParticles.splice(i, 1);
          continue;
        }

        const alpha = p.life * (0.25 + intensity * 0.45);
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.beginPath();
        const size = p.size * (0.45 + p.life * 0.55);
        ctx.arc(p.x * width, p.y * height, size, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha * 0.32;
        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, size * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, `rgba(${r},${g},${b},0)`);
      gradient.addColorStop(0.5, `rgba(${r},${g},${b},${0.9 + intensity * 0.1})`);
      gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);

      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18 * glow;

      if (type === "wave") {
        ctx.beginPath();
        const points = Math.min(160, data.length);
        for (let i = 0; i <= points; i++) {
          const x = (i / points) * width;
          const index = Math.floor((i / points) * (data.length - 1));
          const amp = (data[index] / 255) * 105 * sensitivity;
          const y = baseline + Math.sin(i * 0.12 + performance.now() * 0.002) * amp;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (type === "circle") {
        const radius = Math.min(width, height) * (0.17 + average * 0.16);
        ctx.beginPath();
        ctx.arc(width / 2, height * 0.5, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.lineWidth = 1;
        for (let ring = 1; ring <= 3; ring++) {
          ctx.globalAlpha = 0.16 / ring;
          ctx.beginPath();
          ctx.arc(width / 2, height * 0.5, radius + ring * 22 * intensity, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } else if (type === "retro-grid") {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(${r},${g},${b},0.32)`;
        ctx.lineWidth = 1;
        const horizon = height * 0.45;
        const lines = 16;
        for (let i = 0; i <= lines; i++) {
          const ratio = i / lines;
          ctx.beginPath();
          ctx.moveTo(width * 0.5, horizon);
          ctx.lineTo((ratio - 0.5) * width * 3 + width * 0.5, height);
          ctx.stroke();
        }
        const hzLines = 10;
        const speed = gridOffsetRef.current % 1;
        for (let i = 0; i < hzLines; i++) {
          const ratio = (i + speed) / hzLines;
          const posRatio = Math.pow(ratio, 2.5);
          const y = horizon + (height - horizon) * posRatio;
          
          ctx.beginPath();
          const segments = 60;
          for (let j = 0; j <= segments; j++) {
            const segRatio = j / segments;
            const x = segRatio * width;
            const sourceIndex = Math.floor(Math.abs(segRatio - 0.5) * 2 * data.length * 0.6);
            const freqVal = (data[sourceIndex] || 0) / 255;
            const displacement = freqVal * 32 * sensitivity * posRatio;
            
            if (j === 0) ctx.moveTo(x, y - displacement);
            else ctx.lineTo(x, y - displacement);
          }
          ctx.strokeStyle = `rgba(${r},${g},${b},${posRatio * 0.7})`;
          ctx.stroke();
        }
      } else if (type === "double-ring") {
        const radiusInner = Math.min(width, height) * (0.12 + average * 0.12);
        const radiusOuter = Math.min(width, height) * (0.24 + ((data[8] || 0) / 255) * 0.12 * sensitivity);
        const cx = width / 2;
        const cy = height * 0.5;

        ctx.beginPath();
        ctx.arc(cx, cy, radiusInner, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${r},${g},${b},0.45)`;
        ctx.beginPath();
        ctx.arc(cx, cy, radiusOuter, 0, Math.PI * 2);
        ctx.stroke();

        const count = 72;
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2 + rotationRef.current;
          const sourceIdx = Math.floor((i / count) * data.length * 0.7);
          const val = (data[sourceIdx] || 0) / 255;
          
          const startX = cx + Math.cos(angle) * radiusInner;
          const startY = cy + Math.sin(angle) * radiusInner;
          const endX = cx + Math.cos(angle) * (radiusInner + (radiusOuter - radiusInner) * val * sensitivity);
          const endY = cy + Math.sin(angle) * (radiusInner + (radiusOuter - radiusInner) * val * sensitivity);

          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
        }
      } else if (type === "blocks") {
        const bars = Math.min(64, Math.max(24, Math.floor(width / 18)));
        const gap = 4;
        const barWidth = Math.max(3, (width - gap * bars) / bars);
        const blockHeight = 5;
        const blockGap = 2;
        
        if (peaksRef.current.length !== bars) {
          peaksRef.current = Array(bars).fill(0);
        }
        
        for (let i = 0; i < bars; i++) {
          const source = Math.floor((i / bars) * data.length * 0.8);
          const value = (data[source] || 0) / 255;
          const totalH = value * height * 0.44 * sensitivity;
          const blocks = Math.floor(totalH / (blockHeight + blockGap));
          const x = i * (barWidth + gap);
          
          for (let j = 0; j <= blocks; j++) {
            const opacity = 0.28 + (j / Math.max(1, blocks)) * 0.65;
            ctx.fillStyle = `rgba(${r},${g},${b},${opacity})`;
            ctx.fillRect(x, baseline - j * (blockHeight + blockGap), barWidth, blockHeight);
            
            if (mirror) {
              ctx.globalAlpha = 0.16;
              ctx.fillRect(x, baseline + 2 + j * (blockHeight + blockGap) * 0.48, barWidth, blockHeight * 0.48);
              ctx.globalAlpha = 1;
            }
          }
          
          const peakY = blocks * (blockHeight + blockGap);
          if (peakY > peaksRef.current[i]) {
            peaksRef.current[i] = peakY;
          } else {
            peaksRef.current[i] = Math.max(0, peaksRef.current[i] - 0.4);
          }
          
          ctx.fillStyle = color;
          ctx.fillRect(x, baseline - peaksRef.current[i] - blockGap - 1, barWidth, 2);
          
          if (mirror) {
            ctx.globalAlpha = 0.16;
            ctx.fillRect(x, baseline + 3 + peaksRef.current[i] * 0.48, barWidth, 1);
            ctx.globalAlpha = 1;
          }
        }
      } else if (type === "tunnel") {
        const cx = width / 2;
        const cy = height * 0.5;
        const rings = 6;
        ctx.shadowBlur = 12 * glow;
        
        for (let i = 0; i < rings; i++) {
          const phase = (i / rings + tunnelOffsetRef.current) % 1;
          const size = phase * Math.min(width, height) * 0.72;
          const opacity = (1.0 - phase) * (0.05 + intensity * 0.85);
          
          ctx.strokeStyle = `rgba(${r},${g},${b},${opacity})`;
          ctx.lineWidth = 1 + phase * 3;
          
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(phase * Math.PI * 0.32 + rotationRef.current);
          
          ctx.beginPath();
          const sides = 6;
          for (let s = 0; s <= sides; s++) {
            const angle = (s / sides) * Math.PI * 2;
            const x = Math.cos(angle) * size;
            const y = Math.sin(angle) * size;
            
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
      } else if (type === "flower") {
        const cx = width / 2;
        const cy = height * 0.5;
        const baseRadius = Math.min(width, height) * 0.12;
        const amplitude = Math.min(width, height) * (0.05 + average * 0.18 * sensitivity);
        const petalCount = 8;
        
        ctx.beginPath();
        const steps = 180;
        for (let i = 0; i <= steps; i++) {
          const theta = (i / steps) * Math.PI * 2;
          const freqIndex = Math.floor((i / steps) * data.length * 0.4);
          const freqVal = (data[freqIndex] || 0) / 255;
          
          const rPolar = baseRadius + Math.sin(petalCount * theta + flowerRotationRef.current) * amplitude * (0.6 + freqVal * 0.4);
          const x = cx + Math.cos(theta) * rPolar;
          const y = cy + Math.sin(theta) * rPolar;
          
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
        
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(${r},${g},${b},0.35)`;
        ctx.beginPath();
        ctx.arc(cx, cy, baseRadius * 0.6, 0, Math.PI * 2);
        ctx.stroke();
      } else if (type === "heartbeat") {
        ctx.beginPath();
        const history = ekgHistoryRef.current;
        const points = history.length;
        
        for (let i = 0; i < points; i++) {
          const x = (i / (points - 1)) * width;
          const amp = history[i] * 90 * sensitivity;
          
          const jitter = (i === points - 1) ? 0 : (data[i % 16] / 255) * 2.5 * sensitivity;
          const y = baseline - amp + (i % 2 === 0 ? jitter : -jitter);
          
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (type === "dna") {
        ctx.shadowBlur = 0;
        const steps = 32;
        ctx.lineWidth = 2;
        
        for (let i = 0; i <= steps; i++) {
          const ratio = i / steps;
          const x = ratio * width;
          const angle = ratio * Math.PI * 6 + dnaPhaseRef.current;
          
          const sourceIdx = Math.floor(ratio * data.length * 0.6);
          const val = (data[sourceIdx] || 0) / 255;
          const maxAmp = 60 + val * 65 * sensitivity;
          
          const y1 = baseline + Math.sin(angle) * maxAmp;
          const y2 = baseline - Math.sin(angle) * maxAmp;
          
          ctx.strokeStyle = `rgba(${r},${g},${b},${0.25 + Math.abs(Math.sin(angle)) * 0.55})`;
          ctx.beginPath();
          ctx.moveTo(x, y1);
          ctx.lineTo(x, y2);
          ctx.stroke();
          
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y1, 3.5, 0, Math.PI * 2);
          ctx.fill();
          
          ctx.fillStyle = `rgba(${r},${g},${b},0.85)`;
          ctx.beginPath();
          ctx.arc(x, y2, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const bars = Math.min(96, Math.max(32, Math.floor(width / 12)));
        const gap = 3;
        const barWidth = Math.max(2, (width - gap * bars) / bars);

        for (let i = 0; i < bars; i++) {
          const source = Math.floor((i / bars) * data.length * 0.82);
          const value = (data[source] || 0) / 255;
          const h = Math.max(2, value * height * 0.46 * sensitivity + 3);
          const x = i * (barWidth + gap);
          const y = baseline - h;

          ctx.fillStyle = `rgba(${r},${g},${b},${0.32 + value * 0.65})`;
          ctx.fillRect(x, y, barWidth, h);

          if (mirror) {
            ctx.globalAlpha = 0.18;
            ctx.fillRect(x, baseline + 2, barWidth, h * 0.48);
            ctx.globalAlpha = 1;
          }
        }
      }

      ctx.shadowBlur = 0;
      rafRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [analyser, type, sensitivity, smoothing, mirror, glow, particleMode, accent, colorMode, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      className="visualizer-canvas"
      onMouseDown={(e) => {
        handlePointerDown(e);
        handleCanvasClick(e);
      }}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={handlePointerUp}
      aria-hidden="true"
    />
  );
}

function GlassButton({ children, onClick, active, title, className = "", ...props }) {
  return (
    <button
      className={`glass-button ${active ? "is-active" : ""} ${className}`}
      onClick={onClick}
      title={title}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

const DEFAULT_SONGS = [
  {
    id: "default-1",
    name: "Minchagi Neenu",
    artist: "Sonu Nigam",
    album: "Gaalipata",
    albumArtist: "Sonu Nigam",
    year: "2008",
    genre: "Romantic",
    track: "1",
    disc: "1",
    language: "kannada",
    duration: 280,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 11216685,
    path: "kannada/Gaalipata -- Minchagi Neenu -- Kannada HD Video Song -- Sonu Nigam -- Ganesh -- Yogaraj Bhat.mp3",
    isDefault: true,
    url: song_kannada_1,
  },
  {
    id: "default-2",
    name: "Singara Siriye",
    artist: "Vijay Prakash, Ananya Bhat",
    album: "Kantara",
    albumArtist: "Ajaneesh Loknath",
    year: "2022",
    genre: "Folk-Fusion",
    track: "2",
    disc: "1",
    language: "kannada",
    duration: 282,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 12524205,
    path: "kannada/Kantara - Singara Siriye 8K Video Song - Rishab Shetty - Ajaneesh Loknath - Hombale Films.mp3",
    isDefault: true,
    url: song_kannada_2,
  },
  {
    id: "default-3",
    name: "Melkote Hudugi",
    artist: "V. Harikrishna",
    album: "Prem Adda",
    albumArtist: "V. Harikrishna",
    year: "2012",
    genre: "Dance",
    track: "3",
    disc: "1",
    language: "kannada",
    duration: 285,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 11829165,
    path: "kannada/Melkote Hudugi Lyrical Video - Prem-Dir - Scarlett Mellish Wilson - V.Harikrishna - Prem Adda.mp3",
    isDefault: true,
    url: song_kannada_3,
  },
  {
    id: "default-4",
    name: "Neenire Saniha",
    artist: "Shreya Ghoshal",
    album: "Kirik Party",
    albumArtist: "Ajaneesh Loknath",
    year: "2016",
    genre: "Romantic",
    track: "4",
    disc: "1",
    language: "kannada",
    duration: 227,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 8803373,
    path: "kannada/Neenire Saniha - Video Song  Kirik Party  Rakshit Shetty, Samyuktha Hegde  Rishab Shetty - Paramvah Music.mp3",
    isDefault: true,
    url: song_kannada_4,
  },
  {
    id: "default-5",
    name: "Ninna Gungalli (8D)",
    artist: "Adhvik",
    album: "Single",
    albumArtist: "Adhvik",
    year: "2020",
    genre: "Pop",
    track: "5",
    disc: "1",
    language: "kannada",
    duration: 195,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 7632045,
    path: "kannada/Ninna Gungalli (8D Audio) - Adhvik.mp3",
    isDefault: true,
    url: song_kannada_5,
  },
  {
    id: "default-6",
    name: "Zara Zara Bahekta Hai",
    artist: "JalRaj",
    album: "Cover",
    albumArtist: "JalRaj",
    year: "2020",
    genre: "Acoustic",
    track: "1",
    disc: "1",
    language: "Hindi",
    duration: 210,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 8261805,
    path: "Hindi/Zara Zara Bahekta Hai - JalRaj - RHTDM - Male Version - Latest Hindi Cover 2020.mp3",
    isDefault: true,
    url: song_hindi_1,
  },
  {
    id: "default-7",
    name: "Kempana Gallada Pori",
    artist: "Dj Sagar Bijapur",
    album: "Janapada DJ",
    albumArtist: "Dj Sagar Bijapur",
    year: "2021",
    genre: "Janapada",
    track: "1",
    disc: "1",
    language: "janapada",
    duration: 292,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 11715885,
    path: "janapada/Kempana Gallada Pori Kannada Janapada Dj songs - Circuit Mix - Dj Sagar Bijapur.mp3",
    isDefault: true,
    url: song_janapada_1,
  },
  {
    id: "default-8",
    name: "Chendulla Cheluve",
    artist: "Unknown",
    album: "Janapada Song New",
    albumArtist: "Unknown",
    year: "2022",
    genre: "Janapada",
    track: "2",
    disc: "1",
    language: "janapada",
    duration: 432,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 17283885,
    path: "janapada/chendull chelavii 🔥 Kannada jenapad song New ✨.mp3",
    isDefault: true,
    url: song_janapada_2,
  },
  {
    id: "default-9",
    name: "Giddi Bartal Noda Highschool",
    artist: "Baalu Belagundi",
    album: "Janapada Folk",
    albumArtist: "Baalu Belagundi",
    year: "2020",
    genre: "Janapada",
    track: "3",
    disc: "1",
    language: "janapada",
    duration: 390,
    bitrate: "—",
    sampleRate: "—",
    codec: "mp4",
    channels: "2 ch",
    lossless: false,
    size: 37658606,
    path: "janapada/ಗಿಡ್ಡಿ ಬರ್ತಾಳ ನೋಡ ಹೈಸ್ಕೂಲ !! Giddi bartal noda highschool betta kannada janapada !!Baalu belagundi.mp4",
    isDefault: true,
    url: song_janapada_3,
  },
  {
    id: "default-10",
    name: "Preethiya Parivala",
    artist: "Ramesh Kurubagatti",
    album: "Folk Song",
    albumArtist: "Ramesh Kurubagatti",
    year: "2019",
    genre: "Janapada",
    track: "4",
    disc: "1",
    language: "janapada",
    duration: 268,
    bitrate: "320 kbps",
    sampleRate: "44.1 kHz",
    codec: "mp3",
    channels: "2 ch",
    lossless: false,
    size: 10754925,
    path: "janapada/ಪ್ರೀತಿಯ ಪಾರಿವಾಳ - Preethiya Parivala - Ramesh Kurubagatti - Folk Song -- Ashwini Recording Company.mp3",
    isDefault: true,
    url: song_janapada_4,
  },
];

function App() {
  const audioRef = useRef(null);
  const analyserRef = useRef(null);
  const audioContextRef = useRef(null);
  const sourceRef = useRef(null);
  const gainNodeRef = useRef(null);
  const filterNodeRef = useRef(null);
  const eqBassNodeRef = useRef(null);
  const eqMidNodeRef = useRef(null);
  const eqTrebleNodeRef = useRef(null);
  const objectUrlRef = useRef(null);
  const coverUrlsRef = useRef([]);

  const [songs, setSongs] = useState(DEFAULT_SONGS);
  const [currentId, setCurrentId] = useState(DEFAULT_SONGS[0]?.id || null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(DEFAULT_SONGS[0]?.duration || 0);
  const [volume, setVolume] = useState(0.9);
  const [search, setSearch] = useState("");
  const [activeGroup, setActiveGroup] = useState("All songs");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [folderName, setFolderName] = useState("Demo Playlist");
  const [error, setError] = useState("");
  const [userActive, setUserActive] = useState(true);
  const [savedHandle, setSavedHandle] = useState(null);
  const [liveUsers, setLiveUsers] = useState(1);
  const sessionId = useMemo(() => Math.random().toString(36).substring(2, 9), []);

  const currentSong = useMemo(
    () => songs.find((song) => song.id === currentId) || null,
    [songs, currentId]
  );

  const groups = useMemo(() => {
    const map = new Map();
    for (const song of songs) {
      const group = song.language || "Library";
      if (!map.has(group)) map.set(group, []);
      map.get(group).push(song);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [songs]);

  const filteredSongs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return songs.filter((song) => {
      const inGroup = activeGroup === "All songs" || song.language === activeGroup;
      if (!inGroup) return false;
      if (!query) return true;
      return [
        song.name, song.artist, song.album, song.genre, song.language, song.path
      ].some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [songs, search, activeGroup]);

  const initAudioGraph = async () => {
    if (!audioRef.current) return;
    if (settings.backgroundPlay) return;
    if (audioContextRef.current) return;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const context = new AudioCtx();
    const source = context.createMediaElementSource(audioRef.current);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = settings.smoothing;

    const eqBass = context.createBiquadFilter();
    eqBass.type = "lowshelf";
    eqBass.frequency.value = 120;
    eqBass.gain.value = settings.bassBoost ? 7.5 : settings.eqBass;

    const eqMid = context.createBiquadFilter();
    eqMid.type = "peaking";
    eqMid.frequency.value = 1000;
    eqMid.Q.value = 1.0;
    eqMid.gain.value = settings.eqMid;

    const eqTreble = context.createBiquadFilter();
    eqTreble.type = "highshelf";
    eqTreble.frequency.value = 7500;
    eqTreble.gain.value = settings.eqTreble;

    const gainNode = context.createGain();
    gainNode.gain.value = 1.0;

    source.connect(eqBass);
    eqBass.connect(eqMid);
    eqMid.connect(eqTreble);
    eqTreble.connect(gainNode);
    gainNode.connect(analyser);
    analyser.connect(context.destination);

    audioContextRef.current = context;
    sourceRef.current = source;
    analyserRef.current = analyser;
    filterNodeRef.current = eqBass;
    eqBassNodeRef.current = eqBass;
    eqMidNodeRef.current = eqMid;
    eqTrebleNodeRef.current = eqTreble;
    gainNodeRef.current = gainNode;
  };

  const loadSongs = async (files, name = "Music") => {
    const audioFiles = [...files].filter((file) => AUDIO_EXTENSIONS.test(file.name));
    if (!audioFiles.length) {
      setError("No supported audio files were found in that folder.");
      return;
    }

    setLoading(true);
    setError("");
    setScanProgress(0);
    coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    coverUrlsRef.current = [];

    const nextSongs = [];
    for (let i = 0; i < audioFiles.length; i++) {
      try {
        const song = await enrichFile(audioFiles[i], i);
        if (song.artwork) coverUrlsRef.current.push(song.artwork);
        nextSongs.push(song);
      } catch {
        // Keep scanning if one file is malformed.
      }
      setScanProgress(Math.round(((i + 1) / audioFiles.length) * 100));
    }

    nextSongs.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    setSongs(nextSongs);
    setFolderName(name);
    setActiveGroup("All songs");
    setCurrentId(nextSongs[0]?.id || null);
    setLoading(false);
    setLibraryOpen(true);
  };

  const pickFolder = async () => {
    setError("");

    try {
      if ("showDirectoryPicker" in window) {
        const handle = await window.showDirectoryPicker({
          id: "noirwave-music",
          mode: "read",
          startIn: "music",
        });
        const files = await readDirectoryHandle(handle);
        await loadSongs(files, handle.name);
        setSavedHandle(handle);
        await storeHandle(handle);
        return;
      }

      document.getElementById("fallback-folder-input")?.click();
    } catch (err) {
      if (err?.name !== "AbortError") setError("The folder could not be opened.");
    }
  };

  const loadDefaultSongs = () => {
    setSongs(DEFAULT_SONGS);
    setFolderName("Demo Playlist");
    setActiveGroup("All songs");
    setCurrentId(DEFAULT_SONGS[0]?.id || null);
    setIsPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      setProgress(0);
    }
  };

  const restoreSavedFolder = async () => {
    if (!savedHandle) return;
    setError("");
    setLoading(true);
    try {
      const opts = { mode: "read" };
      if ((await savedHandle.queryPermission(opts)) !== "granted") {
        if ((await savedHandle.requestPermission(opts)) !== "granted") {
          setError("Permission denied to access the saved folder.");
          setLoading(false);
          return;
        }
      }
      const files = await readDirectoryHandle(savedHandle);
      await loadSongs(files, savedHandle.name);
    } catch (err) {
      setError("Could not restore the saved folder. Try selecting it again.");
      setLoading(false);
      console.error(err);
    }
  };

  const handleFallback = async (event) => {
    const files = [...event.target.files];
    await loadSongs(files, files[0]?.webkitRelativePath?.split("/")[0] || "Music");
    event.target.value = "";
  };

  const updateMediaSessionPosition = () => {
    if ("mediaSession" in navigator && "setPositionState" in navigator.mediaSession && audioRef.current) {
      try {
        const durationVal = audioRef.current.duration || currentSong?.duration || 0;
        const currentVal = audioRef.current.currentTime || 0;
        if (Number.isFinite(durationVal) && Number.isFinite(currentVal) && durationVal > 0) {
          navigator.mediaSession.setPositionState({
            duration: Math.max(0, durationVal),
            playbackRate: audioRef.current.playbackRate || 1,
            position: Math.max(0, Math.min(currentVal, durationVal)),
          });
        }
      } catch (e) {
        console.warn("Failed to set position state:", e);
      }
    }
  };

  const fadeOut = (duration = 0.25) => {
    if (!gainNodeRef.current || !audioContextRef.current) return Promise.resolve();
    const gainNode = gainNodeRef.current;
    const ctx = audioContextRef.current;
    gainNode.gain.cancelScheduledValues(ctx.currentTime);
    gainNode.gain.setValueAtTime(gainNode.gain.value, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.001, ctx.currentTime + duration);
    return new Promise((resolve) => setTimeout(resolve, duration * 1000));
  };

  const fadeIn = (duration = 0.28) => {
    if (!gainNodeRef.current || !audioContextRef.current) return;
    const gainNode = gainNodeRef.current;
    const ctx = audioContextRef.current;
    gainNode.gain.cancelScheduledValues(ctx.currentTime);
    gainNode.gain.setValueAtTime(gainNode.gain.value, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(1.0, ctx.currentTime + duration);
  };

  const playSong = async (song) => {
    if (!song) return;

    if (isPlaying) {
      await fadeOut(0.25);
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (song.isDefault) {
      audioRef.current.src = song.url;
    } else {
      objectUrlRef.current = URL.createObjectURL(song.file);
      audioRef.current.src = objectUrlRef.current;
    }
    audioRef.current.volume = volume;
    setCurrentId(song.id);
    setProgress(0);

    await initAudioGraph();

    if (gainNodeRef.current) {
      gainNodeRef.current.gain.setValueAtTime(0.001, audioContextRef.current.currentTime);
    }

    try {
      if (audioContextRef.current?.state === "suspended") {
        await audioContextRef.current.resume();
      }
      await audioRef.current.play();
      setIsPlaying(true);
      fadeIn(0.28);
    } catch {
      setIsPlaying(false);
    }
  };

  const togglePlay = async () => {
    if (!currentSong) {
      if (songs[0]) await playSong(songs[0]);
      return;
    }

    if (!audioRef.current.src) {
      await playSong(currentSong);
      return;
    }

    await initAudioGraph();

    if (audioRef.current.paused) {
      if (audioContextRef.current?.state === "suspended") {
        await audioContextRef.current.resume();
      }
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.setValueAtTime(0.001, audioContextRef.current.currentTime);
      }
      await audioRef.current.play();
      setIsPlaying(true);
      fadeIn(0.28);
    } else {
      setIsPlaying(false);
      await fadeOut(0.22);
      audioRef.current.pause();
    }
  };

  const nextSong = async () => {
    if (!songs.length) return;
    const index = songs.findIndex((song) => song.id === currentId);
    await playSong(songs[(index + 1) % songs.length]);
  };

  const previousSong = async () => {
    if (!songs.length) return;
    const index = songs.findIndex((song) => song.id === currentId);
    await playSong(songs[(index - 1 + songs.length) % songs.length]);
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTime = () => {
      setProgress(audio.currentTime || 0);
      setDuration(audio.duration || currentSong?.duration || 0);
    };
    const onEnded = () => nextSong();
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onTime);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onTime);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
    };
  }, [currentSong, songs, currentId]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // Configure iOS AudioSession if available
  useEffect(() => {
    if (typeof window !== "undefined" && window.navigator && window.navigator.audioSession) {
      try {
        window.navigator.audioSession.type = "playback";
      } catch (err) {
        console.warn("Failed to set audio session type:", err);
      }
    }
  }, []);

  // Media Session Metadata updates
  useEffect(() => {
    if (!currentSong) return;

    if ("mediaSession" in navigator) {
      navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";

      const artworkUrl = currentSong.artwork || "";
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentSong.name || "Unknown Title",
        artist: currentSong.artist || "Unknown Artist",
        album: currentSong.album || "Unknown Album",
        artwork: artworkUrl
          ? [
              {
                src: artworkUrl,
                sizes: "512x512",
                type: "image/jpeg",
              },
            ]
          : [],
      });

      updateMediaSessionPosition();
    }
  }, [currentSong, isPlaying]);

  // Media Session Action Handlers
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;

    navigator.mediaSession.setActionHandler("play", () => {
      if (audioRef.current && audioRef.current.paused) {
        togglePlay();
      }
    });

    navigator.mediaSession.setActionHandler("pause", () => {
      if (audioRef.current && !audioRef.current.paused) {
        togglePlay();
      }
    });

    navigator.mediaSession.setActionHandler("previoustrack", () => {
      previousSong();
    });

    navigator.mediaSession.setActionHandler("nexttrack", () => {
      nextSong();
    });

    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (!audioRef.current) return;
      if (details.fastSeek && "fastSeek" in audioRef.current) {
        audioRef.current.fastSeek(details.seekTime);
      } else {
        audioRef.current.currentTime = details.seekTime;
      }
      setProgress(audioRef.current.currentTime);
      updateMediaSessionPosition();
    });

    navigator.mediaSession.setActionHandler("seekbackward", (details) => {
      if (!audioRef.current) return;
      const offset = details.seekOffset || 5;
      audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - offset);
      setProgress(audioRef.current.currentTime);
      updateMediaSessionPosition();
    });

    navigator.mediaSession.setActionHandler("seekforward", (details) => {
      if (!audioRef.current) return;
      const offset = details.seekOffset || 5;
      audioRef.current.currentTime = Math.min(
        audioRef.current.duration || 0,
        audioRef.current.currentTime + offset
      );
      setProgress(audioRef.current.currentTime);
      updateMediaSessionPosition();
    });

    return () => {
      if ("mediaSession" in navigator) {
        navigator.mediaSession.setActionHandler("play", null);
        navigator.mediaSession.setActionHandler("pause", null);
        navigator.mediaSession.setActionHandler("previoustrack", null);
        navigator.mediaSession.setActionHandler("nexttrack", null);
        navigator.mediaSession.setActionHandler("seekto", null);
        navigator.mediaSession.setActionHandler("seekbackward", null);
        navigator.mediaSession.setActionHandler("seekforward", null);
      }
    };
  }, [songs, currentId]);

  useEffect(() => {
    if (analyserRef.current) analyserRef.current.smoothingTimeConstant = settings.smoothing;
  }, [settings.smoothing]);

  useEffect(() => {
    let timeoutId = null;

    const resetTimer = () => {
      setUserActive(true);
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setUserActive(false);
      }, 3000);
    };

    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("click", resetTimer);
    window.addEventListener("mousedown", resetTimer);

    resetTimer();

    return () => {
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("click", resetTimer);
      window.removeEventListener("mousedown", resetTimer);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    getStoredHandle().then((handle) => {
      if (handle) {
        setSavedHandle(handle);
      }
    });
  }, []);

  useEffect(() => {
    let socket = null;
    let heartbeatInterval = null;
    let pruneInterval = null;
    let reconnectTimeout = null;
    const activeUsers = new Map();

    const connect = () => {
      const url = "wss://demo.piesocket.com/v3/noirwave_presence_v1?api_key=VCXCEJDPAOO8TUMDJZ6CCQCBACGB864A";
      
      try {
        socket = new WebSocket(url);

        socket.onopen = () => {
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: "heartbeat", id: sessionId }));
          }

          heartbeatInterval = setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ type: "heartbeat", id: sessionId }));
            }
          }, 8000);
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === "heartbeat" && data.id !== sessionId) {
              activeUsers.set(data.id, Date.now());
              setLiveUsers(activeUsers.size + 1);
            }
          } catch {
            // Ignore non-JSON messages
          }
        };

        socket.onclose = () => {
          cleanup();
          reconnectTimeout = setTimeout(connect, 5000);
        };

        socket.onerror = () => {
          socket.close();
        };
      } catch (err) {
        reconnectTimeout = setTimeout(connect, 5000);
      }
    };

    const cleanup = () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };

    pruneInterval = setInterval(() => {
      const now = Date.now();
      let changed = false;
      for (const [id, lastSeen] of activeUsers.entries()) {
        if (now - lastSeen > 15000) {
          activeUsers.delete(id);
          changed = true;
        }
      }
      if (changed) {
        setLiveUsers(activeUsers.size + 1);
      }
    }, 3000);

    connect();

    return () => {
      cleanup();
      if (pruneInterval) clearInterval(pruneInterval);
      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [sessionId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (document.activeElement && (
        document.activeElement.tagName === "INPUT" ||
        document.activeElement.tagName === "TEXTAREA" ||
        document.activeElement.isContentEditable
      )) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "arrowleft":
          e.preventDefault();
          if (audioRef.current) {
            audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
          }
          break;
        case "arrowright":
          e.preventDefault();
          if (audioRef.current) {
            audioRef.current.currentTime = Math.min(
              audioRef.current.duration || 0,
              audioRef.current.currentTime + 5
            );
          }
          break;
        case "arrowup":
          e.preventDefault();
          setVolume((v) => Math.min(1, v + 0.05));
          break;
        case "arrowdown":
          e.preventDefault();
          setVolume((v) => Math.max(0, v - 0.05));
          break;
        case "l":
          e.preventDefault();
          setLibraryOpen((open) => !open);
          break;
        case "s":
          e.preventDefault();
          setSettingsOpen((open) => !open);
          break;
        case "f":
          e.preventDefault();
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          } else {
            if (document.exitFullscreen) {
              document.exitFullscreen().catch(() => {});
            }
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPlaying, songs, currentId]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      coverUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      audioContextRef.current?.close();
    };
  }, []);

  const seek = (event) => {
    if (!audioRef.current || !duration) return;
    const next = Number(event.target.value);
    audioRef.current.currentTime = next;
    setProgress(next);
    updateMediaSessionPosition();
  };

  const updateSetting = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
    const t = audioContextRef.current ? audioContextRef.current.currentTime : 0;
    if (key === "bassBoost" && eqBassNodeRef.current) {
      eqBassNodeRef.current.gain.setValueAtTime(value ? 7.5 : settings.eqBass, t);
    } else if (key === "eqBass" && eqBassNodeRef.current) {
      if (!settings.bassBoost) eqBassNodeRef.current.gain.setValueAtTime(value, t);
    } else if (key === "eqMid" && eqMidNodeRef.current) {
      eqMidNodeRef.current.gain.setValueAtTime(value, t);
    } else if (key === "eqTreble" && eqTrebleNodeRef.current) {
      eqTrebleNodeRef.current.gain.setValueAtTime(value, t);
    } else if (key === "smoothing" && analyserRef.current) {
      analyserRef.current.smoothingTimeConstant = value;
    }
  };

  const shouldHideUi = !userActive && isPlaying && !libraryOpen && !settingsOpen;

  return (
    <main
      className={`app-shell ${shouldHideUi ? "ui-hidden" : ""}`}
      style={{ "--accent": ACCENTS[settings.accent] || ACCENTS.violet }}
    >
      <audio key={settings.backgroundPlay ? "direct" : "visualized"} ref={audioRef} preload="metadata" />

      <input
        id="fallback-folder-input"
        className="hidden-input"
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        accept="audio/*"
        onChange={handleFallback}
      />

      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grain" />

      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">N</span>
          <div>
            <strong>NOIRWAVE</strong>
            <small>LOCAL AUDIO / VISUAL ENGINE</small>
          </div>
          <div className="live-users-pill">
            <span className="pulse-dot" />
            <span>{liveUsers} ONLINE</span>
          </div>
        </div>

        <div className="top-actions">
          <span className="privacy-pill">● LOCAL ONLY</span>
          {savedHandle && (songs.length === 0 || songs[0]?.isDefault) && (
            <GlassButton onClick={restoreSavedFolder} style={{ marginRight: "0.5rem" }}>
              ↻ Restore {savedHandle.name}
            </GlassButton>
          )}
          {!songs[0]?.isDefault && (
            <GlassButton onClick={loadDefaultSongs} style={{ marginRight: "0.5rem" }}>
              ♫ Demo Playlist
            </GlassButton>
          )}
          <GlassButton onClick={pickFolder}>＋ Open music folder</GlassButton>
        </div>
      </header>

      <div className="visual-stage">
        <div className="visual-halo" />
        <Visualizer
          analyser={analyserRef.current}
          type={settings.visualizer}
          sensitivity={settings.sensitivity}
          smoothing={settings.smoothing}
          mirror={settings.mirror}
          glow={settings.glow}
          particleMode={settings.particleMode}
          accent={settings.accent}
          colorMode={settings.colorMode}
          isPlaying={isPlaying}
        />
        {settings.retroFx && <div className="crt-overlay" />}
        <div className="stage-label">
          {loading ? (
            <div className="scan-card" style={{ pointerEvents: "auto", margin: "0 auto", maxWidth: "280px" }}>
              <div className="scan-row">
                <span>Scanning library…</span>
                <strong>{scanProgress}%</strong>
              </div>
              <div className="scan-track">
                <span style={{ width: `${scanProgress}%` }} />
              </div>
            </div>
          ) : error ? (
            <div className="error-card" style={{ pointerEvents: "auto", margin: "0 auto", maxWidth: "320px" }}>
              {error}
              {savedHandle && (
                <div style={{ marginTop: "1rem", pointerEvents: "auto" }}>
                  <GlassButton onClick={restoreSavedFolder}>
                    ↻ Try restoring: {savedHandle.name}
                  </GlassButton>
                </div>
              )}
            </div>
          ) : (
            <>
              <span>{currentSong ? currentSong.name : "WAITING FOR AUDIO"}</span>
              <small>{currentSong ? currentSong.artist : "Open a folder to begin"}</small>
              {!currentSong && savedHandle && (
                <div style={{ marginTop: "1.5rem", pointerEvents: "auto" }}>
                  <GlassButton onClick={restoreSavedFolder}>
                    ↻ Restore folder: {savedHandle.name}
                  </GlassButton>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <section className="now-playing-zone">
        <div className="now-playing">
          <div className="cover-frame">
            {currentSong?.artwork ? (
              <img src={currentSong.artwork} alt="" />
            ) : (
              <div className="cover-placeholder">N</div>
            )}
          </div>

          <div className="track-info">
            <span className="track-kicker">NOW PLAYING</span>
            <h2>{currentSong?.name || "No track selected"}</h2>
            <p>
              {currentSong?.artist || "Choose a song from your local library"}
              {currentSong?.album ? ` · ${currentSong.album}` : ""}
            </p>
          </div>

          <div className="player-controls">
            <GlassButton onClick={previousSong} title="Previous">◀◀</GlassButton>
            <GlassButton className="play-button" active={isPlaying} onClick={togglePlay} title="Play / Pause">
              {isPlaying ? "Ⅱ" : "▶"}
            </GlassButton>
            <GlassButton onClick={nextSong} title="Next">▶▶</GlassButton>
          </div>

          <div className="volume-control">
            <span>VOL</span>
            <input
              aria-label="Volume"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="progress-row">
          <span>{formatTime(progress)}</span>
          <input
            aria-label="Track progress"
            type="range"
            min="0"
            max={duration || currentSong?.duration || 0}
            step="0.1"
            value={Math.min(progress, duration || currentSong?.duration || 0)}
            onChange={seek}
          />
          <span>{formatTime(duration || currentSong?.duration || 0)}</span>
        </div>
      </section>

      <button
        className={`library-orb ${libraryOpen ? "open" : ""}`}
        onClick={() => setLibraryOpen((value) => !value)}
        type="button"
        title="Open music library"
      >
        <span>♫</span>
        <small>LIBRARY</small>
      </button>

      <button
        className={`settings-orb ${settingsOpen ? "open" : ""}`}
        onClick={() => setSettingsOpen((value) => !value)}
        type="button"
        title="Visualizer settings"
      >
        ⚙
      </button>

      <aside className={`library-panel ${libraryOpen ? "is-open" : ""}`}>
        <div className="panel-header">
          <div>
            <span className="panel-kicker">LOCAL LIBRARY</span>
            <h3>{folderName || "No folder selected"}</h3>
          </div>
          <GlassButton onClick={() => setLibraryOpen(false)}>×</GlassButton>
        </div>

        <div className="search-box">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, artist, album…"
          />
        </div>

        <div className="group-tabs">
          <button className={activeGroup === "All songs" ? "active" : ""} onClick={() => setActiveGroup("All songs")}>
            All songs <b>{songs.length}</b>
          </button>
          {groups.map(([group, items]) => (
            <button
              key={group}
              className={activeGroup === group ? "active" : ""}
              onClick={() => setActiveGroup(group)}
            >
              {group} <b>{items.length}</b>
            </button>
          ))}
        </div>

        <div className="song-list">
          {filteredSongs.map((song, index) => (
            <button
              className={`song-row ${song.id === currentId ? "selected" : ""}`}
              key={song.id}
              onDoubleClick={() => playSong(song)}
              onClick={() => setCurrentId(song.id)}
              title="Double-click to play"
            >
              <span className="song-number">{String(index + 1).padStart(2, "0")}</span>
              <span className="mini-cover">
                {song.artwork ? <img src={song.artwork} alt="" /> : <span>♪</span>}
              </span>
              <span className="song-main">
                <strong>{song.name}</strong>
                <small>{song.artist} · {song.album}</small>
              </span>
              <span className="song-meta">
                <em>{song.language}</em>
                <small>{formatTime(song.duration)}</small>
              </span>
              <span className="play-mini" onClick={(e) => { e.stopPropagation(); playSong(song); }}>
                ▶
              </span>
            </button>
          ))}

          {!filteredSongs.length && (
            <div className="empty-library">
              <span>◌</span>
              <p>{songs.length ? "No songs match this filter." : "Open a music folder to populate the library."}</p>
            </div>
          )}
        </div>

        {currentSong && (
          <div className="metadata-drawer">
            <div>
              <span>FORMAT</span><strong>{currentSong.codec}</strong>
            </div>
            <div>
              <span>BITRATE</span><strong>{currentSong.bitrate}</strong>
            </div>
            <div>
              <span>SAMPLE</span><strong>{currentSong.sampleRate}</strong>
            </div>
            <div>
              <span>SIZE</span><strong>{formatBytes(currentSong.size)}</strong>
            </div>
            <div>
              <span>YEAR</span><strong>{currentSong.year}</strong>
            </div>
            <div>
              <span>GENRE</span><strong>{currentSong.genre}</strong>
            </div>
          </div>
        )}
      </aside>

      <aside className={`settings-panel ${settingsOpen ? "is-open" : ""}`}>
        <div className="panel-header">
          <div>
            <span className="panel-kicker">VISUAL ENGINE</span>
            <h3>Shape the sound</h3>
          </div>
          <GlassButton onClick={() => setSettingsOpen(false)}>×</GlassButton>
        </div>

        <div className="setting-section">
          <span className="setting-label">VISUALIZER STYLE</span>
          <div className="visualizer-options">
            {[
              ["bars", "Spectrum Bars"],
              ["wave", "Liquid Wave"],
              ["circle", "Pulse Orbit"],
              ["retro-grid", "Synthwave Grid"],
              ["double-ring", "Twin Rings"],
              ["blocks", "Stacked Blocks"],
              ["tunnel", "Neon Tunnel"],
              ["flower", "Lotus Bloom"],
              ["heartbeat", "EKG Pulse"],
              ["dna", "Double Helix"],
            ].map(([value, label]) => (
              <button
                key={value}
                className={settings.visualizer === value ? "selected" : ""}
                onClick={() => updateSetting("visualizer", value)}
              >
                <i className={`preview-${value}`} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="setting-section">
          <span className="setting-label">ACCENT</span>
          <div className="accent-row">
            {Object.keys(ACCENTS).map((key) => (
              <button
                key={key}
                className={settings.accent === key ? "accent-selected" : ""}
                style={{ "--swatch": ACCENTS[key] }}
                onClick={() => updateSetting("accent", key)}
                aria-label={key}
              />
            ))}
          </div>
        </div>

        <div className="setting-section">
          <span className="setting-label">COLOR FLOW</span>
          <div className="flow-row">
            {[
              ["solid", "Solid"],
              ["reactive", "Reactive"],
              ["rainbow", "Rainbow"],
            ].map(([value, label]) => (
              <button
                key={value}
                className={settings.colorMode === value ? "flow-btn selected" : "flow-btn"}
                onClick={() => updateSetting("colorMode", value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="range-setting">
          <span>SENSITIVITY <b>{settings.sensitivity.toFixed(2)}</b></span>
          <input
            type="range"
            min="0.5"
            max="2"
            step="0.05"
            value={settings.sensitivity}
            onChange={(e) => updateSetting("sensitivity", Number(e.target.value))}
          />
        </label>

        <label className="range-setting">
          <span>GLOW <b>{settings.glow.toFixed(2)}</b></span>
          <input
            type="range"
            min="0"
            max="1.5"
            step="0.05"
            value={settings.glow}
            onChange={(e) => updateSetting("glow", Number(e.target.value))}
          />
        </label>

        <label className="range-setting">
          <span>SMOOTHING <b>{settings.smoothing.toFixed(2)}</b></span>
          <input
            type="range"
            min="0"
            max="0.95"
            step="0.01"
            value={settings.smoothing}
            onChange={(e) => updateSetting("smoothing", Number(e.target.value))}
          />
        </label>

        <div className="setting-section">
          <span className="setting-label">3-BAND EQUALIZER</span>
          <label className="range-setting compact">
            <span>BASS <b>{settings.eqBass > 0 ? `+${settings.eqBass}` : settings.eqBass}dB</b></span>
            <input
              type="range"
              min="-10"
              max="10"
              step="1"
              value={settings.eqBass}
              onChange={(e) => updateSetting("eqBass", Number(e.target.value))}
            />
          </label>
          <label className="range-setting compact">
            <span>MID <b>{settings.eqMid > 0 ? `+${settings.eqMid}` : settings.eqMid}dB</b></span>
            <input
              type="range"
              min="-10"
              max="10"
              step="1"
              value={settings.eqMid}
              onChange={(e) => updateSetting("eqMid", Number(e.target.value))}
            />
          </label>
          <label className="range-setting compact">
            <span>TREBLE <b>{settings.eqTreble > 0 ? `+${settings.eqTreble}` : settings.eqTreble}dB</b></span>
            <input
              type="range"
              min="-10"
              max="10"
              step="1"
              value={settings.eqTreble}
              onChange={(e) => updateSetting("eqTreble", Number(e.target.value))}
            />
          </label>
        </div>

        <div className="toggle-row-complex" style={{ marginTop: "17px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "10px", color: "rgba(255,255,255,.48)", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600 }}>Background play fix</span>
            <button className={settings.backgroundPlay ? "toggle on" : "toggle"} onClick={() => updateSetting("backgroundPlay", !settings.backgroundPlay)}>
              <i />
            </button>
          </div>
          <small style={{ display: "block", fontSize: "9px", color: "rgba(255,255,255,0.3)", marginTop: "4px", lineHeight: "1.3" }}>
            Bypasses the real-time visualizer to keep music playing in the background or when the screen is locked on iOS & Android devices.
          </small>
        </div>

        <div className="toggle-row">
          <span>Mirror reflection</span>
          <button className={settings.mirror ? "toggle on" : "toggle"} onClick={() => updateSetting("mirror", !settings.mirror)}>
            <i />
          </button>
        </div>

        <div className="toggle-row">
          <span>Floating particles</span>
          <button className={settings.particleMode ? "toggle on" : "toggle"} onClick={() => updateSetting("particleMode", !settings.particleMode)}>
            <i />
          </button>
        </div>

        <div className="toggle-row">
          <span>Bass booster (quick toggle)</span>
          <button className={settings.bassBoost ? "toggle on" : "toggle"} onClick={() => updateSetting("bassBoost", !settings.bassBoost)}>
            <i />
          </button>
        </div>

        <div className="toggle-row">
          <span>Vaporwave scanlines screen</span>
          <button className={settings.retroFx ? "toggle on" : "toggle"} onClick={() => updateSetting("retroFx", !settings.retroFx)}>
            <i />
          </button>
        </div>

        <div className="privacy-note">
          <strong>PRIVATE BY DESIGN</strong>
          <p>Your selected audio files are read locally by the browser. This app does not need a music upload server.</p>
        </div>
      </aside>

      <footer className="footer">
        <span>NOIRWAVE / LOCAL PLAYER</span>
        <span>WEB AUDIO ENGINE · AMOLED UI</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);

# NOIRWAVE — Local Music Visualizer

A private, browser-based music player with a pure AMOLED black interface, liquid-glass controls, local folder scanning, metadata extraction, nested-folder grouping, and real-time Web Audio visualizers.

## Features

- Select an entire local music folder.
- Recursively scan nested folders.
- Automatically group songs by the first nested folder level, e.g.:
  - `Music/Kannada/...`
  - `Music/Hindi/...`
  - `Music/English/...`
- Extract title, artist, album, album artist, year, genre, track/disc number, duration, bitrate, sample rate, codec, channel count, lossless flag, file size, and embedded cover art when available.
- Real-time visualizers:
  - Spectrum Bars
  - Liquid Wave
  - Pulse Orbit
- Sensitivity, smoothing, glow, mirror reflection, particles, and accent controls.
- Liquid glassmorphism player dock.
- Slide-out library from the bottom-right.
- Slide-out visualizer settings from the bottom-left.
- Search and folder/language grouping.
- No upload backend is required.

## Run

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

## Browser note

The app prefers `window.showDirectoryPicker()` and falls back to the directory-upload input when that API is unavailable. The File System Access API is permission-gated and browser support varies.

## Privacy

The application is designed as a local player: selected audio is read by the browser and is not uploaded by this project. There is no backend or analytics layer in the starter.

## Architecture

- React + Vite
- JavaScript / JSX
- Custom CSS
- Web Audio API `AnalyserNode`
- `music-metadata` for browser-bundled metadata parsing

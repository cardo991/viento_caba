import './style.css';
import { FabricScene } from './renderer/FabricScene';
import { FurScene } from './renderer/FurScene';
import { WaterScene } from './renderer/WaterScene';
import { WindInfo } from './ui/WindInfo';
import { TextureSelector, type TextureMode } from './ui/TextureSelector';
import { Sudestada } from './ui/Sudestada';
import { fetchWind } from './data/windApi';
import { getNightFactor } from './utils/daynight';

// ---------------------------------------------------------------------------
// Canvas management
// ---------------------------------------------------------------------------

const container = document.getElementById('canvas-container')!;

function createCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.style.display = 'block';
  c.style.width = '100vw';
  c.style.height = '100vh';
  container.appendChild(c);
  return c;
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const windInfo = new WindInfo(document.body);
const sudestada = new Sudestada(document.body);

// ---------------------------------------------------------------------------
// Wind state
// ---------------------------------------------------------------------------

let windAngle = 135;
let windSpeed = 18;
let windTemp: number | undefined;
let windWeatherCode: number | undefined;
let liveInterval: ReturnType<typeof setInterval> | null = null;
let simInterval: ReturnType<typeof setInterval> | null = null;

function simulateWind(): void {
  windAngle += (Math.random() - 0.48) * 3;
  windSpeed += (Math.random() - 0.5) * 1.2;
  windSpeed = Math.max(5, Math.min(45, windSpeed));
  windAngle = ((windAngle % 360) + 360) % 360;
  windTemp = undefined;
  windWeatherCode = undefined;
  windInfo.update(windAngle, windSpeed);
  sudestada.update(windAngle, windSpeed);
  if (furScene) furScene.setWind(windAngle, windSpeed);
}

async function fetchLiveWind(): Promise<void> {
  try {
    const data = await fetchWind();
    windAngle = data.direction;
    windSpeed = data.speed;
    windTemp = data.temperature;
    windWeatherCode = data.weatherCode;
    windInfo.update(windAngle, windSpeed, windTemp, windWeatherCode);
    sudestada.update(windAngle, windSpeed);
    if (furScene) furScene.setWind(windAngle, windSpeed);
  } catch {
    // Keep last known values
  }
}

function startSimulated(): void {
  stopAll();
  windInfo.setLive(false);
  simulateWind();
  simInterval = setInterval(simulateWind, 3000);
}

function startLive(): void {
  stopAll();
  windInfo.setLive(true);
  fetchLiveWind();
  liveInterval = setInterval(fetchLiveWind, 60_000);
}

function stopAll(): void {
  if (simInterval) { clearInterval(simInterval); simInterval = null; }
  if (liveInterval) { clearInterval(liveInterval); liveInterval = null; }
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

let activeScene: FabricScene | FurScene | WaterScene | null = null;
let fabricScene: FabricScene | null = null;
let furScene: FurScene | null = null;
let waterScene: WaterScene | null = null;

function getTheme(mode: TextureMode): 'light' | 'dark' {
  return mode === 'peluche' ? 'dark' : 'light';
}

function switchScene(mode: TextureMode): void {
  if (activeScene) {
    activeScene.stop();
    activeScene.dispose();
    activeScene = null;
    fabricScene = null;
    furScene = null;
    waterScene = null;
  }

  while (container.firstChild) container.removeChild(container.firstChild);
  const canvas = createCanvas();

  const theme = getTheme(mode);
  windInfo.setTheme(theme);
  textureSelector.setTheme(theme);
  sudestada.setTheme(theme);

  if (mode === 'seda') {
    fabricScene = new FabricScene(canvas);
    activeScene = fabricScene;
    applyDayNight();
  } else if (mode === 'peluche') {
    furScene = new FurScene(canvas);
    furScene.setWind(windAngle, windSpeed);
    activeScene = furScene;
  } else {
    waterScene = new WaterScene(canvas);
    activeScene = waterScene;
  }

  activeScene.start();
}

// ---------------------------------------------------------------------------
// Day/night — updates every 60s, only affects seda mode
// ---------------------------------------------------------------------------

function applyDayNight(): void {
  if (fabricScene) {
    fabricScene.setNightFactor(getNightFactor());
  }
}

setInterval(applyDayNight, 60_000);

// ---------------------------------------------------------------------------
// Texture + Live selector
// ---------------------------------------------------------------------------

const textureSelector = new TextureSelector(
  document.body,
  (mode) => switchScene(mode),
  (live) => {
    if (live) {
      startLive();
    } else {
      startSimulated();
    }
  },
);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

startSimulated();
switchScene('seda');

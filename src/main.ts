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

// Always live
windInfo.setLive(true);

// ---------------------------------------------------------------------------
// Wind state — always real-time from Open-Meteo
// ---------------------------------------------------------------------------

let windAngle = 135;
let windSpeed = 18;

async function fetchLiveWind(): Promise<void> {
  try {
    const data = await fetchWind();
    windAngle = data.direction;
    windSpeed = data.speed;
    windInfo.update(windAngle, windSpeed, data.temperature, data.weatherCode);
    sudestada.update(windAngle, windSpeed);
    pushWindToScene();
  } catch {
    // Keep last known values
  }
}

function pushWindToScene(): void {
  if (fabricScene) fabricScene.setWind(windAngle, windSpeed);
  if (furScene) furScene.setWind(windAngle, windSpeed);
  if (waterScene) waterScene.setWind(windAngle, windSpeed);
}

// Fetch now + every 15 minutes
fetchLiveWind();
setInterval(fetchLiveWind, 15 * 60 * 1000);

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
    fabricScene.setWind(windAngle, windSpeed);
    applyDayNight();
    activeScene = fabricScene;
  } else if (mode === 'peluche') {
    furScene = new FurScene(canvas);
    furScene.setWind(windAngle, windSpeed);
    activeScene = furScene;
  } else {
    waterScene = new WaterScene(canvas);
    waterScene.setWind(windAngle, windSpeed);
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
// Texture selector
// ---------------------------------------------------------------------------

const textureSelector = new TextureSelector(
  document.body,
  (mode) => switchScene(mode),
);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

switchScene('seda');

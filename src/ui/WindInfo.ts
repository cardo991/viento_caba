/**
 * WindInfo — minimal tech overlay showing wind speed, direction, and temperature.
 *
 * Positioned top-right. Monospace, minimal.
 * Shows a "LIVE" indicator when using real-time data.
 */
export class WindInfo {
  private readonly wrapper: HTMLDivElement;
  private readonly speedEl: HTMLSpanElement;
  private readonly dirEl: HTMLSpanElement;
  private readonly arrowEl: HTMLSpanElement;
  private readonly unitEl: HTMLSpanElement;
  private readonly tempEl: HTMLSpanElement;
  private readonly liveEl: HTMLSpanElement;

  private readonly weatherEl: HTMLSpanElement;
  private theme: 'light' | 'dark' = 'light';

  constructor(container: HTMLElement) {
    this.wrapper = document.createElement('div');
    this.speedEl = document.createElement('span');
    this.dirEl = document.createElement('span');
    this.arrowEl = document.createElement('span');
    this.unitEl = document.createElement('span');
    this.tempEl = document.createElement('span');
    this.liveEl = document.createElement('span');
    this.weatherEl = document.createElement('span');

    this.build();
    container.appendChild(this.wrapper);
  }

  private build(): void {
    const s = this.wrapper.style;
    s.position = 'fixed';
    s.top = '28px';
    s.right = '32px';
    s.display = 'flex';
    s.flexDirection = 'column';
    s.alignItems = 'flex-end';
    s.gap = '4px';
    s.zIndex = '10';
    s.pointerEvents = 'none';
    s.userSelect = 'none';

    // Live indicator
    this.liveEl.style.fontSize = '8px';
    this.liveEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.liveEl.style.letterSpacing = '1.5px';
    this.liveEl.style.textTransform = 'uppercase';
    this.liveEl.style.lineHeight = '1';
    this.liveEl.style.transition = 'color 0.5s ease, opacity 0.5s ease';
    this.liveEl.style.opacity = '0';
    this.liveEl.textContent = '● live';
    this.wrapper.appendChild(this.liveEl);

    // Arrow
    this.arrowEl.style.fontSize = '28px';
    this.arrowEl.style.fontWeight = '200';
    this.arrowEl.style.lineHeight = '1';
    this.arrowEl.style.fontFamily = '"Inter", "SF Pro Display", system-ui, sans-serif';
    this.arrowEl.style.transition = 'transform 2s ease, color 0.5s ease';
    this.arrowEl.textContent = '↑';
    this.wrapper.appendChild(this.arrowEl);

    // Speed line
    const speedLine = document.createElement('div');
    speedLine.style.display = 'flex';
    speedLine.style.alignItems = 'baseline';
    speedLine.style.gap = '3px';

    this.speedEl.style.fontSize = '22px';
    this.speedEl.style.fontWeight = '300';
    this.speedEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.speedEl.style.letterSpacing = '-0.5px';
    this.speedEl.style.lineHeight = '1';
    this.speedEl.style.transition = 'color 0.5s ease';
    this.speedEl.textContent = '0.0';

    this.unitEl.textContent = 'km/h';
    this.unitEl.style.fontSize = '9px';
    this.unitEl.style.fontWeight = '400';
    this.unitEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.unitEl.style.letterSpacing = '0.5px';
    this.unitEl.style.textTransform = 'uppercase';
    this.unitEl.style.transition = 'color 0.5s ease';

    speedLine.appendChild(this.speedEl);
    speedLine.appendChild(this.unitEl);
    this.wrapper.appendChild(speedLine);

    // Direction label
    this.dirEl.style.fontSize = '9px';
    this.dirEl.style.fontWeight = '400';
    this.dirEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.dirEl.style.letterSpacing = '1.5px';
    this.dirEl.style.textTransform = 'uppercase';
    this.dirEl.style.lineHeight = '1';
    this.dirEl.style.transition = 'color 0.5s ease';
    this.dirEl.textContent = 'N';
    this.wrapper.appendChild(this.dirEl);

    // Temperature
    this.tempEl.style.fontSize = '11px';
    this.tempEl.style.fontWeight = '300';
    this.tempEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.tempEl.style.lineHeight = '1';
    this.tempEl.style.marginTop = '4px';
    this.tempEl.style.transition = 'color 0.5s ease, opacity 0.5s ease';
    this.tempEl.style.opacity = '0';
    this.wrapper.appendChild(this.tempEl);

    // Weather condition
    this.weatherEl.style.fontSize = '9px';
    this.weatherEl.style.fontWeight = '400';
    this.weatherEl.style.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    this.weatherEl.style.letterSpacing = '0.8px';
    this.weatherEl.style.textTransform = 'uppercase';
    this.weatherEl.style.lineHeight = '1';
    this.weatherEl.style.marginTop = '1px';
    this.weatherEl.style.transition = 'color 0.5s ease, opacity 0.5s ease';
    this.weatherEl.style.opacity = '0';
    this.wrapper.appendChild(this.weatherEl);

    this.applyTheme();
  }

  setTheme(theme: 'light' | 'dark'): void {
    this.theme = theme;
    this.applyTheme();
  }

  setLive(live: boolean): void {
    this.liveEl.style.opacity = live ? '1' : '0';
    this.tempEl.style.opacity = live ? '1' : '0';
    this.weatherEl.style.opacity = live ? '1' : '0';
  }

  private applyTheme(): void {
    if (this.theme === 'light') {
      this.arrowEl.style.color = 'rgba(60, 55, 50, 0.35)';
      this.speedEl.style.color = 'rgba(60, 55, 50, 0.4)';
      this.unitEl.style.color = 'rgba(60, 55, 50, 0.25)';
      this.dirEl.style.color = 'rgba(60, 55, 50, 0.25)';
      this.tempEl.style.color = 'rgba(60, 55, 50, 0.3)';
      this.weatherEl.style.color = 'rgba(60, 55, 50, 0.25)';
      this.liveEl.style.color = 'rgba(80, 180, 100, 0.5)';
    } else {
      this.arrowEl.style.color = 'rgba(220, 218, 215, 0.5)';
      this.speedEl.style.color = 'rgba(220, 218, 215, 0.6)';
      this.unitEl.style.color = 'rgba(220, 218, 215, 0.35)';
      this.dirEl.style.color = 'rgba(220, 218, 215, 0.35)';
      this.tempEl.style.color = 'rgba(220, 218, 215, 0.4)';
      this.weatherEl.style.color = 'rgba(220, 218, 215, 0.3)';
      this.liveEl.style.color = 'rgba(100, 200, 130, 0.6)';
    }
  }

  update(angleDeg: number, speedKmh: number, temperature?: number, weatherCode?: number): void {
    this.speedEl.textContent = speedKmh.toFixed(1);
    this.arrowEl.style.transform = `rotate(${angleDeg}deg)`;
    this.dirEl.textContent = this.toCardinal(angleDeg);
    if (temperature !== undefined) {
      this.tempEl.textContent = `${temperature.toFixed(1)}°`;
    }
    if (weatherCode !== undefined) {
      this.weatherEl.textContent = this.weatherLabel(weatherCode);
    }
  }

  private weatherLabel(code: number): string {
    if (code === 0) return '☀ Despejado';
    if (code <= 3) return '⛅ Parcial nublado';
    if (code <= 48) return '🌫 Niebla';
    if (code <= 55) return '🌧 Llovizna';
    if (code <= 57) return '🌧 Llovizna helada';
    if (code <= 65) return '🌧 Lluvia';
    if (code <= 67) return '🌧 Lluvia helada';
    if (code <= 77) return '❄ Nieve';
    if (code <= 82) return '🌧 Chaparrón';
    if (code <= 86) return '❄ Nieve fuerte';
    if (code <= 95) return '⛈ Tormenta';
    return '⛈ Tormenta fuerte';
  }

  private toCardinal(deg: number): string {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
                  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const i = Math.round(((deg % 360) + 360) % 360 / 22.5) % 16;
    return dirs[i];
  }
}

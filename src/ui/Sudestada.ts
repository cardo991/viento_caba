/**
 * Sudestada — shows a large subtle "SUDESTADA" text when wind
 * comes from the southeast at significant speed.
 *
 * SE = 112.5° to 157.5°, speed >= 25 km/h
 */
export class Sudestada {
  private readonly el: HTMLDivElement;
  private visible = false;
  private theme: 'light' | 'dark' = 'light';

  constructor(container: HTMLElement) {
    this.el = document.createElement('div');
    this.style();
    container.appendChild(this.el);
  }

  private style(): void {
    const s = this.el.style;
    s.position = 'fixed';
    s.bottom = '80px';
    s.left = '0';
    s.width = '100%';
    s.textAlign = 'center';
    s.fontSize = '72px';
    s.fontWeight = '200';
    s.fontFamily = '"Inter", "SF Pro Display", system-ui, sans-serif';
    s.letterSpacing = '12px';
    s.textTransform = 'uppercase';
    s.pointerEvents = 'none';
    s.userSelect = 'none';
    s.zIndex = '5';
    s.opacity = '0';
    s.transition = 'opacity 3s ease';
    this.el.textContent = 'Sudestada';
    this.applyTheme();
  }

  setTheme(theme: 'light' | 'dark'): void {
    this.theme = theme;
    this.applyTheme();
  }

  private applyTheme(): void {
    this.el.style.color = this.theme === 'light'
      ? 'rgba(60, 55, 50, 0.08)'
      : 'rgba(220, 218, 215, 0.08)';
  }

  /** Call with current wind angle (degrees) and speed (km/h) */
  update(angleDeg: number, speedKmh: number): void {
    const isSE = angleDeg >= 112.5 && angleDeg <= 157.5;
    const isStrong = speedKmh >= 25;
    const shouldShow = isSE && isStrong;

    if (shouldShow && !this.visible) {
      this.visible = true;
      this.el.style.opacity = '1';
    } else if (!shouldShow && this.visible) {
      this.visible = false;
      this.el.style.opacity = '0';
    }
  }
}

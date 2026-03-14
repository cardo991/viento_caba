/**
 * BASilhouette — subtle Buenos Aires city outline overlay.
 *
 * Simplified CABA boundary rendered as an SVG path.
 * Very transparent, just enough to give geographic context.
 */
export class BASilhouette {
  private readonly svg: SVGSVGElement;
  private readonly path: SVGPathElement;
  private theme: 'light' | 'dark' = 'light';

  // Simplified CABA boundary (approximate polygon)
  private static readonly CABA_PATH =
    'M 180 50 L 220 45 L 270 55 L 310 40 L 340 60 L 360 90 ' +
    'L 370 130 L 365 170 L 375 210 L 360 260 L 340 300 L 310 330 ' +
    'L 280 350 L 240 360 L 200 355 L 160 340 L 130 310 L 110 270 ' +
    'L 100 230 L 95 190 L 100 150 L 115 110 L 140 75 Z';

  constructor(container: HTMLElement) {
    this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    this.build();
    container.appendChild(this.svg);
  }

  private build(): void {
    this.svg.setAttribute('viewBox', '0 0 460 400');
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    const s = this.svg.style;
    s.position = 'fixed';
    s.top = '50%';
    s.left = '50%';
    s.transform = 'translate(-50%, -50%)';
    s.width = '50vmin';
    s.height = '50vmin';
    s.pointerEvents = 'none';
    s.zIndex = '2';
    s.opacity = '1';
    s.transition = 'opacity 0.5s ease';

    this.path.setAttribute('d', BASilhouette.CABA_PATH);
    this.path.setAttribute('fill', 'none');
    this.path.setAttribute('stroke-width', '1.5');
    this.path.setAttribute('stroke-linejoin', 'round');

    // Label
    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', '230');
    text.setAttribute('y', '395');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-family', '"JetBrains Mono", "SF Mono", monospace');
    text.setAttribute('font-size', '10');
    text.setAttribute('letter-spacing', '2');
    text.textContent = 'BUENOS AIRES';

    this.svg.appendChild(this.path);
    this.svg.appendChild(text);
    this.applyTheme();
  }

  setTheme(theme: 'light' | 'dark'): void {
    this.theme = theme;
    this.applyTheme();
  }

  private applyTheme(): void {
    const strokeColor = this.theme === 'light'
      ? 'rgba(60, 55, 50, 0.06)'
      : 'rgba(220, 218, 215, 0.06)';
    const textColor = this.theme === 'light'
      ? 'rgba(60, 55, 50, 0.08)'
      : 'rgba(220, 218, 215, 0.08)';

    this.path.setAttribute('stroke', strokeColor);
    const text = this.svg.querySelector('text');
    if (text) text.setAttribute('fill', textColor);
  }
}

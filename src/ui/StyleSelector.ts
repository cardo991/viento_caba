import type { ParticleStyle } from '../types';

const STYLES: ParticleStyle[] = ['points', 'hexagons', 'ribbons', 'organic'];

const STYLE_LABELS: Record<ParticleStyle, string> = {
  points: 'Points',
  hexagons: 'Hexagons',
  ribbons: 'Ribbons',
  organic: 'Organic',
};

/**
 * StyleSelector — floating bottom-right UI overlay for switching particle styles.
 *
 * Creates a <div> containing 4 buttons, one per ParticleStyle.
 * Active button gets the 'active' CSS class.
 * Clicking a button fires the onChange callback with the selected style.
 * setStyle() allows programmatic selection without firing onChange.
 */
export class StyleSelector {
  private readonly wrapper: HTMLDivElement;
  private readonly buttons: Map<ParticleStyle, HTMLButtonElement> = new Map();
  private currentStyle: ParticleStyle = 'points';

  constructor(
    container: HTMLElement,
    private readonly onChange: (style: ParticleStyle) => void,
  ) {
    this.wrapper = document.createElement('div');
    this.applyWrapperStyles();
    this.buildButtons();
    container.appendChild(this.wrapper);
    this.updateActiveClass(this.currentStyle);
  }

  /** Programmatically change the active style without firing onChange. */
  setStyle(style: ParticleStyle): void {
    this.currentStyle = style;
    this.updateActiveClass(style);
  }

  // -------------------------------------------------------------------------
  // Private
  // -------------------------------------------------------------------------

  private applyWrapperStyles(): void {
    const s = this.wrapper.style;
    s.position = 'fixed';
    s.bottom = '24px';
    s.right = '24px';
    s.display = 'flex';
    s.flexDirection = 'column';
    s.gap = '6px';
    s.padding = '10px 12px';
    s.background = 'rgba(10, 10, 26, 0.72)';
    s.borderRadius = '10px';
    s.backdropFilter = 'blur(8px)';
    s.zIndex = '10';
    s.pointerEvents = 'auto';
  }

  private buildButtons(): void {
    for (const style of STYLES) {
      const btn = document.createElement('button');
      btn.dataset.style = style;
      btn.textContent = STYLE_LABELS[style];
      this.applyButtonStyles(btn);

      btn.addEventListener('click', () => {
        this.currentStyle = style;
        this.updateActiveClass(style);
        this.onChange(style);
      });

      this.buttons.set(style, btn);
      this.wrapper.appendChild(btn);
    }
  }

  private applyButtonStyles(btn: HTMLButtonElement): void {
    const s = btn.style;
    s.background = 'transparent';
    s.border = '1px solid rgba(255, 255, 255, 0.15)';
    s.borderRadius = '6px';
    s.color = 'rgba(255, 255, 255, 0.75)';
    s.cursor = 'pointer';
    s.fontSize = '12px';
    s.fontFamily = 'system-ui, sans-serif';
    s.letterSpacing = '0.04em';
    s.padding = '5px 10px';
    s.textAlign = 'left';
    s.transition = 'background 0.15s, color 0.15s';
  }

  private updateActiveClass(active: ParticleStyle): void {
    for (const [style, btn] of this.buttons) {
      if (style === active) {
        btn.classList.add('active');
        btn.style.background = 'rgba(255, 255, 255, 0.15)';
        btn.style.color = 'rgba(255, 255, 255, 1)';
        btn.style.borderColor = 'rgba(255, 255, 255, 0.5)';
      } else {
        btn.classList.remove('active');
        btn.style.background = 'transparent';
        btn.style.color = 'rgba(255, 255, 255, 0.75)';
        btn.style.borderColor = 'rgba(255, 255, 255, 0.15)';
      }
    }
  }
}

export type TextureMode = 'seda' | 'peluche' | 'agua';

interface TextureOption {
  id: TextureMode;
  label: string;
}

const OPTIONS: TextureOption[] = [
  { id: 'seda', label: 'Seda' },
  { id: 'peluche', label: 'Peluche' },
  { id: 'agua', label: 'Agua' },
];

/**
 * TextureSelector — minimal bottom-right controls.
 * Texture toggle + live weather toggle.
 */
export class TextureSelector {
  private readonly wrapper: HTMLDivElement;
  private readonly buttons: Map<TextureMode, HTMLButtonElement> = new Map();
  private liveBtn!: HTMLButtonElement;
  private current: TextureMode = 'seda';
  private theme: 'light' | 'dark' = 'light';
  private liveActive = false;

  constructor(
    container: HTMLElement,
    private readonly onChange: (mode: TextureMode) => void,
    private readonly onLiveToggle: (live: boolean) => void,
  ) {
    this.wrapper = document.createElement('div');
    this.build();
    container.appendChild(this.wrapper);
    this.updateActive(this.current);
  }

  private build(): void {
    const s = this.wrapper.style;
    s.position = 'fixed';
    s.bottom = '28px';
    s.right = '32px';
    s.display = 'flex';
    s.gap = '6px';
    s.padding = '6px 8px';
    s.background = 'rgba(245, 240, 235, 0.7)';
    s.borderRadius = '8px';
    s.backdropFilter = 'blur(8px)';
    s.zIndex = '10';
    s.pointerEvents = 'auto';

    // Texture buttons
    for (const opt of OPTIONS) {
      const btn = document.createElement('button');
      btn.textContent = opt.label;
      btn.dataset.mode = opt.id;
      this.styleBtn(btn);

      btn.addEventListener('click', () => {
        if (this.current === opt.id) return;
        this.current = opt.id;
        this.updateActive(opt.id);
        this.onChange(opt.id);
      });

      this.buttons.set(opt.id, btn);
      this.wrapper.appendChild(btn);
    }

    // Separator
    const sep = document.createElement('div');
    sep.style.width = '1px';
    sep.style.alignSelf = 'stretch';
    sep.style.margin = '2px 2px';
    sep.style.background = 'rgba(128, 128, 128, 0.2)';
    this.wrapper.appendChild(sep);

    // Live toggle
    this.liveBtn = document.createElement('button');
    this.liveBtn.textContent = 'Live';
    this.styleBtn(this.liveBtn);

    this.liveBtn.addEventListener('click', () => {
      this.liveActive = !this.liveActive;
      this.updateLiveBtn();
      this.onLiveToggle(this.liveActive);
    });

    this.wrapper.appendChild(this.liveBtn);
  }

  private styleBtn(btn: HTMLButtonElement): void {
    const bs = btn.style;
    bs.background = 'transparent';
    bs.border = '1px solid rgba(60, 55, 50, 0.12)';
    bs.borderRadius = '5px';
    bs.color = 'rgba(60, 55, 50, 0.4)';
    bs.cursor = 'pointer';
    bs.fontSize = '10px';
    bs.fontFamily = '"JetBrains Mono", "SF Mono", "Fira Code", monospace';
    bs.letterSpacing = '0.5px';
    bs.padding = '4px 10px';
    bs.textTransform = 'uppercase';
    bs.transition = 'all 0.2s ease';
  }

  setTheme(theme: 'light' | 'dark'): void {
    this.theme = theme;
    this.wrapper.style.background = theme === 'light'
      ? 'rgba(245, 240, 235, 0.7)'
      : 'rgba(20, 20, 25, 0.6)';
    this.updateActive(this.current);
    this.updateLiveBtn();
  }

  private updateLiveBtn(): void {
    const light = this.theme === 'light';
    if (this.liveActive) {
      this.liveBtn.style.background = light ? 'rgba(80, 180, 100, 0.12)' : 'rgba(100, 200, 130, 0.15)';
      this.liveBtn.style.color = light ? 'rgba(60, 150, 80, 0.8)' : 'rgba(100, 200, 130, 0.85)';
      this.liveBtn.style.borderColor = light ? 'rgba(60, 150, 80, 0.3)' : 'rgba(100, 200, 130, 0.35)';
    } else {
      this.liveBtn.style.background = 'transparent';
      this.liveBtn.style.color = light ? 'rgba(60, 55, 50, 0.3)' : 'rgba(220, 218, 215, 0.35)';
      this.liveBtn.style.borderColor = light ? 'rgba(60, 55, 50, 0.1)' : 'rgba(220, 218, 215, 0.15)';
    }
  }

  private updateActive(active: TextureMode): void {
    const light = this.theme === 'light';
    for (const [id, btn] of this.buttons) {
      if (id === active) {
        btn.style.background = light ? 'rgba(60, 55, 50, 0.08)' : 'rgba(220, 218, 215, 0.12)';
        btn.style.color = light ? 'rgba(60, 55, 50, 0.7)' : 'rgba(220, 218, 215, 0.8)';
        btn.style.borderColor = light ? 'rgba(60, 55, 50, 0.25)' : 'rgba(220, 218, 215, 0.3)';
      } else {
        btn.style.background = 'transparent';
        btn.style.color = light ? 'rgba(60, 55, 50, 0.3)' : 'rgba(220, 218, 215, 0.35)';
        btn.style.borderColor = light ? 'rgba(60, 55, 50, 0.1)' : 'rgba(220, 218, 215, 0.15)';
      }
    }
  }
}

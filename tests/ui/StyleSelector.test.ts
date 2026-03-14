import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { StyleSelector } from '../../src/ui/StyleSelector';
import type { ParticleStyle } from '../../src/types';

describe('StyleSelector', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
  });

  it('creates a container div with 4 style buttons', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBe(4);

    // Verify all 4 style names are represented
    const labels = Array.from(buttons).map((b) => b.dataset.style);
    expect(labels).toContain('points');
    expect(labels).toContain('hexagons');
    expect(labels).toContain('ribbons');
    expect(labels).toContain('organic');
  });

  it('clicking a style button fires onChange with the correct style string', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    const buttons = container.querySelectorAll('button');
    const hexagonBtn = Array.from(buttons).find((b) => b.dataset.style === 'hexagons')!;

    hexagonBtn.click();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('hexagons');
  });

  it('clicking each style button fires onChange with the correct style', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    const styles: ParticleStyle[] = ['points', 'hexagons', 'ribbons', 'organic'];
    const buttons = container.querySelectorAll('button');

    for (const style of styles) {
      const btn = Array.from(buttons).find((b) => b.dataset.style === style)!;
      btn.click();
      expect(onChange).toHaveBeenLastCalledWith(style);
    }

    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('active button indicator changes when a different style is selected', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    // Initially 'points' is active
    const buttons = container.querySelectorAll('button');
    const pointsBtn = Array.from(buttons).find((b) => b.dataset.style === 'points')!;
    const ribbonsBtn = Array.from(buttons).find((b) => b.dataset.style === 'ribbons')!;

    expect(pointsBtn.classList.contains('active')).toBe(true);
    expect(ribbonsBtn.classList.contains('active')).toBe(false);

    // Click ribbons
    ribbonsBtn.click();

    expect(pointsBtn.classList.contains('active')).toBe(false);
    expect(ribbonsBtn.classList.contains('active')).toBe(true);
  });

  it('default active style is "points"', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    const buttons = container.querySelectorAll('button');
    const pointsBtn = Array.from(buttons).find((b) => b.dataset.style === 'points')!;

    expect(pointsBtn.classList.contains('active')).toBe(true);
  });

  it('setStyle() programmatically updates active button without firing onChange', () => {
    const onChange = vi.fn();
    const selector = new StyleSelector(container, onChange);

    selector.setStyle('organic');

    const buttons = container.querySelectorAll('button');
    const organicBtn = Array.from(buttons).find((b) => b.dataset.style === 'organic')!;

    expect(organicBtn.classList.contains('active')).toBe(true);
    // Programmatic update should NOT fire onChange
    expect(onChange).not.toHaveBeenCalled();
  });
});

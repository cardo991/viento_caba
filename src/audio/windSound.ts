/**
 * WindSound — procedural wind audio using Web Audio API.
 *
 * Generates wind-like sound by filtering white noise through a bandpass
 * filter. Speed controls volume and filter frequency — stronger wind
 * sounds louder and higher-pitched.
 */
export class WindSound {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private running = false;
  private targetGain = 0;
  private targetFreq = 300;

  /** Must be called from a user gesture (click) to satisfy autoplay policy */
  start(): void {
    if (this.running) return;

    this.ctx = new AudioContext();
    this.running = true;

    // Create noise buffer (2 seconds, looped)
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    const buffer = this.ctx.createBuffer(1, len, sr);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Source
    this.sourceNode = this.ctx.createBufferSource();
    this.sourceNode.buffer = buffer;
    this.sourceNode.loop = true;

    // Bandpass filter — shapes noise into wind
    this.filterNode = this.ctx.createBiquadFilter();
    this.filterNode.type = 'bandpass';
    this.filterNode.frequency.value = 300;
    this.filterNode.Q.value = 0.5;

    // Gain
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0;

    // Connect: source → filter → gain → output
    this.sourceNode.connect(this.filterNode);
    this.filterNode.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);
    this.sourceNode.start();

    // Start smooth update loop
    this.smoothUpdate();
  }

  stop(): void {
    this.running = false;
    if (this.sourceNode) {
      this.sourceNode.stop();
      this.sourceNode.disconnect();
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }

  /** Update wind intensity. speed in km/h, 0-50 range */
  setWind(speedKmh: number): void {
    // Map speed to gain: 0 km/h → 0, 50 km/h → 0.15 (subtle)
    this.targetGain = Math.min(0.15, (speedKmh / 50) * 0.15);
    // Map speed to filter freq: calm → 200Hz (low rumble), strong → 600Hz (whistle)
    this.targetFreq = 200 + (speedKmh / 50) * 400;
  }

  private smoothUpdate(): void {
    if (!this.running || !this.gainNode || !this.filterNode || !this.ctx) return;

    // Smooth interpolation
    const t = this.ctx.currentTime;
    this.gainNode.gain.setTargetAtTime(this.targetGain, t, 0.5);
    this.filterNode.frequency.setTargetAtTime(this.targetFreq, t, 0.5);

    setTimeout(() => this.smoothUpdate(), 200);
  }
}

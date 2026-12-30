/** A sound card for tests: it makes no sound, but its clock and its faders can be read. */
interface Automation {
  kind: 'set' | 'ramp' | 'target';
  value: number;
  time: number;
  constant?: number;
}

export class FakeParam {
  private readonly context: FakeContext;
  private events: Automation[];

  constructor(context: FakeContext, initial: number) {
    this.context = context;
    this.events = [{ kind: 'set', value: initial, time: 0 }];
  }

  private add(event: Automation): this {
    this.events.push(event);
    return this;
  }

  setValueAtTime = (value: number, time: number) => this.add({ kind: 'set', value, time });
  linearRampToValueAtTime = (value: number, time: number) => this.add({ kind: 'ramp', value, time });
  exponentialRampToValueAtTime = (value: number, time: number) => this.add({ kind: 'ramp', value, time });
  setTargetAtTime = (value: number, time: number, constant: number) => this.add({ kind: 'target', value, time, constant });

  cancelScheduledValues(time: number): this {
    this.events = this.events.filter((event) => event.time < time || event.time === 0);
    return this;
  }

  get value(): number {
    const now = this.context.currentTime;
    let value = this.events[0].value;
    let from = 0;
    for (const event of this.events) {
      if (event.kind === 'ramp') {
        if (now < event.time) return value + ((event.value - value) * (now - from)) / (event.time - from);
        value = event.value;
      } else {
        if (now < event.time) return value;
        value = event.kind === 'set' ? event.value : event.value + (value - event.value) * Math.exp(-(now - event.time) / event.constant!);
      }
      from = event.time;
    }
    return value;
  }

  set value(value: number) {
    this.setValueAtTime(value, this.context.currentTime);
  }
}

export class FakeNode {
  readonly targets: FakeNode[] = [];
  readonly gain: FakeParam;
  [name: string]: unknown;

  constructor(context: FakeContext, initialGain = 1) {
    this.gain = new FakeParam(context, initialGain);
    for (const name of ['frequency', 'detune', 'Q', 'pan', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release']) {
      this[name] = new FakeParam(context, 0);
    }
  }

  connect(target: FakeNode): FakeNode {
    this.targets.push(target);
    return target;
  }

  disconnect(): void {
    this.targets.length = 0;
  }

  start(): void {}
  stop(): void {}
  setPeriodicWave(): void {}
  getFloatTimeDomainData(samples: Float32Array): void {
    samples.fill(0);
  }
}

export class FakeContext {
  static opened: FakeContext[] = [];
  currentTime = 0;
  sampleRate = 8000;
  state: 'running' | 'suspended' | 'closed' = 'running';
  /** Oscillators and noise players created so far. */
  sources = 0;
  readonly gains: FakeNode[] = [];
  readonly destination = new FakeNode(this);

  constructor() {
    FakeContext.opened.push(this);
  }

  private readonly node = () => new FakeNode(this);
  private readonly source = () => {
    this.sources += 1;
    return new FakeNode(this);
  };

  createGain = () => {
    const node = new FakeNode(this);
    this.gains.push(node);
    return node;
  };
  createOscillator = this.source;
  createBufferSource = this.source;
  createAnalyser = this.node;
  createBiquadFilter = this.node;
  createDelay = this.node;
  createDynamicsCompressor = this.node;
  createStereoPanner = this.node;
  createWaveShaper = this.node;
  createPeriodicWave = () => ({});
  createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });

  resume = async () => {
    this.state = 'running';
  };
  suspend = async () => {
    this.state = 'suspended';
  };
  close = async () => {
    this.state = 'closed';
  };
}

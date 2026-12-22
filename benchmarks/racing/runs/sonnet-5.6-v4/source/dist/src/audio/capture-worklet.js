// Collects what reaches the speakers, for the verification recording.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.left = new Float32Array(4096);
    this.right = new Float32Array(4096);
    this.n = 0;
    this.running = true;
    this.port.onmessage = () => {
      this.flush();
      this.port.postMessage({ done: true });
      this.running = false;
    };
  }

  flush() {
    if (!this.n) return;
    this.port.postMessage({ left: this.left.slice(0, this.n), right: this.right.slice(0, this.n) });
    this.n = 0;
  }

  process(inputs) {
    const [l, r = l] = inputs[0];
    const size = l ? l.length : 128;
    for (let i = 0; i < size; i++) {
      this.left[this.n] = l ? l[i] : 0;
      this.right[this.n] = r ? r[i] : 0;
      if (++this.n === this.left.length) this.flush();
    }
    return this.running;
  }
}

registerProcessor('capture', Capture);

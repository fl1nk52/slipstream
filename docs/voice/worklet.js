// passes the microphone to the page in blocks of 1024 samples
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process(inp) {
    const c = inp[0] && inp[0][0]; if (!c) return true;
    for (let i = 0; i < c.length; i++) { this.b[this.n++] = c[i]; if (this.n === 1024) { this.port.postMessage(this.b.slice()); this.n = 0; } }
    return true;
  }
});

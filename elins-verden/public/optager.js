// Optageren (AudioWorklet): sender rå lyd videre i klumper sammen med nummeret på klumpens første sample.
class Optager extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(512); this.n = 0; this.at = 0; }
  process(inputs) {
    const x = inputs[0] && inputs[0][0];
    if (!this.n) this.at = currentFrame;
    if (x) this.buf.set(x, this.n); else this.buf.fill(0, this.n, this.n + 128);
    this.n += 128;
    if (this.n >= 512) { const b = this.buf; this.port.postMessage([this.at, b], [b.buffer]); this.buf = new Float32Array(512); this.n = 0; }
    return true;
  }
}
registerProcessor('optager', Optager);

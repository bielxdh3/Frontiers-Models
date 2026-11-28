class PCMCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input?.length) {
      const frames = input[0].length;
      const channels = Array.from({ length: Math.max(1, input.length) }, (_, index) => new Float32Array(input[index] || input[0]));
      this.port.postMessage({ frames, channels }, channels.map(channel => channel.buffer));
    }
    return true;
  }
}

registerProcessor('pcm-capture-processor', PCMCaptureProcessor);

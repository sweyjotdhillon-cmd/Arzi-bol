// Static AudioWorklet processor served from 'self' so CSP script-src does not
// require 'unsafe-inline' or blob: worker URLs (Findings B8-1, A3-1).
class ArziPcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      this.port.postMessage(new Float32Array(input[0]));
    }
    return true;
  }
}

registerProcessor('arzi-pcm-capture-processor', ArziPcmCaptureProcessor);

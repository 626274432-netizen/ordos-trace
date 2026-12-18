class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const data=inputs[0]?.[0]
    if (data) this.port.postMessage(data)
    return true
  }
}
registerProcessor("grass-capture", Capture)

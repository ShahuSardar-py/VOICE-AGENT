/**
 * AudioPlayer — gapless PCM Float32 playback via Web Audio API.
 *
 * Usage:
 *   const player = new AudioPlayer(22050);
 *   player.onFinished = () => console.log('done');
 *   player.push(arrayBuffer);   // raw PCM f32le bytes
 *   player.markDone();          // signals no more chunks incoming
 *   player.stop();              // abort everything
 */
export default class AudioPlayer {
  constructor(sampleRate = 22050) {
    this.sampleRate = sampleRate;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate });
    this.nextTime = 0;
    this.activeSources = 0;
    this.doneSending = false;
    this.onFinished = null;
    this.stopped = false;
  }

  push(arrayBuffer) {
    if (this.stopped) return;

    const float32 = new Float32Array(arrayBuffer);
    if (float32.length === 0) return;

    const audioBuffer = this.ctx.createBuffer(1, float32.length, this.sampleRate);
    audioBuffer.getChannelData(0).set(float32);

    const source = this.ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.ctx.destination);

    const startAt = Math.max(this.ctx.currentTime, this.nextTime);
    source.start(startAt);
    this.nextTime = startAt + audioBuffer.duration;
    this.activeSources++;

    source.onended = () => {
      this.activeSources--;
      if (this.doneSending && this.activeSources === 0 && this.onFinished) {
        this.onFinished();
      }
    };
  }

  markDone() {
    this.doneSending = true;
    // If no sources are active (e.g. empty stream), fire immediately
    if (this.activeSources === 0 && this.onFinished) {
      this.onFinished();
    }
  }

  stop() {
    this.stopped = true;
    try { this.ctx.close(); } catch (_) {}
    this.activeSources = 0;
    this.doneSending = false;
    this.nextTime = 0;
    this.onFinished = null;
  }
}

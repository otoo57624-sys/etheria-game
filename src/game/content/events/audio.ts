/* A tiny WebAudio atmosphere engine. Nothing starts without an explicit user gesture. */

let context: AudioContext | null = null;
let master: GainNode | null = null;
let pad: { osc: OscillatorNode[]; gain: GainNode; lfo: OscillatorNode } | null = null;
let ambientOn = false;

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) {
    context = new Ctor();
    master = context.createGain();
    master.gain.value = 0.3;
    master.connect(context.destination);
  }
  if (context.state === "suspended") void context.resume();
  return context;
}

export function setAudioVolume(volume: number) {
  if (master && context) master.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)) * 0.5, context.currentTime, 0.15);
}

export function playSfx(kind: "click" | "advance" | "choice" | "achievement" | "save", volume = 0.35) {
  const ctx = ensureContext();
  if (!ctx || !master) return;
  const output = master;
  setAudioVolume(volume);
  const now = ctx.currentTime;
  const tones: Record<string, number[]> = {
    click: [392],
    advance: [220, 293.66, 349.23],
    choice: [293.66, 392],
    achievement: [523.25, 659.25, 783.99],
    save: [261.63],
  };
  const frequencies = tones[kind] ?? [330];
  frequencies.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const start = now + index * 0.11;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.08, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
    osc.connect(gain);
    gain.connect(output);
    osc.start(start);
    osc.stop(start + 0.6);
  });
}

export function startAmbience(volume = 0.35) {
  const ctx = ensureContext();
  if (!ctx || !master || ambientOn) return;
  const output = master;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  gain.connect(output);
  const frequencies = [110, 164.81, 196, 246.94];
  const osc = frequencies.map((freq, index) => {
    const node = ctx.createOscillator();
    node.type = index % 2 === 0 ? "sine" : "triangle";
    node.frequency.value = freq;
    node.detune.value = index * 3 - 5;
    node.connect(gain);
    node.start();
    return node;
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.055;
  lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  lfo.start();
  pad = { osc, gain, lfo };
  ambientOn = true;
  setAudioVolume(volume);
}

export function stopAmbience() {
  if (!pad) return;
  pad.osc.forEach((osc) => osc.stop());
  pad.lfo.stop();
  pad.gain.disconnect();
  pad = null;
  ambientOn = false;
}

export function isAmbiencePlaying() {
  return ambientOn;
}

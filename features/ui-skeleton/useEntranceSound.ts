import { useCallback, useEffect, useRef, useState } from 'react';

const cues = ['key-turn', 'heavy-wood-door'] as const;
type Cue = typeof cues[number];

export function useEntranceSound() {
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const clips = useRef(new Map<Cue, AudioBuffer>());
  const playing = useRef<AudioBufferSourceNode[]>([]);

  useEffect(() => {
    if (!window.AudioContext) return;
    const audio = new AudioContext();
    context.current = audio;
    const master = audio.createGain();
    gain.current = master;
    master.connect(audio.destination);
    const abort = new AbortController();
    for (const cue of cues) {
      fetch('/assets/entrance/' + cue + '.wav', { signal: abort.signal })
        .then(r => { if (!r.ok) throw Error(); return r.arrayBuffer(); })
        .then(bytes => audio.decodeAudioData(bytes))
        .then(buffer => { if (!abort.signal.aborted) clips.current.set(cue, buffer); })
        .catch(() => {});
    }
    return () => { abort.abort(); clips.current.clear(); context.current = null; void audio.close(); };
  }, []);
  useEffect(() => {
    if (gain.current) gain.current.gain.value = muted ? 0 : volume;
  }, [muted, volume]);

  const stop = useCallback(() => {
    for (const source of playing.current) source.stop();
    playing.current = [];
  }, []);
  function play(cue: Cue, delay = 0) {
    const audio = context.current;
    const buffer = clips.current.get(cue);
    if (!audio || !buffer || !gain.current) return;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(gain.current);
    source.start(audio.currentTime + delay);
    playing.current.push(source);
  }
  function start(full: boolean) {
    stop();
    if (!full) return;
    void context.current?.resume().catch(() => {});
    play('key-turn', 0.4);
    play('heavy-wood-door', 0.7);
  }
  return { muted, volume, setMuted, setVolume, start, stop };
}

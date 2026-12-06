import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEffects, type SoundCue, type SoundEffect } from './sound-effects';

export type RoomSound = 'drawer-open' | 'drawer-history-open' | 'drawer-close' | 'book-page-turn';
const recordings = new Set(Object.values(soundEffects).map(effect => effect.url));

export function useEntranceSound() {
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const clips = useRef(new Map<string, AudioBuffer>());
  const gateVoices = useRef(new Set<AudioBufferSourceNode>());
  const voicesByChannel = useRef(new Map<string, AudioBufferSourceNode>());

  useEffect(() => {
    if (!window.AudioContext) return;
    const audio = new AudioContext();
    context.current = audio;
    const master = audio.createGain();
    gain.current = master;
    master.connect(audio.destination);
    const abort = new AbortController();
    function unlock(event: Event) {
      if (event.isTrusted && audio.state === 'suspended') void audio.resume().catch(() => {});
    }
    window.addEventListener('click', unlock, true);
    window.addEventListener('keydown', unlock, true);
    for (const url of recordings) {
      fetch(url, { signal: abort.signal })
        .then(r => { if (!r.ok) throw Error(); return r.arrayBuffer(); })
        .then(bytes => audio.decodeAudioData(bytes))
        .then(buffer => { if (!abort.signal.aborted) clips.current.set(url, buffer); })
        .catch(() => {});
    }
    return () => {
      abort.abort();
      window.removeEventListener('click', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      clips.current.clear();
      gateVoices.current.clear();
      voicesByChannel.current.clear();
      context.current = null;
      gain.current = null;
      void audio.close().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (gain.current) gain.current.gain.value = muted ? 0 : volume;
  }, [muted, volume]);

  const stop = useCallback(() => {
    for (const source of gateVoices.current) source.stop();
    gateVoices.current.clear();
  }, []);
  const stopRoomSound = useCallback(() => {
    voicesByChannel.current.get('room')?.stop();
    voicesByChannel.current.delete('room');
  }, []);
  const play = useCallback((cue: SoundCue, delay = 0, channel?: string) => {
    const audio = context.current;
    const { url, offset = 0, duration }: SoundEffect = soundEffects[cue];
    const buffer = clips.current.get(url);
    if (!audio || !buffer || !gain.current) return;
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
    if (channel) voicesByChannel.current.get(channel)?.stop();
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(gain.current);
    source.onended = () => {
      if (channel && voicesByChannel.current.get(channel) === source) voicesByChannel.current.delete(channel);
      gateVoices.current.delete(source);
      source.disconnect();
    };
    source.start(audio.currentTime + delay, offset, duration);
    if (channel) voicesByChannel.current.set(channel, source);
    else gateVoices.current.add(source);
  }, []);
  const playRoomSound = useCallback((cue: RoomSound) => {
    play(cue, 0, 'room');
  }, [play]);
  const playSound = useCallback((cue: SoundCue) => {
    const effect: SoundEffect = soundEffects[cue];
    play(cue, 0, effect.channel ?? cue);
  }, [play]);
  function start(full: boolean) {
    stop();
    if (!full) return;
    play('key-turn', 0.4);
    play('heavy-wood-door', 0.7);
  }
  return { muted, volume, setMuted, setVolume, start, stop, playSound, playRoomSound, stopRoomSound };
}

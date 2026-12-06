export function mountGameMusic(audio: HTMLAudioElement, gestures: EventTarget) {
  audio.loop = true;
  audio.preload = 'auto';
  audio.src = '/assets/music/' + encodeURIComponent('开庭.mp3');

  function unlockAudio() {
    if (audio.muted || !audio.paused) return;
    if (audio.error) audio.load();
    // Call play in the gesture so a denial can be retried on the next one.
    void audio.play().catch(() => {});
  }

  function unlockFromGesture(event: Event) {
    if (event.isTrusted) unlockAudio();
  }

  gestures.addEventListener('click', unlockFromGesture, true);
  gestures.addEventListener('keydown', unlockFromGesture, true);

  return {
    unlockAudio,
    dispose() {
      gestures.removeEventListener('click', unlockFromGesture, true);
      gestures.removeEventListener('keydown', unlockFromGesture, true);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },
  };
}

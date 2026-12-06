import assert from 'node:assert/strict';
import test from 'node:test';
import { mountGameMusic } from '../features/ui-skeleton/game-music.ts';

class Player {
  paused = true;
  muted = false;
  attempts = 0;

  play() {
    this.attempts++;
    if (this.blocked) return Promise.reject(new DOMException('Blocked', 'NotAllowedError'));
    this.paused = false;
    return Promise.resolve();
  }

  pause() { this.paused = true; }

  removeAttribute() { this.src = ''; }

  load() { this.error = null; }
}

test('one game-wide track loops and additional gestures preserve the playing instance', () => {
  const player = new Player();
  const window = new EventTarget();
  const music = mountGameMusic(player, window);
  assert.equal(decodeURIComponent(player.src), '/assets/music/开庭.mp3');
  assert.equal(player.loop, true);
  assert.equal(player.attempts, 0);
  window.dispatchEvent(new Event('click'));
  assert.equal(player.attempts, 0);
  music.unlockAudio();
  assert.equal(player.attempts, 1);
  player.currentTime = 17;
  music.unlockAudio();
  assert.equal(player.attempts, 1);
  assert.equal(player.currentTime, 17);
  music.dispose();
  assert.equal(player.paused, true);
  assert.equal(player.src, '');
});

test('blocked playback retries synchronously on the next gesture and honors mute', async () => {
  const player = new Player();
  const music = mountGameMusic(player, new EventTarget());
  player.blocked = true;
  music.unlockAudio();
  assert.equal(player.attempts, 1);
  await Promise.resolve();
  player.blocked = false;
  player.muted = true;
  music.unlockAudio();
  assert.equal(player.attempts, 1);
  player.muted = false;
  music.unlockAudio();
  assert.equal(player.attempts, 2);
  assert.equal(player.paused, false);
  player.pause();
  music.unlockAudio();
  assert.equal(player.attempts, 3);
  music.dispose();
});

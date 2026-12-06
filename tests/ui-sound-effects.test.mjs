import assert from 'node:assert/strict';
import test from 'node:test';
import { soundEffects, soundForSceneChange } from '../features/ui-skeleton/sound-effects.ts';

test('each hall portal plays the open cue on entry and the close cue on return', () => {
  for (const destination of ['stance', 'court', 'investigation', 'evidence-room', 'verdict']) {
    assert.equal(soundForSceneChange('hub', destination), 'portal-open');
    assert.equal(soundForSceneChange(destination, 'hub'), 'portal-close');
  }
  assert.equal(soundForSceneChange('deepening', 'hub'), 'portal-close');
  assert.equal(soundForSceneChange('entrance', 'hub'), undefined);
  assert.equal(soundForSceneChange('investigation', 'evidence-room'), undefined);
});

test('the gavel marks formal opening and the book marks presentation of the verdict', () => {
  assert.equal(soundForSceneChange('stance', 'court'), 'gavel');
  assert.equal(soundForSceneChange('court', 'verdict'), 'book-page-turn');
  assert.equal(soundForSceneChange('deepening', 'court'), undefined);
  assert.equal(soundForSceneChange('court', 'court'), undefined);
});

test('the open cue ends before the first closing sound at two seconds', () => {
  const open = soundEffects['portal-open'];
  const close = soundEffects['portal-close'];
  assert.equal(open.url, close.url);
  assert.ok(open.offset + open.duration < 2);
  assert.ok(open.offset + open.duration < close.offset);
  assert.equal(open.channel, close.channel);
  assert.ok(soundEffects['court-button'].duration < 0.4);
});

test('the investigation cue contains three distinct footsteps from the clearer passage', () => {
  const { offset, duration } = soundEffects.footsteps;
  assert.ok(offset >= 6.3 && offset < 6.37);
  assert.ok(offset + duration > 7.66 && offset + duration < 7.86);
});

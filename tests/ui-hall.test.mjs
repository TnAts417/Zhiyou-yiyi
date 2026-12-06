import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hallGeometry, hallEntrances, hallLightMask, HALL_SIZE } from '../features/ui-skeleton/hall-scene.ts';

test('Hall cover keeps architecture and background aligned without blank edges', () => {
  for (const [w,h] of [[1920,1012],[1864,854],[1889,872],[1440,932],[1280,732],[390,780],[844,326]]) {
    const g = hallGeometry(w,h);
    // Floating point cover arithmetic may differ by sub-pixel rounding (< 1e-8 px).
    assert.ok(g.dx <= 1e-8 && g.dy <= 1e-8);
    assert.ok(g.width >= w-1e-8 && g.height >= h-1e-8);
    assert.ok(Math.abs(g.width/g.height - HALL_SIZE.width/HALL_SIZE.height) < 1e-10);
    if (!g.compact) {
      for (const door of hallEntrances) {
        const x=g.dx+door.anchor*g.width;
        assert.ok(x>=g.plaqueWidth/2+16-1e-8 && x<=w-g.plaqueWidth/2-16+1e-8);
        assert.ok(g.anchorY+g.plaqueHeight/2<=h-74);
      }
    }
  }
});
test('Enlarged plaques keep original building anchors and use continuous world-space exposure masks', () => {
  assert.deepEqual(hallEntrances.map(e=>e.anchor),[.17,.50,.84]);
  const g=hallGeometry(1920,1012);
  assert.equal(g.plaqueWidth,380);assert.equal(g.plaqueHeight,116);
  for(const door of hallEntrances){
    assert.match(hallLightMask(door.light),/^radial-gradient\(ellipse /);
    assert.match(hallLightMask(door.light),/transparent 100%/);
    assert.ok(door.light[2]>.2 && door.light[3]>.35,'soft exposure covers the functional architecture');
  }
});
test('Clipped side entrances and landscape floor use reachable list fallback', () => {
  assert.equal(hallGeometry(390,780).compact,true);
  assert.equal(hallGeometry(844,326).compact,true);
  assert.equal(hallGeometry(1440,932).compact,false);
  assert.equal(hallGeometry(1920,1012).compact,false);
});

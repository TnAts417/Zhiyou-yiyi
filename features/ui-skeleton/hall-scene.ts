export const HALL_SIZE = { width: 1672, height: 941 };
export const hallEntrances = [
  { screen: 'investigation', title: '调查取证', icon: 'search', x: .10, y: .45, width: .11, height: .34, anchor: .17, light: [.16,.63,.22,.40], outline: '0,18 23,3 73,0 100,12 100,100 0,100' },
  { screen: 'court', title: '法庭', icon: 'gavel', x: .43, y: .438, width: .14, height: .325, anchor: .50, light: [.50,.55,.26,.49], outline: '0,0 100,0 100,100 0,100' },
  { screen: 'evidence-room', title: '证物管理室', icon: 'folder', x: .787, y: .49, width: .112, height: .312, anchor: .84, light: [.85,.64,.22,.40], outline: '0,13 25,0 78,0 100,17 100,100 0,100' },
] as const;

/** Background and interactive architecture use the exact same centered cover transform. */
export function hallGeometry(width: number, height: number) {
  const scale = Math.max(width / HALL_SIZE.width, height / HALL_SIZE.height);
  const worldWidth = HALL_SIZE.width * scale, worldHeight = HALL_SIZE.height * scale;
  const dx = (width - worldWidth) / 2, dy = (height - worldHeight) / 2;
  const rawAnchorY = dy + .84 * worldHeight;
  // Reserve the footer's real guidance line and bottom safety, including the taller court status plaque.
  const availableWidth = 2 * Math.min(dx + .17 * worldWidth, width - (dx + .84 * worldWidth)) - 32;
  const plaqueWidth = Math.max(244, Math.min(380, width * .20, availableWidth));
  const plaqueHeight = Math.min(116, Math.max(100, width * .065));
  const halfWidth = plaqueWidth / 2;
  const anchorY = Math.min(rawAnchorY, height - plaqueHeight / 2 - 74);
  const compact = width < 700 || dx + .17 * worldWidth < halfWidth + 15.5 || dx + .84 * worldWidth > width - halfWidth - 15.5 || rawAnchorY > height - 62;
  return { scale, width: worldWidth, height: worldHeight, dx, dy, compact, anchorY, plaqueWidth, plaqueHeight };
}

export function hallLightMask(light: readonly number[]) {
  const [x,y,rx,ry] = light;
  return `radial-gradient(ellipse ${rx*100}% ${ry*100}% at ${x*100}% ${y*100}%,#000 0%,rgba(0,0,0,.9) 28%,rgba(0,0,0,.35) 64%,transparent 100%)`;
}

// A scene is a small picture put together from single pictures. Used by the sentence module.
//
// SCENE = { bg, p: [ [code, x, y, size, opts?], ... ] }
//   code  file name in img/ without .webp
//   x, y  centre of the picture in % of the scene (0,0 is top left; the scene is square)
//   size  width in % of the scene
//   opts  { f:1 mirror, r:degrees, o:opacity 0..1 }
// Later items are drawn on top, so "behind" is an item that comes before.
export const BACKDROPS = {
  // sky/wall, floor, height of the floor line in %
  dag:   ['#bfe3ee', '#a9c977', 72],
  aften: ['#f6b79a', '#8d5f78', 72],
  nat:   ['#33304f', '#211d38', 74],
  rum:   ['#f3dcc8', '#d3a27f', 70],
  vand:  ['#cdeaf0', '#5fa9c4', 58],
  strand:['#c6e8f2', '#f0d49a', 62],
  sne:   ['#cfe0ec', '#f7fafc', 66],
  vej:   ['#cfe6ea', '#8b8791', 70],
  tom:   ['#fff4e8', '#fff4e8', 100],
};

export function renderScene(scene, base = './img/') {
  const [sky, floor, line] = BACKDROPS[scene.bg] || BACKDROPS.tom;
  const el = document.createElement('div');
  el.className = 'scene';
  el.style.cssText = `position:relative;width:100%;aspect-ratio:1;overflow:hidden;background:linear-gradient(${sky} ${line}%, ${floor} ${line}%)`;
  for (const [code, x, y, size, o = {}] of scene.p) {
    const im = new Image();
    im.src = `${base}${code}.webp`; im.alt = ''; im.draggable = false;
    im.style.cssText = `position:absolute;left:${x - size / 2}%;top:${y}%;width:${size}%;transform:translateY(-50%)${o.f ? ' scaleX(-1)' : ''}${o.r ? ` rotate(${o.r}deg)` : ''};${o.o ? `opacity:${o.o};` : ''}pointer-events:none`;
    el.append(im);
  }
  return el;
}

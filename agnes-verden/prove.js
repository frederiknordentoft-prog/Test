import * as K from '/src/kage/kunst.ts';
const at = (g, x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore(); };
export function kage(g) {
  const F = ['rund','hjerte','blomst','firkant','stjerne'], M = ['prikker','hjerter','stjerner','striber','zigzag'];
  F.forEach((f, i) => at(g, 170 + i * 315, 260, 0.62, () => { K.fad(g); g.translate(0,-22); K.kage(g, { form: f, lag: [['#f7cf93','#ff8fa8','#f7cf93'],['#8a5a3b','#a9714b'],['#ff8fba','#ffcb3a','#7fd0f7'],['#f7cf93','#8fd08f'],['#f7cf93','#fff']][i], creme: ['#fff6e6','#ffd0df','#c9b8f2','#cdeef7','#fff0c8'][i], glasur: ['#ff8fba','#ff6258','#8f7ae8','#5fc4ee','#ffcb3a'][i], moenster: M[i], pynt: ['#ffcb3a','#ff6fa8','#ffcb3a','#ff6258','#3f9cf0'][i], bar: i === 1 }); }));
  for (let k = 0; k < 6; k++) at(g, 150 + k * 262, 520, 0.55, () => { K.fad(g); g.translate(0,-22); K.kage(g, { form: F[k % 5], lag: ['#f7cf93','#ff8fa8','#f7cf93'], creme: '#fff6e6', glasur: '#ff8fba', moenster: 'hjerter', pynt: '#9b6bdf' }, 8, k); });
  for (let k = 7; k > 0; k--) at(g, 130 + (7 - k) * 225, 760, 0.46, () => { K.fad(g); g.translate(0,-22); K.kage(g, { form: F[k % 5], lag: ['#8a5a3b','#ff8fa8','#ffcb3a'], creme: '#fff6e6', glasur: '#7fd0f7', moenster: 'hjerter', pynt: '#9b6bdf' }, k, 5); });
  K.PYNT.concat(['lys']).forEach((p, i) => at(g, 60 + i * 80, 890, 1.2, () => K.pynt(g, p, i)));
  at(g, 760, 890, 1, () => K.stykke(g, { form: 'rund', lag: ['#8a5a3b','#ff8fa8','#ffcb3a'], glasur: '#7fd0f7', pynt: '#9b6bdf' }));
  [3, 5, 7, 10].forEach((n, i) => at(g, 90 + i * 150, 1000, 1, () => K.talkort(g, n))); [1, 4, 8, 10].forEach((n, i) => at(g, 680 + i * 95, 1000, 1, () => K.talkiks(g, n)));
  at(g, 1130, 1060, 1, () => K.klokke(g, 0, 0)); at(g, 1300, 1050, 1, () => K.tallerken(g)); at(g, 1300, 960, 1, () => K.laag(g)); at(g, 1480, 900, 0.8, () => { K.kasse(g, false); g.translate(0, 80); K.kasse(g, true); });
}
import * as GG from '/src/kage/gaester.ts';
export function gaester(g) { GG.GAESTER.forEach((k, i) => at(g, 110 + (i % 7) * 220, 260 + Math.floor(i / 7) * 300, 1, () => { GG.gaest(g, 'x' + i, k, { t: 1 }); g.fillStyle = 'red'; g.fillRect(-4, -GG.mundhoejde(k) - 2, 8, 4); g.fillRect(-60, -200, 120, 1); })); }

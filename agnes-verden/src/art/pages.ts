import { circle, oval, path, box, poly } from './kit';
/** Malebog. Områder i z-orden (senere ligger øverst), i et felt på 700 × 560 med origo i midten. */
export interface Page { id: string; parts: Path2D[]; ink: Path2D[] }
const P = path;
const petals = (cx: number, cy: number, n: number, d: number, r: number) => Array.from({ length: n }, (_, i) => circle(cx + Math.cos((i / n) * 6.283) * d, cy + Math.sin((i / n) * 6.283) * d, r));
export const PAGES: Page[] = [
  { id: 'fisk', parts: [
    P((p) => { p.moveTo(150, 0); p.lineTo(300, -120); p.quadraticCurveTo(250, 0, 300, 120); p.closePath(); }), P((p) => { p.moveTo(-60, -130); p.quadraticCurveTo(0, -240, 110, -190); p.quadraticCurveTo(80, -140, 90, -100); p.closePath(); }), P((p) => { p.moveTo(-40, 130); p.quadraticCurveTo(0, 220, 90, 190); p.quadraticCurveTo(70, 150, 80, 100); p.closePath(); }),
    oval(-40, 0, 220, 145), P((p) => { p.moveTo(-130, -112); p.quadraticCurveTo(-60, 0, -130, 112); p.bezierCurveTo(-300, 60, -300, -60, -130, -112); p.closePath(); }), P((p) => { p.moveTo(0, -142); p.quadraticCurveTo(60, 0, 0, 142); p.quadraticCurveTo(50, 138, 78, 122); p.quadraticCurveTo(130, 0, 78, -122); p.quadraticCurveTo(50, -138, 0, -142); }), circle(-175, -35, 30),
    circle(-270, -190, 34), circle(-200, -235, 22)], ink: [circle(-175, -35, 13), P((p) => { p.moveTo(-238, 40); p.quadraticCurveTo(-205, 70, -165, 48); })] },
  { id: 'blomst', parts: [
    box(-14, 40, 28, 225, 12), P((p) => { p.moveTo(8, 200); p.quadraticCurveTo(80, 60, 220, 110); p.quadraticCurveTo(170, 230, 8, 200); }), P((p) => { p.moveTo(-8, 220); p.quadraticCurveTo(-80, 90, -210, 140); p.quadraticCurveTo(-160, 250, -8, 220); }),
    ...petals(0, -90, 7, 108, 66), circle(0, -90, 66)], ink: [circle(-22, -100, 8), circle(22, -100, 8), P((p) => { p.moveTo(-24, -74); p.quadraticCurveTo(0, -48, 24, -74); })] },
  { id: 'sommerfugl', parts: [
    P((p) => { p.moveTo(-14, -30); p.bezierCurveTo(-90, -270, -330, -230, -290, -60); p.bezierCurveTo(-270, 30, -110, 40, -14, 10); p.closePath(); }), P((p) => { p.moveTo(14, -30); p.bezierCurveTo(90, -270, 330, -230, 290, -60); p.bezierCurveTo(270, 30, 110, 40, 14, 10); p.closePath(); }),
    P((p) => { p.moveTo(-14, 14); p.bezierCurveTo(-130, 30, -260, 90, -200, 200); p.bezierCurveTo(-140, 270, -40, 180, -14, 80); p.closePath(); }), P((p) => { p.moveTo(14, 14); p.bezierCurveTo(130, 30, 260, 90, 200, 200); p.bezierCurveTo(140, 270, 40, 180, 14, 80); p.closePath(); }),
    circle(-200, -110, 48), circle(200, -110, 48), circle(-135, 140, 36), circle(135, 140, 36), box(-26, -110, 52, 270, 26), circle(0, -135, 46)], ink: [circle(-16, -142, 7), circle(16, -142, 7), P((p) => { p.moveTo(-14, -122); p.quadraticCurveTo(0, -108, 14, -122); }), P((p) => { p.moveTo(-18, -178); p.quadraticCurveTo(-30, -230, -66, -238); }), P((p) => { p.moveTo(18, -178); p.quadraticCurveTo(30, -230, 66, -238); })] },
  { id: 'hus', parts: [
    circle(270, -190, 56), P((p) => { p.moveTo(-400, 180); p.quadraticCurveTo(0, 130, 400, 180); p.lineTo(400, 400); p.lineTo(-400, 400); p.closePath(); }), box(100, -230, 54, 130, 6), box(-190, -70, 380, 280, 8), poly(-240, -60, 0, -245, 240, -60), P((p) => p.roundRect(-45, 60, 90, 150, [45, 45, 0, 0])), box(-155, -20, 88, 88, 10), box(67, -20, 88, 88, 10), circle(0, -130, 34)], ink: [circle(26, 140, 6), P((p) => { p.moveTo(-111, -20); p.lineTo(-111, 68); p.moveTo(-155, 24); p.lineTo(-67, 24); p.moveTo(111, -20); p.lineTo(111, 68); p.moveTo(67, 24); p.lineTo(155, 24); })] },
  { id: 'kat', parts: [
    P((p) => { p.moveTo(130, 210); p.bezierCurveTo(330, 230, 210, 20, 300, -40); p.bezierCurveTo(350, -70, 350, 10, 310, 40); p.bezierCurveTo(260, 90, 350, 290, 130, 262); p.closePath(); }), P((p) => { p.moveTo(-90, 40); p.bezierCurveTo(-200, 200, -160, 262, 0, 262); p.bezierCurveTo(160, 262, 200, 200, 90, 40); p.closePath(); }), oval(0, 178, 68, 76),
    P((p) => { p.moveTo(-150, -90); p.lineTo(-155, -250); p.lineTo(-40, -185); p.closePath(); }), P((p) => { p.moveTo(150, -90); p.lineTo(155, -250); p.lineTo(40, -185); p.closePath(); }), oval(0, -70, 165, 135), oval(0, -10, 74, 52)],
    ink: [circle(-68, -92, 15), circle(68, -92, 15), P((p) => { p.moveTo(-14, -34); p.lineTo(14, -34); p.lineTo(0, -16); p.closePath(); }), P((p) => { p.moveTo(-32, 4); p.quadraticCurveTo(-14, 22, 0, -14); p.quadraticCurveTo(14, 22, 32, 4); }), P((p) => { for (const s of [-1, 1]) for (const y of [-26, 0]) { p.moveTo(s * 92, -14 + y * 0.5); p.lineTo(s * 200, -26 + y * 1.6); } })] },
  { id: 'bil', parts: [
    P((p) => { p.moveTo(-400, 150); p.lineTo(400, 150); p.lineTo(400, 400); p.lineTo(-400, 400); p.closePath(); }), P((p) => { p.moveTo(-160, -20); p.quadraticCurveTo(-130, -170, -40, -170); p.lineTo(70, -170); p.quadraticCurveTo(150, -165, 185, -20); p.closePath(); }), P((p) => p.roundRect(-280, -30, 560, 170, [60, 70, 40, 40])), P((p) => { p.moveTo(-118, -30); p.quadraticCurveTo(-95, -132, -40, -135); p.lineTo(-5, -135); p.lineTo(-5, -30); p.closePath(); }), P((p) => { p.moveTo(25, -30); p.lineTo(25, -135); p.lineTo(65, -135); p.quadraticCurveTo(115, -130, 140, -30); p.closePath(); }),
    circle(-155, 140, 72), circle(155, 140, 72), circle(-155, 140, 34), circle(155, 140, 34), circle(248, 30, 26), circle(-230, -200, 48)], ink: [P((p) => { p.moveTo(-30, 24); p.lineTo(20, 24); })] },
];

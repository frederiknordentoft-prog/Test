import { Game } from '../scenes/game';
import * as L from '../liv';
/** Køkkenet: skær, steg og giv mad til monstret, prinsessen og enhjørningen. Hygge uden rigtigt og forkert. */
export class Koekken extends Game {
  id = 'koekken' as const;
  rounds = 0; jord = 500;
  kulisse() {
    L.trae(this, 260, 420, 1); L.trae(this, 420, 420, 1, { gran: true }); L.busk(this, 580, 420, 1, { baer: '#ff6258' }); L.sten(this, 720, 420); L.svamp(this, 830, 420); L.skud(this, 950, 420); L.sol(this, 1090, 110); L.sky(this, 300, 100); L.sky(this, 640, 80, 0.7);
    for (let i = 1; i < 6; i++) L.sangblomst(this, 1010 + i * 28, 420, i, 1.1);
    L.vindue(this, 330, 610, 0.9); L.ur(this, 500, 600); L.billede(this, 640, 600); L.musehul(this, 760, 700); L.plante(this, 860, 720); L.radio(this, 990, 720); L.lampe(this, 850, 40, 1);
  }
  async round() {}
  async run() {}
}

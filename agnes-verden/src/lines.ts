// Alle replikker. Nøgler og tekster ligger i voice/lines/*.json. En ny fil importeres her og flettes ind; typen Line følger med.
import bjorne from '../voice/lines/bjorne.json';
import farver from '../voice/lines/farver.json';
import gaard from '../voice/lines/gaard.json';
import hub from '../voice/lines/hub.json';
import kage from '../voice/lines/kage.json';
import kerne from '../voice/lines/kerne.json';
import koekken from '../voice/lines/koekken.json';
import mal from '../voice/lines/mal.json';
import musik from '../voice/lines/musik.json';
import puslespil from '../voice/lines/puslespil.json';
import tog from '../voice/lines/tog.json';
import toj from '../voice/lines/toj.json';
export const lines = { ...bjorne, ...farver, ...gaard, ...hub, ...kage, ...kerne, ...koekken, ...mal, ...musik, ...puslespil, ...tog, ...toj };
export type Line = keyof typeof lines;

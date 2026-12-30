// Dev-only harness: /lab.html?lab=<name> runs src/lab/<name>.ts. Not part of the production build.
// A lab sets window.__ready = true when it can be photographed.
const labs = import.meta.glob<{ default: (canvas: HTMLCanvasElement, q: URLSearchParams) => unknown }>('./lab/*.ts');
const q = new URLSearchParams(location.search);
const load = labs[`./lab/${q.get('lab')}.ts`];
if (!load) document.body.textContent = `labs: ${Object.keys(labs).join(', ')}`;
else void load().then((m) => m.default(document.getElementById('c') as HTMLCanvasElement, q));

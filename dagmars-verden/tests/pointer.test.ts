import { beforeEach, describe, expect, it, vi } from 'vitest';
import { attachPointers, samplesOf, type Ptr } from '../src/core/pointer';

class Glass extends EventTarget { setPointerCapture() {} }
let glass: Glass, seen: string[];
const send = (type: string, pointerId: number, o: Record<string, unknown> = {}) =>
  glass.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId, pointerType: 'touch', button: 0, buttons: 1, clientX: 10, clientY: 20, pressure: 0.5, ...o }));

beforeEach(() => {
  vi.stubGlobal('document', new EventTarget()); vi.stubGlobal('window', new EventTarget());
  glass = new Glass(); seen = [];
  attachPointers(glass as unknown as HTMLElement, { down: (p) => seen.push(`down ${p.id}`), move: (p) => seen.push(`move ${p.id}`), up: (p, cancelled) => seen.push(`${cancelled ? 'cancel' : 'up'} ${p.id} at ${p.x}`) });
});

describe('attachPointers', () => {
  it('gives every down exactly one up', () => {
    send('pointerdown', 1); send('pointermove', 1); send('pointerup', 1); send('pointerup', 1); send('pointercancel', 1);
    expect(seen).toEqual(['down 1', 'move 1', 'up 1 at 10']);
  });
  it('lets go of everything when the app is left', () => {
    send('pointerdown', 1); send('pointerdown', 2, { clientX: 30 }); window.dispatchEvent(new Event('blur')); send('pointermove', 1);
    expect(seen).toEqual(['down 1', 'down 2', 'cancel 1 at 10', 'cancel 2 at 30']);
  });
  it('forgets a touch whose end never came, once no finger is left', async () => {
    send('pointerdown', 1); send('pointerdown', 2); send('pointerup', 2);
    await new Promise((r) => { setTimeout(r, 5); });
    glass.dispatchEvent(Object.assign(new Event('touchend'), { touches: [] }));
    await new Promise((r) => { setTimeout(r, 80); });
    expect(seen.at(-1)).toBe('cancel 1 at 10');
  });
  it('keeps the line when the system takes the pen away, but not a finger, and trusts no position in a cancel', () => {
    send('pointerdown', 7, { pointerType: 'pen' }); send('pointercancel', 7, { pointerType: 'pen', clientX: 0 });
    send('pointerdown', 1); send('pointercancel', 1, { clientX: 0 });
    expect(seen).toEqual(['down 7', 'up 7 at 10', 'down 1', 'cancel 1 at 10']);
  });
  it('does not take a hovering pen for a drawing one', () => { send('pointermove', 9, { pointerType: 'pen', buttons: 0 }); expect(seen).toEqual([]); });
});

describe('samplesOf', () => {
  const event = (stamps: number[]) => ({ pointerId: 5, pointerType: 'pen', clientX: 0, clientY: 0, pressure: 1, getCoalescedEvents: () => stamps.map((timeStamp, i) => ({ timeStamp, pointerId: 0, pointerType: 'pen', clientX: i, clientY: 0, pressure: 1 })) }) as unknown as PointerEvent;
  const times = (s: Ptr[]) => s.map((p) => p.t);
  it('uses the id of the parent and the times of the samples', () => {
    const s = samplesOf(event([4, 8, 12]), 0, 12);
    expect(s.map((p) => p.id)).toEqual([5, 5, 5]); expect(times(s)).toEqual([4, 8, 12]);
  });
  it('spreads samples out that were all stamped alike', () => expect(times(samplesOf(event([16, 16, 16, 16]), 0, 16))).toEqual([4, 8, 12, 16]));
});

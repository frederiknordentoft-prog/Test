import { useMemo, useState } from 'react';
import { Sheet } from '../ui';
import { isOpen, useStore } from '../store';
import { Row } from './feed';

export function Search() {
  const [text, setText] = useState('');
  const found = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    return Object.values(useStore.getState().markets)
      .filter((m) => {
        const all = [m.q, m.topic, m.source, ...m.outcomes].join(' ').toLowerCase();
        return isOpen(m) && words.every((w) => all.includes(w));
      })
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 20);
  }, [text]);
  return (
    <Sheet label="Søg" tone="search">
      <input
        type="search"
        autoFocus
        placeholder="Grønland, bitcoin, renten …"
        aria-label="Søg i markeder"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {found.length ? (
        <ul className="rows">
          {found.map((m) => (
            <Row key={m.id} id={m.id} />
          ))}
        </ul>
      ) : (
        <p className="hint">Ingen markeder om »{text}«.</p>
      )}
    </Sheet>
  );
}

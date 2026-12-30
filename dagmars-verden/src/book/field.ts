/** The only piece of DOM in the game: a quiet line under the book for the name that files are called by. */
export class NameField {
  private box: HTMLLabelElement; private input: HTMLInputElement;
  private place = () => {
    // The keyboard covers the bottom of the page; the visual viewport is what is left above it.
    const v = window.visualViewport, hidden = v ? Math.max(0, innerHeight - v.height - v.offsetTop) : 0;
    this.box.style.transform = `translate(-50%, ${-hidden}px)`;
  };
  constructor(parent: HTMLElement) {
    this.box = document.createElement('label'); this.input = document.createElement('input');
    this.box.append('Navn');
    Object.assign(this.box.style, {
      position: 'fixed', left: '50%', bottom: 'calc(max(env(safe-area-inset-bottom), 0px) + 28px)', transform: 'translate(-50%, 0)', display: 'flex', alignItems: 'baseline', gap: '14px',
      font: '500 20px "Alegreya Sans", sans-serif', color: 'rgba(214,190,156,.62)', opacity: '0', transition: 'opacity .9s, transform .25s', zIndex: '2',
    });
    Object.assign(this.input, { type: 'text', maxLength: 24, placeholder: 'Dagmar', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
    this.input.setAttribute('autocorrect', 'off'); this.input.setAttribute('autocapitalize', 'words');
    Object.assign(this.input.style, {
      font: 'italic 400 22px Alegreya, serif', color: 'rgba(240,222,192,.92)', width: '190px', padding: '10px 2px 6px', background: 'none', border: '0', borderBottom: '1px solid rgba(214,190,156,.32)', borderRadius: '0', outline: 'none', caretColor: '#E4572E',
    });
    this.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.input.blur(); });
    const faint = document.createElement('style');
    faint.textContent = 'input::placeholder{color:rgba(214,190,156,.52);opacity:1}';
    this.box.append(faint, this.input); parent.append(this.box);
    window.visualViewport?.addEventListener('resize', this.place);
    void this.box.offsetWidth;
    this.box.style.opacity = '1';
  }
  get value() { return this.input.value; }
  get busy() { return document.activeElement === this.input; }
  blur() { this.input.blur(); }
  remove() {
    window.visualViewport?.removeEventListener('resize', this.place);
    this.box.style.opacity = '0'; this.box.style.pointerEvents = 'none';
    setTimeout(() => this.box.remove(), 900);
  }
}

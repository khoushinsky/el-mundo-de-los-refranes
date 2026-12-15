import type { PointerEvent } from 'react';
import type { Direction } from '../world/maps';
import { Icon } from './Icon';

const directions = [
  ['up', 'Arriba'],
  ['left', 'Izquierda'],
  ['right', 'Derecha'],
  ['down', 'Abajo'],
] as const;

export function Controls({ move, release, interact, bag, disabled }: {
  move: (direction: Direction) => void;
  release: (direction?: Direction) => void;
  interact: () => void;
  bag: () => void;
  disabled: boolean;
}) {
  function press(event: PointerEvent<HTMLButtonElement>, direction: Direction) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    move(direction);
  }

  return <div className="controls" aria-label="Controles del juego">
    <div className="d-pad" aria-label="Mover">
      <span className="d-center" aria-hidden="true" />
      {directions.map(([direction, label]) => <button type="button" key={direction} aria-label={label} disabled={disabled} className={`d-direction ${direction}`}
        onPointerDown={(event) => press(event, direction)} onPointerUp={() => release(direction)} onPointerCancel={() => release(direction)} onLostPointerCapture={() => release(direction)}
        onClick={(event) => { if (event.detail === 0) { move(direction); release(direction); } }}>
        <i aria-hidden="true" />
      </button>)}
    </div>
    <div className="key-guide">
      <Icon name="key" size={18} /><span><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> Mover</span>
      <span><kbd>E</kbd> Hablar</span><span><kbd>Esc</kbd> Pausa</span>
    </div>
    <div className="action-pad">
      <div><button type="button" aria-label="B · Bolsa de refranes" className="action-button secondary" disabled={disabled} onClick={bag}>B</button><span>Bolsa</span></div>
      <div><button type="button" aria-label="A · Interactuar" className="action-button main-action" disabled={disabled} onClick={interact}>A</button><span>Interactuar</span></div>
    </div>
  </div>;
}

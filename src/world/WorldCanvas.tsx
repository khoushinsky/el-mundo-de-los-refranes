import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { createGround, drawPortraitCanvas, paintWorld, TILE_SIZE } from './art';
import { DIRECTIONS, getInteraction, isWalkable, MAPS, type Direction, type Position, type WorldTarget } from './maps';

export type WorldHandle = {
  move: (direction: Direction) => void;
  release: (direction?: Direction) => void;
  interact: () => void;
};
export type WorldCanvasProps = {
  position: Position;
  onPositionChange: (position: Position) => void;
  onInteract: (target: WorldTarget) => void;
  paused?: boolean;
  finalBossVisible?: boolean;
  observationSites?: readonly string[];
  outfit?: string;
  focus?: { x: number; y: number };
  lighting?: 'day' | 'dusk' | 'night';
  className?: string;
};

type Step = { from: Position; to: Position; start: number; end: number; dealtWithGate: boolean };
const STEP_DURATION = 138;
const KEY_DIRECTIONS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
const LIGHT_TRANSITION = 240;

function samePosition(a: Position, b: Position) { return a.map === b.map && a.x === b.x && a.y === b.y && a.facing === b.facing; }
function clampCamera(wanted: number, mapSize: number, viewSize: number) {
  if (mapSize < viewSize) return Math.round((mapSize - viewSize) / 2);
  return Math.round(Math.max(0, Math.min(wanted, mapSize - viewSize)));
}

export const WorldCanvas = forwardRef<WorldHandle, WorldCanvasProps>(function WorldCanvas(props, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const position = useRef(props.position);
  const step = useRef<Step | undefined>(undefined);
  const held = useRef<Direction[]>([]);
  const queued = useRef<Direction | undefined>(undefined);
  const warpTime = useRef(-Infinity);
  const lastGate = useRef<{ map: string; x: number; y: number; at: number } | undefined>(undefined);
  const grounded = useRef<{ map: string; canvas: HTMLCanvasElement } | undefined>(undefined);
  const viewport = useRef({ width: 448, height: 246, lookAhead: 65 });

  useLayoutEffect(() => {
    latest.current = props;
    if (!samePosition(position.current, props.position)) {
      if (position.current.map !== props.position.map) {
        warpTime.current = performance.now();
        lastGate.current = undefined;
      }
      step.current = undefined;
      position.current = props.position;
    }
    if (props.paused) {
      held.current = [];
      queued.current = undefined;
    }
  });

  function move(direction: Direction) {
    if (latest.current.paused) return;
    if (!held.current.includes(direction)) {
      held.current.push(direction);
      queued.current = direction;
    }
  }
  function release(direction?: Direction) {
    held.current = direction ? held.current.filter((item) => item !== direction) : [];
  }
  function interact() {
    if (latest.current.paused) return;
    const target = getInteraction(position.current, latest.current);
    if (target) {
      held.current = [];
      queued.current = undefined;
      latest.current.onInteract(target);
    }
  }
  useImperativeHandle(ref, () => ({ move, release, interact }));

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (latest.current.paused || event.ctrlKey || event.metaKey || event.altKey) return;
      const element = event.target;
      if (element instanceof HTMLElement && element.closest('input,textarea,select,[contenteditable=true]')) return;
      const direction = KEY_DIRECTIONS[event.key] ?? KEY_DIRECTIONS[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        move(direction);
      } else if (!event.repeat && ['Enter', ' ', 'e', 'E'].includes(event.key)) {
        if (element instanceof HTMLElement && element.closest('button,[role=button],a') && event.key !== 'e' && event.key !== 'E') return;
        event.preventDefault();
        interact();
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      const direction = KEY_DIRECTIONS[event.key] ?? KEY_DIRECTIONS[event.key.toLowerCase()];
      if (direction) release(direction);
    };
    const blur = () => { release(); queued.current = undefined; };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width < 2 || height < 2) return;
      const ratio = width / height;
      const nativeWidth = ratio < 1.38 ? 304 : ratio < 1.66 ? 400 : 448;
      viewport.current = { width: nativeWidth, height: Math.min(400, Math.round(nativeWidth / ratio)), lookAhead: width <= 308 ? 49 : 65 };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d', { alpha: false });
    if (!element || !ctx) return;
    let request = 0;
    let paintedAt = -Infinity;
    const stepAt = (now: number) => {
      const running = step.current;
      let current = position.current;
      const map = MAPS[current.map] ?? MAPS.alba;
      if (running && now >= running.end && !running.dealtWithGate) {
        running.dealtWithGate = true;
        const gate = map.targets.find((t) => t.auto && t.x === current.x && t.y === current.y);
        const previous = lastGate.current;
        if (gate && (!previous || previous.map !== current.map || previous.x !== current.x || previous.y !== current.y || now - previous.at > 600)) {
          lastGate.current = { map: current.map, x: current.x, y: current.y, at: now };
          held.current = [];
          queued.current = undefined;
          latest.current.onInteract(gate);
          return;
        }
      }
      if (latest.current.paused || (running && now < running.end)) return;
      const direction = queued.current ?? held.current.at(-1);
      queued.current = undefined;
      if (!direction) return;
      const [dx, dy] = DIRECTIONS[direction];
      const next = { ...current, x: current.x + dx, y: current.y + dy, facing: direction };
      if (isWalkable(map, next.x, next.y, latest.current)) {
        step.current = { from: current, to: next, start: now, end: now + STEP_DURATION, dealtWithGate: false };
        current = next;
      } else if (current.facing !== direction) {
        current = { ...current, facing: direction };
      }
      if (!samePosition(position.current, current)) {
        position.current = current;
        latest.current.onPositionChange(current);
      }
    };
    const animate = (now: number) => {
      request = requestAnimationFrame(animate);
      stepAt(now);
      const moving = step.current && now < step.current.end;
      const interval = moving ? 24 : latest.current.paused ? 105 : 47;
      if (now - paintedAt < interval) return;
      paintedAt = now;
      const map = MAPS[position.current.map] ?? MAPS.alba;
      if (grounded.current?.map !== map.id) grounded.current = { map: map.id, canvas: createGround(map) };
      const { width, height, lookAhead } = viewport.current;
      if (element.width !== width) element.width = width;
      if (element.height !== height) element.height = height;
      const { x, y, facing } = position.current;
      const running = step.current;
      const fraction = moving && running ? Math.max(0, Math.min(1, (now - running.start) / (running.end - running.start))) : 1;
      const actorX = moving && running ? running.from.x + (running.to.x - running.from.x) * fraction : x;
      const actorY = moving && running ? running.from.y + (running.to.y - running.from.y) * fraction : y;
      const focus = latest.current.focus ?? { x: actorX, y: actorY };
      const camera = {
        x: clampCamera(focus.x * TILE_SIZE + TILE_SIZE / 2 - width / 2, map.width * TILE_SIZE, width),
        y: clampCamera(focus.y * TILE_SIZE + TILE_SIZE / 2 - height / 2 - (map.interior || map.hidden ? 4 : lookAhead), map.height * TILE_SIZE, height),
      };
      paintWorld(ctx, {
        map, ground: grounded.current.canvas, actor: { x: actorX, y: actorY, face: facing, walk: moving ? 1 + Math.floor(now / 66) % 3 : 0, name: 'Aprendiz', role: 'player', outfit: latest.current.outfit },
        camera, frameTime: now, target: latest.current.paused ? undefined : getInteraction(position.current, latest.current), seenLight: latest.current.lighting, state: latest.current, showSignals: !latest.current.paused, observationSites: latest.current.observationSites,
      });
      if (now - warpTime.current < LIGHT_TRANSITION) {
        ctx.fillStyle = `rgba(30,40,31,${(1 - (now - warpTime.current) / LIGHT_TRANSITION) * .78})`;
        ctx.fillRect(0, 0, width, height);
      }
    };
    request = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(request);
  }, []);

  return <canvas ref={canvas} className={props.className} width={448} height={246} aria-label={MAPS[props.position.map]?.name ?? 'Pueblo del Alba'} style={{ width: '100%', height: '100%', display: 'block', imageRendering: 'pixelated' }} />;
});

export function Portrait({ name, role, className }: { name: string; role?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => { if (ref.current) drawPortraitCanvas(ref.current, name, role); }, [name, role]);
  return <canvas ref={ref} width={48} height={48} className={className} aria-label={name} style={{ imageRendering: 'pixelated' }} />;
}

export default WorldCanvas;

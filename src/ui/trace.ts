import type { Path } from '../logic/types';
import type { BoardGeometry } from './geometry';

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tracé du chemin : un calque SVG posé sur la grille (ligne brisée + point de départ). */
export interface Trace {
  svg: SVGSVGElement;
  line: SVGPolylineElement;
  dot: SVGCircleElement;
}

export function createTrace(): Trace {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.classList.add('trace');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(SVG_NS, 'polyline');
  const dot = document.createElementNS(SVG_NS, 'circle');
  dot.setAttribute('r', '0.2'); // rayon en cases, comme le reste du repère
  svg.append(line, dot);
  return { svg, line, dot };
}

/**
 * Dessine `path` en reliant les centres des cases par des segments droits.
 * Le repère du SVG compte en cases, centres donnés par `geometry` (carrés ou hexagones, voir geometry.ts).
 */
export function drawTrace(trace: Trace, path: Path, geometry: BoardGeometry): void {
  trace.svg.setAttribute('viewBox', `0 0 ${geometry.width} ${geometry.height}`);
  const centers = path.map((p) => geometry.center(p));
  trace.line.setAttribute('points', centers.map((c) => `${c.x},${c.y}`).join(' '));
  const start = centers[0];
  trace.dot.style.display = start ? '' : 'none';
  if (start) {
    trace.dot.setAttribute('cx', String(start.x));
    trace.dot.setAttribute('cy', String(start.y));
  }
}

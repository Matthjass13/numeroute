import type { Path } from '../logic/types';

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
 * Le repère du SVG compte en cases : le centre de la case (r, c) est au point (c + 0,5 ; r + 0,5).
 */
export function drawTrace(trace: Trace, path: Path, size: number): void {
  trace.svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  trace.line.setAttribute('points', path.map((p) => `${p.col + 0.5},${p.row + 0.5}`).join(' '));
  const start = path[0];
  trace.dot.style.display = start ? '' : 'none';
  if (start) {
    trace.dot.setAttribute('cx', String(start.col + 0.5));
    trace.dot.setAttribute('cy', String(start.row + 0.5));
  }
}

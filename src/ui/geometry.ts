import type { GridShape, Position } from '../logic/types';

/*
 * Géométrie de la grille affichée, dans un repère qui compte en cases :
 * - cases carrées : une case mesure 1 × 1, le centre de (r, c) est en (c + 0,5 ; r + 0,5) ;
 * - hexagones à côté plat en haut : largeur 1 (d'un sommet à l'autre), hauteur √3/2 ;
 *   deux colonnes voisines se chevauchent d'un quart de case (pas horizontal 0,75) et les
 *   colonnes impaires (2e, 4e…) sont décalées d'une demi-hauteur vers le bas (voir GridShape).
 * Sert au placement des cases, au tracé SVG (trace.ts) et à la recherche de la case sous le doigt.
 */

/** Hauteur d'un hexagone de largeur 1. */
export const HEX_HEIGHT = Math.sqrt(3) / 2;

export interface Point {
  x: number;
  y: number;
}

export interface BoardGeometry {
  readonly shape: GridShape;
  /** Largeur et hauteur de toute la grille, en cases. */
  readonly width: number;
  readonly height: number;
  /** Largeur et hauteur d'une case. */
  readonly cellWidth: number;
  readonly cellHeight: number;
  /** Centre de la case `pos`. */
  center(pos: Position): Point;
}

export function boardGeometry(size: number, shape: GridShape): BoardGeometry {
  if (shape === 'square') {
    return {
      shape, width: size, height: size, cellWidth: 1, cellHeight: 1,
      center: (pos) => ({ x: pos.col + 0.5, y: pos.row + 0.5 }),
    };
  }
  return {
    shape,
    width: 0.75 * (size - 1) + 1,
    height: size * HEX_HEIGHT + (size > 1 ? HEX_HEIGHT / 2 : 0),
    cellWidth: 1,
    cellHeight: HEX_HEIGHT,
    center: (pos) => ({
      x: 0.5 + 0.75 * pos.col,
      y: HEX_HEIGHT / 2 + pos.row * HEX_HEIGHT + (pos.col % 2 === 1 ? HEX_HEIGHT / 2 : 0),
    }),
  };
}

/** Sommets de l'hexagone de centre `c` (attribut « points » d'un polygone SVG). */
export function hexPoints(c: Point): string {
  const h = HEX_HEIGHT / 2;
  return [
    [c.x + 0.5, c.y], [c.x + 0.25, c.y + h], [c.x - 0.25, c.y + h],
    [c.x - 0.5, c.y], [c.x - 0.25, c.y - h], [c.x + 0.25, c.y - h],
  ].map(([x, y]) => `${x},${y}`).join(' ');
}

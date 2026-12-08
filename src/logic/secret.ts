import type { Grid, Path, Position, RandomFn } from './types';
import { evaluate } from './expression';
import { canExtendPath, pathToExpression } from './path';
import { shuffleFisherYates } from './grid';



/** 
 * Choisit au hasard dans la grille un chemin secret de `length` cases tel que :
 * - chaque case est voisine de la précédente et aucune case n'est utilisée deux fois ;
 * - son expression est valide (sa valeur sera le nombre cible : elle peut être négative ou fractionnaire).
 *
 * Renvoie null s'il n'existe aucun chemin convenable dans la grille.
 * Utilise `random` plutôt que Math.random, comme generateGrid.
 *
 * Algorithme (retour arrière / backtracking) :
 * partir d'un chemin vide et appeler extendPath ; si extendPath réussit, vérifier
 * par sécurité que evaluate(...) n'est pas null, puis renvoyer le chemin.
 */
export function pickSecretPath(grid: Grid, length: number, random: RandomFn = Math.random): Path | null {

  const path:Path = [];

  if(!extendPath(grid, path, length, random)) return null;

  if(evaluate(pathToExpression(grid, path))===null) return null;

  return path;
  
}


//Construction des voisins possibles à la dernière case du chemin
function freeNeighbours(grid:Grid, path:Path): Position[] {
  const lastPosition = path[path.length-1];
  const lastRow = lastPosition.row;
  const lastCol = lastPosition.col;

  const neighbours : Position[] = [];

  for(let i=lastRow-1; i<=lastRow+1; i++) {
    for(let j=lastCol-1; j<=lastCol+1;j++) {
      if(i>=0 && j>=0 && i<grid.length && j<grid.length) {
        const position = {row:i, col:j};
        if(canExtendPath(path, position)) {
          neighbours.push(position);
        }
      }
    }
  }

  return neighbours;
}


/** 
 * Retour arrière (backtracking) : complète `path`, modifié sur place, jusqu'à `length` cases.
 *
 * - Si `path` a déjà `length` cases : c'est réussi.
 * - Sinon, récupérer les cases candidates (candidatePositions), les mélanger avec
 *   shuffleFisherYates (import depuis './grid') pour que le chemin soit aléatoire,
 *   puis pour chacune : l'ajouter, appeler extendPath récursivement ;
 *   si ça réussit, renvoyer true ; sinon la retirer (path.pop()) et essayer la suivante.
 * - Si aucune candidate ne marche : renvoyer false (`path` est alors revenu à son état de départ).
 */
export function extendPath(grid: Grid, path: Path, length: number, random: RandomFn): boolean {

  if(path.length==length) return true;
  const candidates:Position[] = candidatePositions(grid, path, length);

  shuffleFisherYates(candidates, random);


  for(const position of candidates) {
    path.push(position);
    if(extendPath(grid, path, length, random)) return true;
    path.pop();
  }

  return false;
}


/**
 * Cases qui peuvent être ajoutées à la fin de `path` :
 * - si le chemin est vide : toutes les cases de la grille ;
 * - sinon : les voisines libres de la dernière case (freeNeighbours) ;
 * en ne gardant que celles qui respectent isAllowedNext.
 */
export function candidatePositions(grid: Grid, path: Path, length: number): Position[] {

  let positions:Position[] = [];

  if(path.length===0) {
    for(let row=0; row<grid.length; ++row) {
      for(let col=0; col<grid.length; ++col) {
        positions.push({row, col});
      }
    }
  } else {
    positions = freeNeighbours(grid, path);
  }

  return positions.filter(p => isAllowedNext(grid, path, p, length));

}


/** 
 * Vrai si la case `next` peut être ajoutée à la fin de `path` sans rendre l'expression
 * invalide, sachant que le chemin complet doit faire `length` cases.
 * Ne vérifie que le contenu des cases : le voisinage est vérifié par canExtendPath.
 *
 * Règles (elles garantissent qu'un chemin de `length` cases donne toujours une expression valide) :
 * 1. Première case : un chiffre ou le signe '-' (nombre négatif).
 * 2. Dernière case (quand `next` sera la case n° `length`) : un chiffre.
 * 3. Après un opérateur (y compris le '-' initial) : un chiffre.
 * 4. Après un '0' qui commence un nombre (en première position, ou juste après un opérateur) :
 *    un opérateur, car « 05 » est interdit.
 * 5. Après ':' : pas de '0' (« :0 » donne soit une division par zéro, soit « 05 »).
 */
export function isAllowedNext(grid: Grid, path: Path, next: Position, length: number): boolean {

  const nextChar = grid[next.row][next.col];

  if(path.length===0) {
    return (isDigit(nextChar)|| (nextChar==='-' && length>1));
  }

  const lastChar = grid[path[path.length-1].row][path[path.length-1].col];

  if(path.length+1==length && !isDigit(nextChar)) return false;
  if(!isDigit(lastChar) && !isDigit(nextChar)) return false;

  if(lastChar==='0' && isDigit(nextChar)) {
    if(path.length>1) {
      const beforeLastChar = grid[path[path.length-2].row][path[path.length-2].col];
      if(!isDigit(beforeLastChar)) return false;
    } else return false;
  }
 
  if(lastChar===':' && nextChar==='0') return false;

  return true;
}

function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}
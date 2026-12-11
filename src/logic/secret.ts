import type { Grid, Path, Position, RandomFn } from './types';
import { evaluate } from './expression';
import { canExtendPath, pathToExpression } from './path';
import { shuffleFisherYates } from './grid';
import { isAcceptableTarget } from './target';

/** Longueur minimale du chemin secret : « a op b » avec des nombres d'un chiffre. */
export const MIN_SECRET_LENGTH = 3;

/**
 * Longueur maximale du chemin secret. Les règles 6 et 7 de isAllowedNext permettraient
 * jusqu'à 15 cases (« -12+34-56X78:91 »), mais au-delà de 12 la génération devient lente
 * (jusqu'à plusieurs secondes) ou échoue souvent. 12 permet encore 4 opérateurs (« 1+23-4X5:6 »).
 */
export const MAX_SECRET_LENGTH = 12;

/** Nombre maximal de chiffres d'un nombre du chemin secret (règle 6 de isAllowedNext). */
export const MAX_NUMBER_DIGITS = 2;

/** Nombre maximal d'opérateurs du chemin secret, sans compter le « - » initial (règle 7). */
export const MAX_OPERATORS = 4;

/**
 * Tire au hasard (uniformément) la longueur du chemin secret pour une grille size × size :
 * un entier entre MIN_SECRET_LENGTH et min(MAX_SECRET_LENGTH, size × size - 1), bornes comprises.
 * Un chemin ne remplit jamais toute la grille (trop contraint, souvent impossible).
 * Ex. : 3×3 → entre 3 et 8 ; 4×4 et 5×5 → entre 3 et 12.
 */
export function pickSecretLength(size: number, random: RandomFn = Math.random): number {
  const maxLength = Math.min(MAX_SECRET_LENGTH, size*size - 1);
  const numberOfChoices = maxLength - MIN_SECRET_LENGTH + 1;
  return MIN_SECRET_LENGTH + Math.floor(random()*numberOfChoices);
}



/** 
 * Choisit au hasard dans la grille un chemin secret de `length` cases tel que :
 * - chaque case est voisine de la précédente et aucune case n'est utilisée deux fois ;
 * - isAcceptableSecret est vrai : expression valide, au moins un opérateur, bonne cible
 *   (entre -100 et 100, fraction simple, non triviale).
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
 * - Si `path` a déjà `length` cases : c'est réussi seulement si isAcceptableSecret(grid, path) ;
 *   sinon renvoyer false, pour que le retour arrière essaie un autre chemin.
 * - Sinon, récupérer les cases candidates (candidatePositions), les mélanger avec
 *   shuffleFisherYates (import depuis './grid') pour que le chemin soit aléatoire,
 *   puis pour chacune : l'ajouter, appeler extendPath récursivement ;
 *   si ça réussit, renvoyer true ; sinon la retirer (path.pop()) et essayer la suivante.
 * - Si aucune candidate ne marche : renvoyer false (`path` est alors revenu à son état de départ).
 */
export function extendPath(grid: Grid, path: Path, length: number, random: RandomFn): boolean {

  if(path.length==length) return isAcceptableSecret(grid, path);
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
 * 6. Pas plus de MAX_NUMBER_DIGITS chiffres consécutifs (« 12 » oui, « 123 » non).
 * 7. Pas plus de MAX_OPERATORS opérateurs dans le chemin ; le « - » initial est un signe
 *    et ne compte pas (« -1+2-3X4:5 » en a 4 : autorisé).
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

  const chars = path.map(p => grid[p.row][p.col]);

  // Règle 6 : compter les chiffres consécutifs à la fin du chemin
  if(isDigit(nextChar)) {
    let digitsInLastNumber = 0;
    for(let k=chars.length-1; k>=0 && isDigit(chars[k]); --k) ++digitsInLastNumber;
    if(digitsInLastNumber >= MAX_NUMBER_DIGITS) return false;
  }

  // Règle 7 : compter les opérateurs déjà utilisés (sans le « - » initial, en position 0)
  if(!isDigit(nextChar)) {
    const operators = chars.slice(1).filter(c => !isDigit(c)).length;
    if(operators >= MAX_OPERATORS) return false;
  }

  return true;
}

/**
 * Vrai si le chemin secret complet `path` convient :
 * - son expression est valide (evaluate ne renvoie pas null) ;
 * - elle contient au moins un opérateur, sans compter le « - » initial (« -12 » ne convient pas) ;
 * - sa valeur est une bonne cible : isAcceptableTarget (de './target').
 * Ne vérifie ni le voisinage ni les règles de isAllowedNext.
 */
export function isAcceptableSecret(grid: Grid, path: Path): boolean {
  const value = evaluate(pathToExpression(grid, path));
  if(value===null) return false;

  // Au moins un opérateur, en ignorant la première case (le « - » initial est un signe)
  const hasOperator = path.slice(1).some(p => !isDigit(grid[p.row][p.col]));
  if(!hasOperator) return false;

  return isAcceptableTarget(grid, value);
}

export function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}
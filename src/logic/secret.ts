import type { Grid, Path, Position, RandomFn } from './types';
import { isDigit } from './types';
import { evaluate } from './expression';
import { allPositions, canExtendPath, cellAt, neighbours, pathToExpression } from './path';
import { shuffleFisherYates } from './grid';
import { isAcceptableTarget } from './target';
import { DEFAULT_CONFIG, type GameConfig } from './config';

/*
 * Toutes les fonctions de ce fichier reçoivent en dernier paramètre les réglages de la partie
 * (`config`, DEFAULT_CONFIG par défaut) : config.secret pour la forme du chemin,
 * config.target pour la cible.
 */

/**
 * Tire au hasard (uniformément) la longueur du chemin secret pour une grille size × size :
 * un entier entre config.secret.minLength et min(config.secret.maxLength, size × size - 1), bornes comprises.
 * Un chemin ne remplit jamais toute la grille (trop contraint, souvent impossible).
 * Ex. (réglages par défaut : 3 à 8) : 3×3, 4×4 et 5×5 → entre 3 et 8.
 */
export function pickSecretLength(size: number, random: RandomFn = Math.random, config: GameConfig = DEFAULT_CONFIG): number {
  const { minLength } = config.secret;
  const maxLength = Math.min(config.secret.maxLength, size*size - 1);
  const numberOfChoices = maxLength - minLength + 1;
  return minLength + Math.floor(random()*numberOfChoices);
}



/** 
 * Choisit au hasard dans la grille un chemin secret de `length` cases tel que :
 * - chaque case est voisine de la précédente et aucune case n'est utilisée deux fois ;
 * - isAcceptableSecret est vrai : expression valide, au moins un opérateur, bonne cible
 *   (par défaut : entre -100 et 100, fraction simple, non triviale).
 *
 * Renvoie null s'il n'existe aucun chemin convenable dans la grille.
 * Utilise `random` plutôt que Math.random, comme generateGrid.
 *
 * Algorithme (retour arrière / backtracking) :
 * partir d'un chemin vide et appeler extendPath ; si extendPath réussit, vérifier
 * par sécurité que evaluate(...) n'est pas null, puis renvoyer le chemin.
 */
export function pickSecretPath(grid: Grid, length: number, random: RandomFn = Math.random, config: GameConfig = DEFAULT_CONFIG): Path | null {

  const path:Path = [];

  if(!extendPath(grid, path, length, random, config)) return null;

  if(evaluate(pathToExpression(grid, path))===null) return null;

  return path;
  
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
export function extendPath(grid: Grid, path: Path, length: number, random: RandomFn, config: GameConfig = DEFAULT_CONFIG): boolean {

  if(path.length===length) return isAcceptableSecret(grid, path, config);
  const candidates:Position[] = candidatePositions(grid, path, length, config);

  shuffleFisherYates(candidates, random);


  for(const position of candidates) {
    path.push(position);
    if(extendPath(grid, path, length, random, config)) return true;
    path.pop();
  }

  return false;
}


/**
 * Cases qui peuvent être ajoutées à la fin de `path` :
 * - si le chemin est vide : toutes les cases de la grille ;
 * - sinon : les voisines de la dernière case pas encore utilisées (neighbours, canExtendPath) ;
 * en ne gardant que celles qui respectent isAllowedNext.
 */
export function candidatePositions(grid: Grid, path: Path, length: number, config: GameConfig = DEFAULT_CONFIG): Position[] {

  const positions = path.length === 0
    ? allPositions(grid)
    : neighbours(grid, path[path.length - 1]).filter(p => canExtendPath(path, p));

  return positions.filter(p => isAllowedNext(grid, path, p, length, config));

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
 * 6. Pas plus de config.secret.maxNumberDigits chiffres consécutifs (par défaut 2 : « 12 » oui, « 123 » non).
 * 7. Pas plus de config.secret.maxOperators opérateurs dans le chemin ; le « - » initial est un signe
 *    et ne compte pas (avec 4 : « -1+2-3X4:5 » en a 4, autorisé).
 */
export function isAllowedNext(grid: Grid, path: Path, next: Position, length: number, config: GameConfig = DEFAULT_CONFIG): boolean {

  const nextChar = cellAt(grid, next);

  if(path.length===0) {
    return (isDigit(nextChar)|| (nextChar==='-' && length>1));
  }

  const lastChar = cellAt(grid, path[path.length-1]);

  if(path.length+1===length && !isDigit(nextChar)) return false;
  if(!isDigit(lastChar) && !isDigit(nextChar)) return false;

  if(lastChar==='0' && isDigit(nextChar)) {
    if(path.length>1) {
      const beforeLastChar = cellAt(grid, path[path.length-2]);
      if(!isDigit(beforeLastChar)) return false;
    } else return false;
  }
 
  if(lastChar===':' && nextChar==='0') return false;

  const chars = path.map(p => cellAt(grid, p));

  // Règle 6 : compter les chiffres consécutifs à la fin du chemin
  if(isDigit(nextChar)) {
    let digitsInLastNumber = 0;
    for(let k=chars.length-1; k>=0 && isDigit(chars[k]); --k) ++digitsInLastNumber;
    if(digitsInLastNumber >= config.secret.maxNumberDigits) return false;
  }

  // Règle 7 : compter les opérateurs déjà utilisés (sans le « - » initial, en position 0)
  if(!isDigit(nextChar)) {
    const operators = chars.slice(1).filter(c => !isDigit(c)).length;
    if(operators >= config.secret.maxOperators) return false;
  }

  return true;
}

/**
 * Vrai si le chemin secret complet `path` convient :
 * - son expression est valide (evaluate ne renvoie pas null) ;
 * - elle contient au moins un opérateur, sans compter le « - » initial (« -12 » ne convient pas) ;
 * - sa valeur est une bonne cible : isAcceptableTarget (de './target'), avec config.target.
 * Ne vérifie ni le voisinage ni les règles de isAllowedNext.
 */
export function isAcceptableSecret(grid: Grid, path: Path, config: GameConfig = DEFAULT_CONFIG): boolean {
  const value = evaluate(pathToExpression(grid, path));
  if(value===null) return false;

  // Au moins un opérateur, en ignorant la première case (le « - » initial est un signe)
  const hasOperator = path.slice(1).some(p => !isDigit(cellAt(grid, p)));
  if(!hasOperator) return false;

  return isAcceptableTarget(grid, value, config.target);
}

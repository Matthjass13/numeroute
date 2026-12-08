/**
 * Fraction irréductible, utilisée pour toutes les valeurs du jeu (les entiers ont den = 1).
 *
 * Invariants, garantis parce que toute fraction est créée par makeFraction :
 * - den > 0 (le signe est porté par num) ;
 * - num et den n'ont pas de diviseur commun (pgcd(|num|, den) = 1) ;
 * - zéro s'écrit toujours 0/1.
 * Grâce à eux, deux fractions égales ont exactement les mêmes num et den.
 */
export interface Fraction {
  num: number;
  den: number;
}

/**
 * Plus grand commun diviseur de |a| et |b| (algorithme d'Euclide).
 * gcd(12, 18) = 6 ; gcd(-4, 6) = 2 ; gcd(0, 5) = 5 ; gcd(0, 0) = 0.
 */
export function gcd(a: number, b: number): number {
  if(b===0) return Math.abs(a);
  return gcd(b, a%b);
}

/**
 * Crée la fraction irréductible num/den.
 * - Renvoie null si den vaut 0.
 * - Met le signe au numérateur : makeFraction(1, -2) donne -1/2.
 * - Simplifie : makeFraction(6, 8) donne 3/4 ; makeFraction(0, -5) donne 0/1.
 *
 * C'est la seule fonction qui construit des fractions : les autres passent par elle.
 */
export function makeFraction(num: number, den: number): Fraction | null {

  if(den===0) return null;
  if (num === 0) return { num: 0, den: 1 };
  if(den<0) {
    num*=-1;
    den*=-1;
  }
  const greatestCommonDivisor = gcd(num, den);

  return {num:num/greatestCommonDivisor, den:den/greatestCommonDivisor};
}

/** L'entier n sous forme de fraction : n/1. */
export function fromInteger(n: number): Fraction {
  return {num:n, den:1};
}

/** a + b. Rappel : a/b + c/d = (ad + cb) / bd. */
export function add(a: Fraction, b: Fraction): Fraction {

  const num = a.num*b.den+a.den*b.num;
  const den = a.den*b.den;

  return makeFraction(num, den)!;
}

/** a - b. */
export function subtract(a: Fraction, b: Fraction): Fraction {
  return add(a, multiply(fromInteger(-1), b));
}

/** a × b. */
export function multiply(a: Fraction, b: Fraction): Fraction {

  const num = a.num*b.num;
  const den = a.den*b.den;
  return makeFraction(num, den)!;
}

/** a ÷ b. Renvoie null si b vaut zéro. */
export function divide(a: Fraction, b: Fraction): Fraction | null {

  if(b.num===0) return null;

  const num = a.num*b.den;
  const den = a.den*b.num;
  return makeFraction(num, den);
}

/** Vrai si a et b sont égales (même num et même den, grâce aux invariants). */
export function equals(a: Fraction, b: Fraction): boolean {
  return a.num*b.den === a.den*b.num;
}

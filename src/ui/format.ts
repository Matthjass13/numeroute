import type { Fraction } from '../logic/fraction';
import { isOperator } from '../logic/types';

/**
 * Ajoute des espaces autour des opérateurs : « 4x9-2 » → « 4 x 9 - 2 ».
 * Un signe « - » (au début ou juste après « ( ») reste collé : « (-3+5)x2 » → « (-3 + 5) x 2 ».
 */
export function formatExpression(expression: string): string {
  const chars = [...expression];
  const isSign = (i: number) => chars[i] === '-' && (i === 0 || chars[i - 1] === '(');
  return chars.map((c, i) => (isOperator(c) && !isSign(i) ? ` ${c} ` : c)).join('');
}

/**
 * Affiche une valeur exacte dans `el` : un entier tel quel (« -7 »),
 * sinon une fraction superposée (numérateur, barre, dénominateur), le signe devant (« - 1/3 »).
 */
export function showValue(el: HTMLElement, value: Fraction): void {
  el.replaceChildren();
  if (value.den === 1) {
    el.textContent = String(value.num);
    return;
  }
  const wrapper = document.createElement('span');
  wrapper.className = 'value';
  wrapper.setAttribute('aria-label', `${value.num} sur ${value.den}`);
  if (value.num < 0) {
    const sign = document.createElement('span');
    sign.textContent = '-';
    wrapper.append(sign);
  }
  const fraction = document.createElement('span');
  fraction.className = 'fraction';
  const num = document.createElement('span');
  num.textContent = String(Math.abs(value.num));
  const den = document.createElement('span');
  den.className = 'den';
  den.textContent = String(value.den);
  fraction.append(num, den);
  wrapper.append(fraction);
  el.append(wrapper);
}

/** Chronomètre : « 0:07 », « 1:20 », « 12:05 » (minutes:secondes). */
export function formatClock(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

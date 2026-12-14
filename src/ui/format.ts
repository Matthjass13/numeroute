import type { Fraction } from '../logic/fraction';
import { isOperator } from '../logic/types';

/** Ajoute des espaces autour des opérateurs : « 4x9-2 » → « 4 x 9 - 2 » (le signe initial reste collé). */
export function formatExpression(expression: string): string {
  return [...expression].map((c, i) => (i > 0 && isOperator(c) ? ` ${c} ` : c)).join('');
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

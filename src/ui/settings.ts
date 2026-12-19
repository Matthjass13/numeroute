import {
  applyLevel,
  DEFAULT_SETTINGS,
  LEVEL_NAMES,
  levelOf,
  parseSettings,
  SETTING_RANGES,
  toggleOperator,
  type LevelName,
  setCount,
  type SettingCount,
  type SettingFlag,
  type Settings,
} from '../logic/settings';
import { OPERATORS, type Operator } from '../logic/types';
import type { Screen } from './screens';

/*
 * Écran Paramètres : niveau de difficulté et réglages, enregistrés dans localStorage.
 * Choisir un niveau coche ses réglages ; changer un réglage du niveau à la main affiche « Personnalisé »
 * (le niveau est retrouvé à partir des réglages : levelOf de '../logic/settings').
 */

const STORAGE_KEY = 'numeroute.settings';

export const LEVEL_LABELS: Record<LevelName, string> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  avance: 'Avancé',
};

/** Nom affiché du niveau des paramètres, « Personnalisé » si aucun ne correspond. */
export function levelLabel(settings: Settings): string {
  const level = levelOf(settings);
  return level ? LEVEL_LABELS[level] : 'Personnalisé';
}

/** Paramètres enregistrés, ou ceux par défaut (première visite, stockage indisponible ou abîmé). */
export function loadSettings(): Settings {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === null ? DEFAULT_SETTINGS : parseSettings(JSON.parse(saved));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: Settings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Stockage indisponible (navigation privée…) : les paramètres valent pour cette visite seulement
  }
}

/** Liste déroulante d'un réglage numérique, de son minimum à son maximum. */
function countSelect(key: SettingCount, label: string): string {
  const { min, max } = SETTING_RANGES[key];
  const options = Array.from({ length: max - min + 1 }, (_, i) => `<option value="${min + i}">${min + i}</option>`);
  return `<label class="setting">${label} <select data-count="${key}">${options.join('')}</select></label>`;
}

/** Case à cocher d'un réglage oui / non. */
function flagBox(key: SettingFlag, label: string): string {
  return `<label class="setting"><input type="checkbox" data-flag="${key}"> ${label}</label>`;
}

export const mountSettings: Screen = (root, navigate) => {
  root.innerHTML = `
    <main class="settings">
      <h1>Paramètres</h1>
      <fieldset class="levels">
        <legend>Niveau</legend>
        ${LEVEL_NAMES.map(
          (level) => `<label><input type="radio" name="level" value="${level}"> ${LEVEL_LABELS[level]}</label>`,
        ).join('')}
        <label><input type="radio" name="level" value="custom" disabled> Personnalisé</label>
      </fieldset>
      <fieldset>
        <legend>Opérateurs</legend>
        <div class="operators">
          ${OPERATORS.map(
            (op) => `<label class="operator"><input type="checkbox" data-operator="${op}"> ${op}</label>`,
          ).join('')}
        </div>
        <div class="flags">
          ${flagBox('parentheses', 'Parenthèses')}
          ${flagBox('powers', 'Puissances (² ³)')}
        </div>
      </fieldset>
      <fieldset>
        <legend>Cibles</legend>
        <div class="flags">
          ${flagBox('negatives', 'Négatives')}
          ${flagBox('fractions', 'Fractionnaires')}
        </div>
      </fieldset>
      <fieldset>
        <legend>Solution</legend>
        ${countSelect('minLength', 'Longueur minimale')}
        ${countSelect('maxLength', 'Longueur maximale')}
      </fieldset>
      <fieldset>
        <legend>Indices</legend>
        ${flagBox('startEndHint', 'Départ et arrivée')}
        ${flagBox('zoneHint', 'Zone')}
      </fieldset>
      <fieldset>
        <legend>Autres réglages</legend>
        ${countSelect('walls', 'Murs')}
        ${flagBox('hexagons', 'Cases hexagonales')}
      </fieldset>
      <div class="actions">
        <button class="back" type="button">Menu</button>
      </div>
    </main>
  `;
  const form = root.querySelector<HTMLElement>('.settings')!;
  let settings = loadSettings();

  /** Met les champs dans l'état de `settings`. */
  function render(): void {
    const level = levelOf(settings) ?? 'custom';
    for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="level"]')) {
      radio.checked = radio.value === level;
    }
    for (const box of form.querySelectorAll<HTMLInputElement>('[data-operator]')) {
      box.checked = settings.operators.includes(box.dataset.operator as Operator);
      // Le dernier opérateur coché ne peut pas être décoché
      box.disabled = box.checked && settings.operators.length === 1;
    }
    for (const box of form.querySelectorAll<HTMLInputElement>('[data-flag]')) {
      box.checked = settings[box.dataset.flag as SettingFlag];
    }
    for (const select of form.querySelectorAll<HTMLSelectElement>('[data-count]')) {
      select.value = String(settings[select.dataset.count as SettingCount]);
    }
  }

  form.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement | HTMLSelectElement;
    if (input.name === 'level') settings = applyLevel(settings, input.value as LevelName);
    else if (input.dataset.operator) settings = toggleOperator(settings, input.dataset.operator as Operator);
    else if (input.dataset.flag) settings = { ...settings, [input.dataset.flag]: (input as HTMLInputElement).checked };
    else if (input.dataset.count) settings = setCount(settings, input.dataset.count as SettingCount, Number(input.value));
    saveSettings(settings);
    render();
  });
  root.querySelector<HTMLButtonElement>('.back')!.addEventListener('click', () => navigate('menu'));

  render();
  return () => {};
};

import { describe, it, expect } from 'vitest';
import { translations } from '../../src/lib/stores/locale.js';

describe('hands-on copy', () => {
  it('has the rub instruction and picker copy in all six locales', () => {
    for (const code of ['en', 'it', 'ro', 'de', 'fr', 'zh']) {
      expect(translations[code].mwRub, code).toBeTruthy();
      expect(translations[code].mwPickTitle, code).toBeTruthy();
      expect(translations[code].mwNextTruck, code).toBeTruthy();
    }
  });

  it('has the progress label in all six locales', () => {
    const expected = {
      en: 'Wash progress',
      it: 'Avanzamento del lavaggio',
      ro: 'Progresul spălării',
      de: 'Waschfortschritt',
      fr: 'Progression du lavage',
      zh: '清洗进度'
    };
    for (const [code, text] of Object.entries(expected)) {
      expect(translations[code].mwProgress, code).toBe(text);
    }
  });
});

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
});

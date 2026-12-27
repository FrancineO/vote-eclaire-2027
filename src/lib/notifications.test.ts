import { describe, expect, it } from 'vitest';
import { notificationsActives, origineAction } from './notifications';

describe('notifications', () => {
  it('reste désactivé sans adresse ou avec une adresse qui n\'est pas en https', () => {
    for (const action of ['', 'pas une url', 'http://exemple.fr/serve/abc', 'javascript:alert(1)']) {
      expect(notificationsActives({ action })).toBe(false);
      expect(origineAction({ action })).toBeNull();
    }
  });

  it('active l\'inscription et n\'autorise dans la CSP que l\'origine du service', () => {
    const action = 'https://abc123.sibforms.com/serve/MUIFAxyz?a=1';
    expect(notificationsActives({ action })).toBe(true);
    expect(origineAction({ action })).toBe('https://abc123.sibforms.com');
  });
});

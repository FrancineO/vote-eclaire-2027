import { describe, expect, it } from 'vitest';
import { construireMailto, lienContact, lireParametres, type Brouillon } from './contact';

const base: Brouillon = { type: 'correction', sujet: 'Position de X sur « Retraite »', page: '/candidats/x', source: '', message: 'Il manque un point & une virgule ?' };

describe('construireMailto', () => {
  it('encode les caractères spéciaux sans casser les paramètres', () => {
    const url = construireMailto('a@b.fr', base, 'https://exemple.fr');
    const q = new URL(url).searchParams;
    expect(url.startsWith('mailto:a@b.fr?subject=')).toBe(true);
    expect(q.get('subject')).toBe('[Vote éclairé] Correction : Position de X sur « Retraite »');
    const corps = q.get('body')!;
    expect(corps).toContain('Page : https://exemple.fr/candidats/x');
    expect(corps).toContain('Il manque un point & une virgule ?');
    expect(corps).toContain('\r\n');
  });

  it('n’ajoute les lignes facultatives que si elles sont renseignées', () => {
    const sans = new URL(construireMailto('a@b.fr', { ...base, page: '' })).searchParams.get('body')!;
    expect(sans).not.toMatch(/Page :|Source :|Infos techniques :/);
    const avec = new URL(construireMailto('a@b.fr', { ...base, source: 'https://s.fr', technique: 'Firefox' })).searchParams.get('body')!;
    expect(avec).toContain('Source : https://s.fr');
    expect(avec).toContain('Infos techniques : Firefox');
  });
});

describe('lireParametres', () => {
  it('rejette un type inconnu et une page qui n’est pas un chemin du site', () => {
    expect(lireParametres('?type=pirate&page=//evil.example').type).toBe('bug');
    expect(lireParametres('?page=//evil.example').page).toBe('');
    expect(lireParametres('?page=https://evil.example').page).toBe('');
  });

  it('retrouve ce que lienContact a écrit', () => {
    const lien = lienContact({ type: 'reponse', sujet: 'Fiche de Jean & Cie', page: '/candidats/x' });
    expect(lireParametres(lien.slice(lien.indexOf('?')))).toEqual({ type: 'reponse', sujet: 'Fiche de Jean & Cie', page: '/candidats/x' });
  });
});

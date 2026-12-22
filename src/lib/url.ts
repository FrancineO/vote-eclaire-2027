/** Préfixe un chemin absolu du site avec la base de déploiement (ex. GitHub Pages en sous-dossier). */
export function u(chemin: string): string {
  if (!chemin.startsWith('/')) return chemin;
  return import.meta.env.BASE_URL.replace(/\/$/, '') + chemin;
}

import type { APIRoute, GetStaticPaths } from 'astro';
import questions from '../../data/questions.json';
import candidats from '../../data/candidats.json';
import positions from '../../data/positions.json';
import themes from '../../data/themes.json';
import axes from '../../data/axes.json';

const jeux = { questions, candidats, positions, themes, axes } as const;

export const getStaticPaths: GetStaticPaths = () => Object.keys(jeux).map((nom) => ({ params: { nom } }));

export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(jeux[params.nom as keyof typeof jeux], null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

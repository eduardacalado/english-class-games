import type { Scene } from '@/http/contracts';

export const gameRoutes = {
  intro: { path: 'abertura', label: 'Opening' },
  district: { path: 'distrito', label: 'District' },
  profile: { path: 'ficha', label: 'Tribute profile' },
  mentor: { path: 'mentor', label: 'Mentor' },
  'training-room': { path: 'treino', label: 'Training room' },
  trident: { path: 'estacao/tridente', label: 'Trident' },
  axe: { path: 'estacao/machado', label: 'Axe' },
  sword: { path: 'estacao/espada', label: 'Sword' },
  ampert: { path: 'convite', label: 'Ampert’s invitation' },
  'ampert-pause': { path: 'pausa-do-convite', label: 'After the invitation' },
  'training-pause': { path: 'pausa-do-treino', label: 'After training' },
  interview: { path: 'entrevista', label: 'Interview' },
  'sponsorship-intro': { path: 'sponsorship/introducao', label: 'Sponsorship challenge' },
  'sponsorship-quiz': { path: 'sponsorship', label: 'Sponsorship quiz' },
  'sponsorship-result': { path: 'sponsorship/resultado', label: 'Sponsorship result' },
  'arena-room': { path: 'arena', label: 'The Arena' },
  'arena-backpack': { path: 'arena/backpack', label: 'Backpack' },
  'arena-quiz': { path: 'arena/quiz', label: 'Cornucopia quiz' },
  'arena-result': { path: 'arena/result', label: 'Cornucopia result' },
  'arena-night': { path: 'arena/night', label: 'The First Night' },
  'arena-next-day': { path: 'arena/next-day', label: 'The Next Day' },
  'arena-final-battle': { path: 'arena/final-battle', label: 'The Final Battle' },
  'arena-complete': { path: 'arena/complete', label: 'End of the game' },
  'interview-complete': { path: 'entrevista/concluida', label: 'Interview complete' },
} satisfies Record<Scene, { path: string; label: string }>;

export function gamePath(scene: Scene) {
  return '/jogo/' + gameRoutes[scene].path;
}

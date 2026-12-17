/** @param {import('@/http/contracts').NextDayState | undefined} previous
 *  @param {import('@/http/contracts').NextDayState} saved */
export function roundImpact(previous, saved) {
  const completedRound = saved.phase === 'round-result' || saved.phase === 'finished';
  if (previous?.phase !== 'question' || !completedRound || previous.roundId !== saved.roundId || previous.round !== saved.round) return;
  if (saved.life === previous.life - 1) return 'tribute';
  if (saved.muttLife === previous.muttLife - 1) return 'mutt';
}

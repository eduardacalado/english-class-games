export function stationReviews({ stations, profileById, attemptOwner }) {
  function reviewAttempt(classId, stationId, attemptId, action) {
    if (!['written', 'oral', 'return', 'reopen'].includes(action)) return 'invalid';
    const station = stations.get(stationId);
    if (!station) return 'missing';
    const id = Number(attemptId);
    const owner = Number.isSafeInteger(id) && id > 0 ? attemptOwner(id, classId, station.id) : undefined;
    if (!owner || profileById.get(owner)?.station !== station.id) return 'conflict';
    const changed = action === 'reopen' ? station.reopen(classId, id) : station.review(classId, id, action);
    return changed ? 'updated' : 'conflict';
  }

  return { reviewAttempt };
}

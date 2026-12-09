import { sessionAccess } from './sessions.mjs';

export function stationAccess({ stations, profileById }) {
  return (session, stationId) => {
    const error = sessionAccess(session, 'student');
    if (error) return { error };
    const station = stations.get(stationId);
    if (!station) return { error: 'missing-station' };
    if (station.id !== profileById.get(session.profileId)?.station) {
      return { error: 'wrong-district' };
    }
    return { station };
  };
}

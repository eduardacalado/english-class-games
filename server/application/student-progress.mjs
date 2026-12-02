import { isCompleted } from '../domain/station-rules.mjs';

export function studentProgress({ baseAttributes, stations, profileById, findAmpertChoice }) {
  function stationProgress(session) {
    const attributes = baseAttributes[session.profileId];
    const progress = { combat: attributes[2], camouflage: attributes[4], completedStations: [] };
    for (const station of stations.values()) {
      const { status } = station.state(session.participant_id);
      if (status === 'approved') progress[station.reward] += 1;
      if (station.id === profileById.get(session.profileId).station && isCompleted(status)) progress.completedStations.push(station.id);
    }
    return progress;
  }

  function studentSession(session) {
    return {
      role: 'student',
      name: session.name,
      profileId: session.profileId,
      classroom: session.class_name,
      scene: session.scene,
      availableStation: profileById.get(session.profileId).station,
      ...stationProgress(session),
      ampertChoice: findAmpertChoice(session.participant_id),
    };
  }


  return { stationProgress, studentSession };
}

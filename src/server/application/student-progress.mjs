import { isCompleted } from '../domain/station-rules.mjs';

export function studentProgress({ baseAttributes, stations, profileById, findAmpertChoice, findInterview, visitedScenes, sponsorshipFor, arenaProgressFor }) {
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
    const sponsorship = sponsorshipFor(session.participant_id);
    const arenaProgress = session.scene.startsWith('arena-')
      ? arenaProgressFor(session.participant_id, profileById.get(session.profileId).district) : undefined;
    const interview = session.scene === 'interview' ? findInterview(session.participant_id) : undefined;
    return {
      ...(interview && {
        interview: { position: interview.position, question: JSON.parse(interview.questions)[interview.position - 1] },
      }),
      ...(sponsorship !== undefined && { sponsorship }),
      ...arenaProgress,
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


  function studentJourney(session) {
    const id = session.participant_id;
    const scenes = visitedScenes(id);
    const station = profileById.get(session.profileId).station;
    const lastAttempt = scenes.includes(station) ? stations.get(station).history(id)[0] : undefined;
    const interview = scenes.includes('interview-complete') ? findInterview(id) : undefined;
    return {
      scenes,
      ...(lastAttempt && { stationResult: { status: lastAttempt.status, answers: lastAttempt.answers } }),
      ...(interview && { interviewQuestions: JSON.parse(interview.questions) }),
    };
  }

  return { stationProgress, studentSession, studentJourney };
}

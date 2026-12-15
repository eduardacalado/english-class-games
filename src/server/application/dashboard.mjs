
export function dashboardQueries({ classrooms, stations, profileById, stationProgress, baseAttributes, readSnapshot, sponsorshipFor, arena }) {
  const eligibleReviews = (station, classId) =>
    station.waiting(classId).filter(({ profileId }) => profileById.get(profileId).station === station.id);
  const classroomDashboard = readSnapshot((id) => {
    const classroom = classrooms.get(id, { includeScene: true });
    if (!classroom) return undefined;
    return {
      ...classroom,
      arena: arena.arenaClassStatus(id),
      participants: classroom.participants.map((participant) => {
        const { combat, camouflage } = stationProgress({ profileId: participant.profileId, participant_id: participant.id });
        const attributes = [...baseAttributes[participant.profileId]];
        attributes[2] = combat;
        attributes[4] = camouflage;
        const sponsorship = sponsorshipFor(participant.id);
        if (sponsorship !== undefined) attributes.push(sponsorship);
        const encounters = [...stations.values()].flatMap((station) => {
          const available = station.id === profileById.get(participant.profileId).station;
          const history = station.history(participant.id);
          return available || history.length ? [{
            station: station.id, available, ...station.state(participant.id), history,
          }] : [];
        });
        return {
          ...participant,
          district: profileById.get(participant.profileId).district,
          attributes,
          encounters,
          reopenablePhase: classrooms.reopenablePhase(participant.id, Number(id)),
        };
      }),
      pending: [...stations.values()].flatMap((station) => eligibleReviews(station, id).map((item) => ({
        ...item, station: station.id, answerKey: station.answerKey, materialPending: station.materialPending,
      }))).sort((first, second) => first.id - second.id),
    };
  });

  return { eligibleReviews, classroomDashboard };
}

import { nextScene, trainingExitScene } from '../domain/progression.mjs';

export function studentActions({ store, classrooms, createSession, stationProgress, studentSession }) {
  const registerStudent = store.writeEnrollment((previousHash, joinCode, name, profileId) => {
    const enrollment = classrooms.enroll(joinCode, name, profileId);
    if (enrollment.status !== 'enrolled') return enrollment;
    return { ...enrollment, token: createSession(previousHash, enrollment.id) };
  });

  function advanceStudent(session, requestedScene) {
    const leavingTraining = session.scene === 'training-room';
    const next = leavingTraining
      ? (store.findAmpertChoice(session.participant_id) ? 'ampert-pause' : trainingExitScene(session.profileId))
      : nextScene(session.scene);
    if (requestedScene !== session.scene || !next) {
      return { error: 'This scene cannot be advanced. Refresh to resume.' };
    }
    if (leavingTraining && stationProgress(session).completedStations.length === 0) {
      return { error: 'Complete your training station before leaving.' };
    }
    const result = store.advanceScene(next, session.participant_id, session.scene);
    if (!result) {
      return { error: 'Your scene changed. Refresh to resume.' };
    }
    return { scene: next };
  }

  function answerInvitation(session, choice) {
    if (trainingExitScene(session.profileId) !== 'ampert' || !store.chooseAmpert(session.participant_id, choice)) return;
    return studentSession({ ...session, scene: 'ampert-pause' });
  }
  return { registerStudent, advanceStudent, answerInvitation };
}

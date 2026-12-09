import { drawInterview } from '../domain/interview.mjs';
import { nextScene, trainingExitScene } from '../domain/progression.mjs';

export function studentActions({ store, classrooms, createSession, profileById, profileByDistrict, stationProgress, studentSession }) {
  const registerStudent = store.writeEnrollment((previousHash, joinCode, name, profileId) => {
    const enrollment = classrooms.enroll(joinCode, name, profileId);
    if (enrollment.status !== 'enrolled') return enrollment;
    return { ...enrollment, token: createSession(previousHash, enrollment.id) };
  });

  function enrollStudent(session, previousHash, input) {
    if (session?.participant_id != null) return { status: 'registered' };
    const name = typeof input?.name === 'string' ? input.name.trim() : '';
    const joinCode = typeof input?.joinCode === 'string' ? input.joinCode.trim().toUpperCase() : '';
    const profile = profileByDistrict.get(input?.district);
    if (!name || name.length > 100 || !joinCode || !profile) return { status: 'invalid' };
    const enrollment = registerStudent(previousHash, joinCode, name, profile.id);
    if (enrollment.status !== 'enrolled') return enrollment;
    const enrolledSession = studentSession({
      participant_id: enrollment.id, name, profileId: profile.id, class_name: enrollment.classroom, scene: 'intro',
    });
    return { status: 'enrolled', token: enrollment.token, session: enrolledSession };
  }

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
  function progressInterview(session, position) {
    const id = session.participant_id;
    if (position === 0 && ['training-pause', 'ampert-pause'].includes(session.scene)) {
      const { district } = profileById.get(session.profileId);
      if (store.startInterview(id, session.scene, drawInterview(district))) {
        return studentSession({ ...session, scene: 'interview' });
      }
    }
    if (session.scene === 'interview' && Number.isInteger(position) && position >= 1 && position <= 5
      && store.stepInterview(id, position)) {
      return studentSession({ ...session, scene: position === 5 ? 'interview-complete' : 'interview' });
    }
  }

  return { enrollStudent, advanceStudent, answerInvitation, progressInterview };
}

import { json } from './result.mjs';
import { studentErrorResponse } from './access.mjs';
import { validSubmission } from '../domain/station-rules.mjs';

export function mountStationRoutes(api, { authorizeStation, stationProgress, studentSession }) {
  const route = (method, path, handle) => api[method]('/student/:station' + path, (request) => {
    const { station, error } = authorizeStation(request.session, request.params.station);
    if (error) return studentErrorResponse(error);
    return handle({ ...request, station });
  });
  const stationConflict = () => json({ error: 'This action is no longer available. Refresh to resume.' }, 409);
  function sendStationState(req) {
    const state = req.station.state(req.session.participant_id);
    return json({ ...state, ...stationProgress(req.session), materialPending: req.station.materialPending });
  }
  route('post', '/open', (req) => {
    if (!req.station.open(req.session.participant_id)) return stationConflict();
    return json(studentSession({ ...req.session, scene: req.station.id }));
  });
  route('post', '/leave', (req) => {
    if (!req.station.leave(req.session.participant_id)) return stationConflict();
    return json(studentSession({ ...req.session, scene: 'training-room' }));
  });
  route('get', '', (req) => {
    if (req.session.scene !== req.station.id) return stationConflict();
    return sendStationState(req);
  });
  route('post', '/choice', (req) => {
    const choice = req.body?.choice;
    if (choice !== 'fight' && choice !== 'escape') return json({ error: 'Invalid choice.' }, 400);
    if (!req.station.choose(req.session.participant_id, choice)) return stationConflict();
    return sendStationState(req);
  });
  route('post', '/submit', (req) => {
    const { attemptId, submission, answers } = req.body ?? {};
    if (!Number.isSafeInteger(attemptId) || !validSubmission(submission, answers, req.station.materialPending)) {
      return json({ error: 'Check your answers and try again.' }, 400);
    }
    if (!req.station.submit(req.session.participant_id, attemptId, submission, answers.map((answer) => answer.trim()))) {
      return stationConflict();
    }
    return sendStationState(req);
  });
}

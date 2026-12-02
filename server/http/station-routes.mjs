import express from 'express';
import { validSubmission } from '../domain/station-rules.mjs';

export function mountStationRoutes(api, context) {
  const { stations, profileById, stationProgress, studentSession } = context;

  const stationApi = express.Router({ mergeParams: true });
  stationApi.use((req, res, next) => {
    if (!req.session) return res.status(401).json({ error: 'Session required.' });
    if (req.session.participant_id === null) {
      return res.status(403).json({ error: 'Student access required.' });
    }
    req.station = stations.get(req.params.station);
    if (!req.station) return res.status(404).json({ error: 'Station not found.' });
    if (req.station.id !== profileById.get(req.session.profileId).station) {
      return res.status(403).json({ error: 'This station is reserved for another district.' });
    }
    next();
  });
  const stationConflict = (res) => res.status(409).json({ error: 'This action is no longer available. Refresh to resume.' });
  function sendStationState(req, res) {
    const state = req.station.state(req.session.participant_id);
    res.json({ ...state, ...stationProgress(req.session), materialPending: req.station.materialPending });
  }
  stationApi.post('/open', (req, res) => {
    if (!req.station.open(req.session.participant_id)) return stationConflict(res);
    res.json(studentSession({ ...req.session, scene: req.station.id }));
  });
  stationApi.post('/leave', (req, res) => {
    if (!req.station.leave(req.session.participant_id)) return stationConflict(res);
    res.json(studentSession({ ...req.session, scene: 'training-room' }));
  });
  stationApi.get('/', (req, res) => {
    if (req.session.scene !== req.station.id) return stationConflict(res);
    sendStationState(req, res);
  });
  stationApi.post('/choice', (req, res) => {
    const choice = req.body?.choice;
    if (choice !== 'fight' && choice !== 'escape') return res.status(400).json({ error: 'Invalid choice.' });
    if (!req.station.choose(req.session.participant_id, choice)) return stationConflict(res);
    sendStationState(req, res);
  });
  stationApi.post('/submit', (req, res) => {
    const { attemptId, submission, answers } = req.body ?? {};
    if (!Number.isSafeInteger(attemptId) || !validSubmission(submission, answers, req.station.materialPending)) {
      return res.status(400).json({ error: 'Check your answers and try again.' });
    }
    if (!req.station.submit(req.session.participant_id, attemptId, submission, answers.map((answer) => answer.trim()))) {
      return stationConflict(res);
    }
    sendStationState(req, res);
  });
  api.use('/student/:station', stationApi);
}

import express from 'express';
import { dashboardQueries } from '../application/dashboard.mjs';

export function mountAdminRoutes(api, context) {
  const { classrooms, stations, profileById, attemptOwner } = context;

  const admin = express.Router();
  admin.use((req, res, next) => {
    if (!req.session) return res.status(401).json({ error: 'Entre como professora.' });
    if (req.session.participant_id !== null) {
      return res.status(403).json({ error: 'Acesso exclusivo da professora.' });
    }
    next();
  });
  admin.get('/classes', (_req, res) => res.json(classrooms.list()));
  admin.get('/classes/:id', (req, res) => {
    const classroom = classrooms.get(req.params.id);
    if (!classroom) return res.status(404).json({ error: 'Turma não encontrada.' });
    res.json(classroom);
  });
  admin.delete('/classes/:id', (req, res) => {
    if (!classrooms.remove(req.params.id)) return res.status(404).json({ error: 'Turma não encontrada.' });
    res.sendStatus(204);
  });
  admin.post('/classes', (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) {
      return res.status(400).json({ error: 'Informe um nome de até 100 caracteres.' });
    }
    res.status(201).json(classrooms.create(name));
  });
  const { eligibleReviews, classroomDashboard } = dashboardQueries(context);
  admin.get('/classes/:id/dashboard', (req, res) => {
    const dashboard = classroomDashboard(req.params.id);
    if (!dashboard) return res.status(404).json({ error: 'Turma não encontrada.' });
    res.json(dashboard);
  });
  admin.get('/classes/:id/:station', (req, res) => {
    const station = stations.get(req.params.station);
    if (!station) return res.status(404).json({ error: 'Estação não encontrada.' });
    res.json(eligibleReviews(station, req.params.id).map((item) => ({
      ...item, answerKey: station.answerKey, materialPending: station.materialPending,
    })));
  });
  admin.post('/classes/:id/:station/:attemptId', (req, res) => {
    const action = req.body?.action;
    if (!['written', 'oral', 'return', 'reopen'].includes(action)) {
      return res.status(400).json({ error: 'Selecione uma ação de revisão válida.' });
    }
    const station = stations.get(req.params.station);
    if (!station) return res.status(404).json({ error: 'Estação não encontrada.' });
    const attemptId = Number(req.params.attemptId);
    const owner = Number.isSafeInteger(attemptId) && attemptId > 0
      ? attemptOwner(attemptId, req.params.id, station.id) : undefined;
    const changed = owner && profileById.get(owner).station === station.id && (action === 'reopen'
      ? station.reopen(req.params.id, attemptId)
      : station.review(req.params.id, attemptId, action));
    if (!changed) {
      return res.status(409).json({ error: 'O envio já foi revisado ou esta ação não se aplica.' });
    }
    res.sendStatus(204);
  });
  api.use('/admin', admin);
}

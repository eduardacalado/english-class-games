import { json, noContent } from './result.mjs';
import { sessionAccess } from '../application/sessions.mjs';
import { teacherErrorResponse } from './access.mjs';
import { dashboardQueries } from '../application/dashboard.mjs';

export function mountAdminRoutes(api, context) {
  const { classrooms, stations, reviewAttempt } = context;

  const route = (method, path, handle) => api[method]('/admin' + path, (request) => {
    return teacherErrorResponse(sessionAccess(request.session, 'teacher')) ?? handle(request);
  });
  route('get', '/classes', () => json(classrooms.list()));
  route('get', '/classes/:id', (req) => {
    const classroom = classrooms.get(req.params.id);
    if (!classroom) return json({ error: 'Turma não encontrada.' }, 404);
    return json(classroom);
  });
  route('delete', '/classes/:id', (req) => {
    if (!classrooms.remove(req.params.id)) return json({ error: 'Turma não encontrada.' }, 404);
    return noContent();
  });
  route('delete', '/classes/:id/participants/:participantId/progress', (req) => {
    const classId = Number(req.params.id);
    const participantId = Number(req.params.participantId);
    if (!Number.isSafeInteger(classId) || !Number.isSafeInteger(participantId)) {
      return json({ error: 'Aluno não encontrado nesta turma.' }, 404);
    }
    const result = classrooms.clearStudentProgress(classId, participantId);
    if (!result) return json({ error: 'Aluno não encontrado nesta turma.' }, 404);
    if (result === 'arena-in-progress') return json({ error: 'Aguarde o fim da rodada da Arena.' }, 409);
    return noContent();
  });
  route('post', '/classes/:id/participants/:participantId/reopen-latest-phase', (req) => {
    const classId = Number(req.params.id);
    const participantId = Number(req.params.participantId);
    if (!Number.isSafeInteger(classId) || !Number.isSafeInteger(participantId)) {
      return json({ error: 'Aluno não encontrado nesta turma.' }, 404);
    }
    const result = classrooms.reopenLatestPhase(classId, participantId);
    if (result === undefined) return json({ error: 'Aluno não encontrado nesta turma.' }, 404);
    if (result === false) return json({ error: 'Não há uma fase concluída para reabrir neste aluno.' }, 409);
    return json(result);
  });
  route('post', '/classes', (req) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) {
      return json({ error: 'Informe um nome de até 100 caracteres.' }, 400);
    }
    return json(classrooms.create(name), 201);
  });
  const { eligibleReviews, classroomDashboard } = dashboardQueries(context);
  route('get', '/classes/:id/dashboard', (req) => {
    const dashboard = classroomDashboard(req.params.id);
    if (!dashboard) return json({ error: 'Turma não encontrada.' }, 404);
    return json(dashboard);
  });
  route('get', '/classes/:id/:station', (req) => {
    const station = stations.get(req.params.station);
    if (!station) return json({ error: 'Estação não encontrada.' }, 404);
    return json(eligibleReviews(station, req.params.id).map((item) => ({
      ...item, answerKey: station.answerKey, materialPending: station.materialPending,
    })));
  });
  route('post', '/classes/:id/:station/:attemptId', (req) => {
    const { id, station, attemptId } = req.params;
    const result = reviewAttempt(id, station, attemptId, req.body?.action);
    if (result === 'invalid') return json({ error: 'Selecione uma ação de revisão válida.' }, 400);
    if (result === 'missing') return json({ error: 'Estação não encontrada.' }, 404);
    if (result === 'conflict') return json({ error: 'O envio já foi revisado ou esta ação não se aplica.' }, 409);
    return noContent();
  });
}

import { sessionAccess } from '../application/sessions.mjs';
import { studentErrorResponse, teacherErrorResponse } from './access.mjs';
import { json } from './result.mjs';

export function mountArenaRoutes(api, arena, classrooms) {
  const student = (method, suffix, action) => api[method]('/student/arena' + suffix, ({ session, body, receivedAt }) => {
    const accessError = studentErrorResponse(sessionAccess(session, 'student'));
    if (accessError) return accessError;
    const result = action(session, body, receivedAt);
    if (result.error) return json({ error: result.error }, result.status);
    return json(result);
  });
  student('get', '', arena.readArena);
  student('post', '/enter', arena.enterArena);
  student('post', '/presence', arena.arenaPresence);
  student('post', '/backpack', arena.pickBackpack);
  student('post', '/quiz/start', arena.startArenaQuiz);
  student('post', '/quiz/answer', arena.answerArenaQuiz);
  student('get', '/night', arena.readNight);
  student('post', '/night/enter', arena.enterNight);
  student('post', '/night/choice', arena.chooseNight);
  student('post', '/night/answer', arena.answerNight);
  student('post', '/night/continue', arena.completeNight);
  student('get', '/next-day', arena.readNextDay);
  student('post', '/next-day/reveal', arena.revealNextDay);
  student('post', '/next-day/round', arena.startNextDayRound);
  student('post', '/next-day/answer', arena.answerNextDay);
  student('post', '/next-day/continue', arena.completeNextDay);
  student('get', '/final-battle', arena.readFinalBattle);
  student('post', '/final-battle/answer', arena.answerFinalBattle);
  student('post', '/final-battle/bomb', arena.useFinalBattleBomb);

  api.post('/admin/classes/:id/arena/start', ({ session, params }) => {
    const accessError = teacherErrorResponse(sessionAccess(session, 'teacher'));
    if (accessError) return accessError;
    const classId = Number(params.id);
    if (!Number.isSafeInteger(classId) || !classrooms.get(classId)) return json({ error: 'Turma não encontrada.' }, 404);
    const result = arena.startArenaRound(classId);
    if (result.error) return json({ error: result.error }, result.status);
    return json(result);
  });
}

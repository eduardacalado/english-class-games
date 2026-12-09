import { json } from './result.mjs';
import { sessionAccess } from '../application/sessions.mjs';
import { studentErrorResponse } from './access.mjs';

export function mountProgressRoutes(api, { advanceStudent, answerInvitation, progressInterview }) {
  api.post('/student/advance', (req) => {
    const session = req.session;
    const accessError = studentErrorResponse(sessionAccess(session, 'student'));
    if (accessError) return accessError;
    const result = advanceStudent(session, req.body?.scene);
    if (result.error) return json(result, 409);
    return json(result);
  });

  api.post('/student/interview', (req) => {
    const session = req.session;
    const accessError = studentErrorResponse(sessionAccess(session, 'student'));
    if (accessError) return accessError;
    const updated = progressInterview(session, req.body?.position);
    if (!updated) return json({ error: 'The interview has changed. Refresh to resume.' }, 409);
    return json(updated);
  });

  api.post('/student/ampert/choice', (req) => {
    const session = req.session;
    const accessError = studentErrorResponse(sessionAccess(session, 'student'));
    if (accessError) return accessError;
    const choice = req.body?.choice;
    if (choice !== 'accept' && choice !== 'decline') {
      return json({ error: 'Invalid choice.' }, 400);
    }
    const updated = answerInvitation(session, choice);
    if (!updated) return json({ error: 'This invitation is no longer available. Refresh to resume.' }, 409);
    return json(updated);
  });
}

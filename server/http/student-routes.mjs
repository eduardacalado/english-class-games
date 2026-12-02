export function mountStudentRoutes(api, context) {
  const { profileByDistrict, registerStudent, cookieName, cookieOptions, maxAge, studentSession, sessionHash, advanceStudent, answerInvitation, progressInterview } = context;

  api.post('/register/student', (req, res) => {
    if (req.session?.participant_id != null) {
      return res.status(409).json({ error: 'You are already registered. Sign out to register another student.' });
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const joinCode = typeof req.body?.joinCode === 'string' ? req.body.joinCode.trim().toUpperCase() : '';
    const profile = profileByDistrict.get(req.body?.district);
    if (!name || name.length > 100 || !joinCode || !profile) {
      return res.status(400).json({ error: 'Enter your class registration code and name, then choose a district.' });
    }
    const enrollment = registerStudent(sessionHash(req), joinCode, name, profile.id);
    if (enrollment.status === 'missing') return res.status(404).json({ error: 'Class registration code not found.' });
    if (enrollment.status === 'full') return res.status(409).json({ error: 'This class already has three students.' });
    res.cookie(cookieName, enrollment.token, { ...cookieOptions, maxAge });
    res.status(201).json(studentSession({
      participant_id: enrollment.id, name, profileId: profile.id, class_name: enrollment.classroom, scene: 'intro',
    }));
  });

  api.get('/session', (req, res) => {
    const session = req.session;
    if (!session) return res.status(401).json({ error: 'Session required.' });
    if (session.participant_id === null) return res.json({ role: 'teacher' });
    res.json(studentSession(session));
  });

  api.post('/student/advance', (req, res) => {
    const session = req.session;
    if (!session) return res.status(401).json({ error: 'Session required.' });
    if (session.participant_id === null) {
      return res.status(403).json({ error: 'Student access required.' });
    }
    const result = advanceStudent(session, req.body?.scene);
    if (result.error) return res.status(409).json(result);
    res.json(result);
  });

  api.post('/student/interview', (req, res) => {
    const session = req.session;
    if (!session) return res.status(401).json({ error: 'Session required.' });
    if (session.participant_id === null) return res.status(403).json({ error: 'Student access required.' });
    const updated = progressInterview(session, req.body?.position);
    if (!updated) return res.status(409).json({ error: 'The interview has changed. Refresh to resume.' });
    return res.json(updated);
  });

  api.post('/student/ampert/choice', (req, res) => {
    const session = req.session;
    if (!session) return res.status(401).json({ error: 'Session required.' });
    if (session.participant_id === null) return res.status(403).json({ error: 'Student access required.' });
    const choice = req.body?.choice;
    if (choice !== 'accept' && choice !== 'decline') {
      return res.status(400).json({ error: 'Invalid choice.' });
    }
    const updated = answerInvitation(session, choice);
    if (!updated) return res.status(409).json({ error: 'This invitation is no longer available. Refresh to resume.' });
    res.json(updated);
  });
}

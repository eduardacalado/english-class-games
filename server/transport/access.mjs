import { json } from './result.mjs';

const studentErrors = {
  'missing-session': json({ error: 'Session required.' }, 401),
  'wrong-role': json({ error: 'Student access required.' }, 403),
  'missing-station': json({ error: 'Station not found.' }, 404),
  'wrong-district': json({ error: 'This station is reserved for another district.' }, 403),
};
const teacherErrors = {
  'missing-session': json({ error: 'Entre como professora.' }, 401),
  'wrong-role': json({ error: 'Acesso exclusivo da professora.' }, 403),
};

export const studentErrorResponse = (reason) => studentErrors[reason];
export const teacherErrorResponse = (reason) => teacherErrors[reason];

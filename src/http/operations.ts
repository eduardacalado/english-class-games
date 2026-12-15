import { api } from './client';
import type { Classroom, Dashboard, ReviewAction, Scene, Session, StationState, StudentSession, AmpertChoice, StationId, SponsorshipState, StudentJourney, ArenaState, BackpackId } from './contracts';

const classPath = (id: number) => '/admin/classes/' + id;
const stationPath = (station: StationId) => '/student/' + station;

export const getSession = () => api<Session>('/session');
export const loginSession = (role: Session['role'], body: object) => api('/login/' + role, body);
export const logoutSession = () => api('/logout', {});
export const registerStudent = (body: object) => api<StudentSession>('/register/student', body);
export const progressInterview = (position: number) => api<StudentSession>('/student/interview', { position });
export const chooseAmpert = (choice: AmpertChoice) => api<StudentSession>('/student/ampert/choice', { choice });
export const advanceScene = (scene: Scene) => api<{ scene: Scene }>('/student/advance', { scene });
export const navigateStation = (station: StationId, action: 'open' | 'leave') => api<StudentSession>(stationPath(station) + '/' + action, {});
export const getStation = (station: StationId) => api<StationState>(stationPath(station));
export const updateStation = (station: StationId, path: string, body: object) => api<StationState>(stationPath(station) + path, body);
export const listClasses = () => api<Classroom[]>('/admin/classes');
export const createClass = (name: FormDataEntryValue | null) => api<Classroom>('/admin/classes', { name });
export const getClass = (id: number) => api<Classroom>(classPath(id));
export const deleteClass = (id: number) => api(classPath(id), undefined, 'DELETE');
export const getDashboard = (id: number) => api<Dashboard>(classPath(id) + '/dashboard');
export const clearStudentProgress = (classId: number, studentId: number) =>
  api(classPath(classId) + '/participants/' + studentId + '/progress', undefined, 'DELETE');
export const reopenLatestStudentPhase = (classId: number, studentId: number) =>
  api<{ phase: 'training' | 'interview' | 'sponsorship'; scene: Scene }>(
    classPath(classId) + '/participants/' + studentId + '/reopen-latest-phase', {}, 'POST',
  );
export const reviewAttempt = (classId: number, station: StationId, id: number, action: ReviewAction) =>
  api(classPath(classId) + '/' + station + '/' + id, { action });

export const getStudentJourney = () => api<StudentJourney>('/student/journey');

export const getSponsorship = () => api<SponsorshipState>('/student/sponsorship');
export const startSponsorship = () => api<SponsorshipState>('/student/sponsorship/start', {});
export const answerSponsorship = (position: number, option: string) =>
  api<SponsorshipState>('/student/sponsorship/answer', { position, option });

const arenaPath = '/student/arena';
export const enterArena = () => api<ArenaState>(arenaPath + '/enter', {});
export const getArena = () => api<ArenaState>(arenaPath);
export const markArenaPresence = () => api<ArenaState>(arenaPath + '/presence', {});
export const startArenaRound = (classId: number) => api(classPath(classId) + '/arena/start', {});
export const pickArenaBackpack = (roundId: number, backpackId: BackpackId) =>
  api<ArenaState>(arenaPath + '/backpack', { roundId, backpackId });
export const startArenaQuiz = (roundId: number) =>
  api<ArenaState>(arenaPath + '/quiz/start', { roundId });
export const answerArenaQuiz = (roundId: number, position: number, option: string) =>
  api<ArenaState>(arenaPath + '/quiz/answer', { roundId, position, option });

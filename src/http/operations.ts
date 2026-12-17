import { api } from './client';
import type { Classroom, Dashboard, ReviewAction, Scene, Session, StationState, StudentSession, AmpertChoice, StationId, SponsorshipState, StudentJourney, ArenaState, BackpackId, NightChoice, NightState, NextDayState, FinalBattleState } from './contracts';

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
  api<{ phase: NonNullable<Dashboard['participants'][number]['reopenablePhase']>; scene: Scene }>(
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

const nightPath = arenaPath + '/night';
export const getFirstNight = () => api<NightState>(nightPath);
export const enterFirstNight = (roundId: number) => api<NightState>(nightPath + '/enter', { roundId });
export const chooseFirstNight = (roundId: number, choice: NightChoice) =>
  api<NightState>(nightPath + '/choice', { roundId, choice });
export const answerFirstNight = (roundId: number, position: number, option: string) =>
  api<NightState>(nightPath + '/answer', { roundId, position, option });
export const completeFirstNight = (roundId: number) =>
  api<{ scene: 'arena-next-day' | 'arena-complete' }>(nightPath + '/continue', { roundId });

const nextDayPath = arenaPath + '/next-day';
export const getNextDay = () => api<NextDayState>(nextDayPath);
export const revealMutt = (roundId: number) => api<NextDayState>(nextDayPath + '/reveal', { roundId });
export const startMuttRound = (roundId: number, round: number) =>
  api<NextDayState>(nextDayPath + '/round', { roundId, round });
export const answerMuttQuestion = (roundId: number, round: number, position: number, option: string) =>
  api<NextDayState>(nextDayPath + '/answer', { roundId, round, position, option });
export const completeNextDay = (roundId: number) =>
  api<{ scene: 'arena-final-battle' }>(nextDayPath + '/continue', { roundId });

const finalBattlePath = arenaPath + '/final-battle';
export const getFinalBattle = () => api<FinalBattleState>(finalBattlePath);
export const answerFinalBattle = (roundId: number, turn: number, position: number, option: string) =>
  api<FinalBattleState>(finalBattlePath + '/answer', { roundId, turn, position, option });
export const useFinalBattleBomb = (roundId: number) =>
  api<FinalBattleState>(finalBattlePath + '/bomb', { roundId });

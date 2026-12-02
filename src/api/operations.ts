import { api } from './client';
import type { Classroom, Dashboard, ReviewAction, Scene, Session, StationState, StudentSession, AmpertChoice } from './contracts';
import type { StationId } from '../content/station-content';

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
export const reviewAttempt = (classId: number, station: StationId, id: number, action: ReviewAction) =>
  api(classPath(classId) + '/' + station + '/' + id, { action });

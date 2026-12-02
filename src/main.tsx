import { createRoot } from 'react-dom/client';
import './app/base.css';
import { StudentPage } from './pages/StudentPage';
import { TeacherPage } from './pages/TeacherPage';

const teacher = window.location.pathname === '/professora';
document.documentElement.lang = teacher ? 'pt-BR' : 'en';
createRoot(document.getElementById('root')!).render(teacher ? <TeacherPage /> : <StudentPage />);

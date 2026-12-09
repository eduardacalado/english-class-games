import { createRoot } from 'react-dom/client';
import './app/base.css';
import { StudentPage } from './pages/student';
import { TeacherPage } from './pages/teacher';

const teacher = window.location.pathname === '/professora';
document.documentElement.lang = teacher ? 'pt-BR' : 'en';
createRoot(document.getElementById('root')!).render(teacher ? <TeacherPage /> : <StudentPage />);

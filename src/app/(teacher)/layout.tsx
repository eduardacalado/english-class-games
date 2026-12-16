import type { Viewport } from 'next';
import type { ReactNode } from 'react';
import '@/styles/base.css';
import './teacher.css';

export const metadata = { title: 'English Class' };

export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', interactiveWidget: 'resizes-content',
};

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <html lang="pt-BR"><body className="teacher-theme">{children}</body></html>;
}

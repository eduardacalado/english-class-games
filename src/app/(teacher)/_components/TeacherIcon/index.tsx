import type { ComponentProps } from 'react';

const paths = {
  bird: 'M2 14c4 1 6-4 8-5l2 2c2-4 5-7 10-8-1 5-4 9-8 11l1 4-3-2-3 5v-5c-2 2-5 2-7 1Z',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2h14Zm6 0v-2a4 4 0 0 0-4-4M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm3-4a4 4 0 0 1 0 8',
  power: 'M12 2v9M6 6a9 9 0 1 0 12 0',
  eye: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  eyeOff: 'm3 3 18 18M9 6.5c1-.3 2-.5 3-.5 6 0 10 6 10 6s-1.2 1.8-3.4 3.4M6.1 8.2C3.6 9.9 2 12 2 12s4 6 10 6c1.1 0 2.2-.2 3.2-.6',
  copy: 'M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-2M9 3h7l4 4v9H9z',
  arena: 'M2 21h20v-9c0-3-4.5-5-10-5s-10 2-10 5v9Zm0-5c0-3 4.5-5 10-5s10 2 10 5M7 21v-4m5 4v-5m5 5v-4M12 7V2l5 2-5 1',
  check: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 7-7',
  trash: 'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  chevron: 'm9 5 7 7-7 7',
} as const;

export function TeacherIcon({ name, ...props }: ComponentProps<'svg'> & { name: keyof typeof paths }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]} /></svg>;
}

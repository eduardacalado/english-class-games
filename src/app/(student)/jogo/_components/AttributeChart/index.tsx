import { attributeLabels } from '@/content/profiles';

export function AttributeChart({ values, life, sponsorship }: {
  values: readonly number[];
  life?: number;
  sponsorship?: number;
}) {
  const attributes = [
    ...(life !== undefined ? [{ label: 'Life', value: life, icon: 'heart' }] : []),
    ...attributeLabels.map((label, index) => ({ label, value: values[index], icon: label })),
    ...(sponsorship !== undefined ? [{ label: 'Sponsorship', value: sponsorship, icon: 'sponsorship' }] : []),
  ];
  const columns = [attributes.slice(0, 4), attributes.slice(4)];

  const icons: Record<string, string> = {
    heart: 'M12 21s-8-4.6-8-11a4.5 4.5 0 0 1 8-2.9A4.5 4.5 0 0 1 20 10c0 6.4-8 11-8 11Z',
    Swimming: 'M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    'Physical strength': 'M4 9v6m4-9v12m8-12v12m4-9v6M8 12h8',
    Combat: 'm5 4 14 16M19 4 5 20M3 3l4 1-3 3Zm18 0-4 1 3 3ZM3 21l4-1-3-3Zm18 0-4-1 3-3Z',
    Speed: 'M13 3 5 14h6l-1 7 9-12h-6l1-6Z',
    Camouflage: 'M20 4C11 4 5 8 5 15a5 5 0 0 0 5 5c7 0 10-7 10-16ZM5 19l8-8',
    sponsorship: 'm3 7 3-3 5 2 2-1 5 2 3-3 2 3-3 6-3-1-1 5-5 3-6-6-2-7Zm6-1-3 4 4 2 3-3 5 3',
  };

  return <div aria-label={life === undefined ? 'Training attributes' : 'Tribute stats'} className="grid grid-cols-1 gap-y-1 sm:grid-cols-2 sm:gap-x-4">
    {columns.map((column, index) => <ul key={index} className={`m-0 grid list-none content-start gap-1 p-0 text-sm ${index === 1 ? 'sm:border-s sm:border-primary/70 sm:ps-3' : ''}`}>
      {column.map(({ label, value, icon }) => <li key={label} className="grid min-w-0 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-2">
        <svg aria-hidden="true" className="size-6 text-primary" viewBox="0 0 24 24" fill="currentColor">
          <path d={icons[icon]} />
        </svg>
        <span className="min-w-0 truncate">{label}</span>
        <strong className="text-primary tabular-nums">{value}</strong>
      </li>)}
    </ul>)}
  </div>;
}

import { attributeLabels } from '@/content/profiles';
import { styles } from './style';

export function AttributeChart({ values, life, sponsorship }: {
  values: readonly number[];
  life?: number;
  sponsorship?: number;
}) {
  const maximum = Math.max(3, ...values);
  const attributes: { label: string; value: number; maximum: number }[] =
    attributeLabels.map((label, index) => ({ label, value: values[index], maximum }));
  if (life !== undefined) attributes.unshift({ label: 'Life', value: life, maximum: 7 });
  if (sponsorship !== undefined) attributes.push({ label: 'Sponsorship', value: sponsorship, maximum: Math.max(3, sponsorship) });
  const label = life === undefined ? 'Training attributes' : 'Attributes';

  return <ul className={styles['attributes']} aria-label={label}>
    {attributes.map(({ label, value, maximum }) => {
      return <li key={label}>
        <span>{label}</span>
        <span className={styles['attribute-track']} aria-hidden="true">
          <span className={styles['attribute-bar']} data-score={Math.min(3, value)} style={{ width: `${value / maximum * 100}%` }} />
        </span>
        <strong>{value}</strong>
      </li>;
    })}
  </ul>;
}

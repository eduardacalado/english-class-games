import { attributeLabels } from '../../../content/profiles';
import { styles } from './style';

export function AttributeChart({ values }: { values: readonly number[] }) {
  const maximum = Math.max(3, ...values);
  return <ul className={styles['attributes']} aria-label="Training attributes">
    {attributeLabels.map((label, index) => {
      const value = values[index];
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

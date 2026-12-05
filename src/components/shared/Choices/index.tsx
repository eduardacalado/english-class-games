import { Button } from '../../ui';
import { styles } from './style';

type Choice = { label: string; onChoose: () => void };
export function Choices({ options, disabled }: { options: readonly Choice[]; disabled?: boolean }) {
  return <div className={styles['story-actions']}>
    {options.map(({ label, onChoose }, index) =>
      <Button variant={index === options.length - 1 ? "primary" : "secondary"} key={label} type="button" disabled={disabled} onClick={onChoose}>{label}</Button>
    )}
  </div>;
}

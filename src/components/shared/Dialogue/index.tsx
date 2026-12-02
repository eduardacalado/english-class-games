import { styles } from './style';

export function Dialogue({ speaker, children }: { speaker: string; children: string }) {
  return <figure className={styles['dialogue']}>
    <figcaption>{speaker}</figcaption>
    <blockquote><p>{children}</p></blockquote>
  </figure>;
}

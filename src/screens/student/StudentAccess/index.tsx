import type { FormEventHandler } from 'react';
import { Button, Input, Label } from '../../../components/ui';
import { styles } from './style';

type StudentAccessProps = {
  busy: boolean;
  login: FormEventHandler<HTMLFormElement>;
  switchEntry: () => void;
};

export function StudentAccess({ busy, login, switchEntry }: StudentAccessProps) {
  return <>
    <h1>Join your class</h1>
    <form onSubmit={login}>
      <Label>Access code <Input
        name="code"
        type="text"
        autoComplete="off"
        autoCapitalize="characters"
        required
      /></Label>
      <Button disabled={busy}>Join</Button>
    </form>
    <div className={styles['story-actions']}>
      <Button type="button" disabled={busy} variant="secondary" onClick={switchEntry}>Register for the first time</Button>
      <a className={styles['teacher-access']} href="/professora">Teacher access</a>
    </div>
  </>;
}

import type { FormEventHandler } from 'react';
import { Button, Input, Label } from '../../../components/ui';
import { profiles } from '../../../content/profiles';
import { styles } from './style';

type StudentRegistrationProps = {
  busy: boolean;
  register: FormEventHandler<HTMLFormElement>;
  switchEntry: () => void;
};

export function StudentRegistration({ busy, register, switchEntry }: StudentRegistrationProps) {
  return <>
    <h1>Register for your class</h1>
    <form className={styles['enrollment-form']} onSubmit={register}>
      <Label>Class registration code <Input name="joinCode" required autoCapitalize="characters" autoComplete="off" /></Label>
      <Label>Your name <Input name="name" required maxLength={100} autoComplete="name" /></Label>
      <Label>District <select name="district" defaultValue="" required>
        <option value="" disabled>Choose a district</option>
        {Object.values(profiles).map(({ district, industry }) =>
          <option key={district} value={district}>District {district} · {industry}</option>
        )}
      </select></Label>
      <div className={styles['story-actions']}>
        <Button disabled={busy}>Save and join</Button>
        <Button type="button" disabled={busy} variant="secondary" onClick={switchEntry}>Back to sign in</Button>
      </div>
    </form>
  </>;
}

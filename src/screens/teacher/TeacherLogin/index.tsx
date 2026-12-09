import type { FormEventHandler } from 'react';
import { Alert, Button, Card, Input, Label } from '../../../components/ui';
import { styles } from './style';

type TeacherLoginProps = {
  busy: boolean;
  error: string;
  login: FormEventHandler<HTMLFormElement>;
};

export function TeacherLogin({ busy, error, login }: TeacherLoginProps) {
  return <Card className={styles.entryCard}>
    <h1>Acesso da professora</h1>
    <form onSubmit={login}>
      <Label>Senha <Input name="password" type="password" autoComplete="current-password" autoCapitalize="none" required /></Label>
      <Button disabled={busy}>Entrar</Button>
    </form>
    {error && <Alert>{error}</Alert>}
    <nav><a href="/">Entrada do aluno</a></nav>
  </Card>;
}

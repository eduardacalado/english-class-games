import type { FormEventHandler } from 'react';
import { Alert, Button, Input, Label } from '@/components/ui';

type TeacherLoginProps = {
  busy: boolean;
  error: string;
  login: FormEventHandler<HTMLFormElement>;
};

export function TeacherLogin({ busy, error, login }: TeacherLoginProps) {
  return <div className="teacher-hero grid min-h-[calc(100dvh-3.5rem)] items-center px-4 py-10">
    <section className="teacher-frame mx-auto w-full max-w-md p-6 sm:p-9">
      <h1 className="mt-0 mb-3 text-3xl text-foreground">Acesso da professora</h1>
      <span className="teacher-rule mb-6 flex" aria-hidden="true">◇</span>
      <form onSubmit={login} className="grid gap-4">
        <Label className="grid gap-2">Senha
          <Input name="password" type="password" autoComplete="current-password" autoCapitalize="none" required />
        </Label>
        <Button disabled={busy}>Entrar</Button>
      </form>
      {error && <Alert>{error}</Alert>}
    </section>
  </div>;
}

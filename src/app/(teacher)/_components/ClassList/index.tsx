import type { FormEvent } from 'react';
import layout from '@/styles/entry.module.css';
import { Button, ButtonLink, Input, Label, Card } from '@/components/ui';
import type { Classroom } from '@/http/contracts';

interface ClassListProps {
  classes: Classroom[];
  busy: boolean;
  onCreate: (event: FormEvent<HTMLFormElement>) => void;
}

export function ClassList({ classes, busy, onCreate }: ClassListProps) {
  return <>
    <h1>Turmas</h1>
    <Card>
      <h2>Nova turma</h2>
      <form onSubmit={onCreate}>
        <Label>Nome da turma <Input name="name" required maxLength={100} /></Label>
        <Button disabled={busy}>Criar turma</Button>
      </form>
    </Card>
    {classes.length > 0 && <ul className={layout.classList}>
      {classes.map((item) => <li key={item.id}>
        <strong>{item.name}</strong>
        <ButtonLink aria-label={`Retomar ${item.name}`} href={`/professora/turmas/${item.id}`}>Retomar</ButtonLink>
      </li>)}
    </ul>}
  </>;
}

import Link from 'next/link';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Button, Input, Label } from '@/components/ui';
import type { Classroom } from '@/http/contracts';
import { TeacherIcon } from '../TeacherIcon';

interface ClassListProps {
  classes: Classroom[];
  isLoadingClasses: boolean;
  busy: boolean;
  selectedId?: number;
  initiallyOpen?: boolean;
  actions?: ReactNode;
  onCreate: (event: FormEvent<HTMLFormElement>) => void;
}

export function ClassList({ classes, isLoadingClasses, busy, selectedId, initiallyOpen = false, actions, onCreate }: ClassListProps) {
  const [expanded, setExpanded] = useState(initiallyOpen);

  return <aside aria-label="Turmas" className="teacher-frame flex min-w-0 flex-col px-4 py-4 lg:min-h-[calc(100dvh-5.5rem)] lg:p-5">
    <h2 className="m-0 font-serif text-[1.75rem] text-foreground">
      <span className="hidden lg:block">Turmas</span>
      <button type="button" aria-expanded={expanded} aria-controls="teacher-class-list"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-1 text-left text-inherit lg:hidden">
        Turmas <TeacherIcon name="chevron" className={expanded ? 'size-5 rotate-90 text-primary' : 'size-5 text-primary'} />
      </button>
    </h2>
    <div id="teacher-class-list" className={expanded ? 'flex min-w-0 flex-1 flex-col' : 'hidden min-w-0 flex-1 flex-col lg:flex'}>
      <span aria-hidden="true" className="teacher-rule my-2 flex lg:mb-4">◇</span>
      <form onSubmit={onCreate} className="grid gap-2.5">
        <Label className="grid gap-1.5 text-sm">Nome da turma <Input name="name" required maxLength={100} /></Label>
        <Button disabled={busy}><span aria-hidden="true" className="mr-2 text-xl leading-none">+</span>Criar turma</Button>
      </form>
      <nav aria-label="Turmas cadastradas" className="mt-5">
        {isLoadingClasses ? <p role="status" className="text-sm text-[var(--capital-muted)]">Carregando turmas…</p>
          : classes.length === 0 && <p className="text-sm text-[var(--capital-muted)]">Nenhuma turma cadastrada.</p>}
        <ul className="m-0 grid max-h-68 list-none gap-2 overflow-y-auto p-0">
          {classes.map((classroom) => {
            const selected = classroom.id === selectedId;
            return <li key={classroom.id}>
              <Link aria-current={selected ? 'page' : undefined}
                aria-label={selected ? classroom.name : `Retomar ${classroom.name}`}
                href={`/professora/turmas/${classroom.id}`}
                className={`w-full gap-2 rounded-sm border border-solid px-3 py-2 font-serif text-foreground! no-underline hover:border-primary ${selected
                  ? 'border-primary bg-[#49191c]' : 'border-border bg-[#15120f]'}`}>
                <strong className="min-w-0 flex-1 [overflow-wrap:anywhere]">{classroom.name}</strong>
                {!selected && <span className="text-xs text-primary">Retomar</span>}
                <TeacherIcon name="chevron" className="size-4 shrink-0 text-primary" />
              </Link>
            </li>;
          })}
        </ul>
      </nav>
      <div aria-hidden="true" className="teacher-capital my-3 hidden min-h-65 flex-1 lg:mx-[-1.2rem] lg:block" />
      {actions && <div className="mt-4 lg:mt-auto">{actions}</div>}
    </div>
  </aside>;
}

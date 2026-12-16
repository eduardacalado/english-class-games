import type { FormEventHandler } from 'react';
import { Button, Input, Label } from '@/components/ui';

const buttonClass = 'relative isolate min-h-[clamp(2.9rem,7.3vh,4.15rem)]! rounded-none! border-0! bg-transparent! font-extrabold!';

type StudentAccessProps = {
  busy: boolean;
  login: FormEventHandler<HTMLFormElement>;
  switchEntry: () => void;
};

export function StudentAccess({ busy, login, switchEntry }: StudentAccessProps) {
  return <>
    <form className="mt-[clamp(1.05rem,4vh,2.25rem)] grid gap-[clamp(.6rem,1.6vh,1rem)]" onSubmit={login}>
      <Label className="grid gap-[.45rem] text-[clamp(.95rem,1.5vw,1.25rem)] font-semibold">
        Access code
        <span className="relative grid bg-[#cb9553] p-px [clip-path:var(--access-cut)] focus-within:bg-[#ffe1a4]">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
            strokeLinecap="round" strokeLinejoin="round"
            className="pointer-events-none absolute start-[.9rem] top-1/2 z-1 w-[clamp(1.15rem,2vw,1.7rem)] -translate-y-1/2 text-(--access-gold)">
            <path d="M14.6 3.2a5.8 5.8 0 0 0-5.4 7.9L2.5 18v3.5H6v-2.3h2.3v-2.4l3.3-3.3a5.8 5.8 0 1 0 3-10.3Z" />
            <circle cx="16.3" cy="7.5" r="1.5" />
          </svg>
          <Input className="w-full min-h-[clamp(2.75rem,6.35vh,3.65rem)]! rounded-none! border-0! bg-[#100d0b]! ps-[clamp(2.55rem,4vw,3.35rem)]! text-(--access-ink)! caret-(--access-gold) [clip-path:var(--access-cut)]" name="code" type="text" autoComplete="off" autoCapitalize="characters" required />
        </span>
      </Label>
      <Button className={`student-access-join ${buttonClass} text-[clamp(1.15rem,2.5vw,1.8rem)]! text-[#170e05]!`} disabled={busy}>Join</Button>
      <Button className={`student-access-register ${buttonClass} text-[clamp(1rem,2vw,1.4rem)]! text-[#fff5e9]!`} type="button" disabled={busy} variant="secondary" onClick={switchEntry}>
        Register for the first time
      </Button>
    </form>
    <div className="student-access-rule mt-[clamp(.85rem,2.9vh,1.75rem)] mb-[clamp(.25rem,1.3vh,.8rem)] flex items-center gap-[.9rem]" aria-hidden="true">
      <span className="aspect-square w-[.7rem] rotate-45 border-[1.5px] border-solid border-(--access-gold)" /></div>
    <nav className="m-0! text-center" aria-label="Teacher access">
      <a href="/professora" className="justify-center gap-[.65rem] px-[.45rem] text-[clamp(1rem,1.8vw,1.35rem)] font-bold text-(--access-gold)! underline-offset-[.18em] hover:text-[#ffe3a7]!">
        <svg aria-hidden="true" viewBox="0 0 32 28" className="w-[clamp(1.65rem,3vw,2.55rem)]" fill="none" stroke="currentColor" strokeWidth="1.7"
          strokeLinecap="round" strokeLinejoin="round">
          <path d="m2 10 14-6 14 6-14 6-14-6Zm5 2.2v7.4l9 4 9-4v-7.4M5 11.2v10.3m-1 2.5 1-2.5L6 24H4Z" />
        </svg>
        <span>Teacher access</span>
      </a>
    </nav>
  </>;
}

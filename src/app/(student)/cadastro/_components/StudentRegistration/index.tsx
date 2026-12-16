import type { FormEventHandler } from 'react';
import { Button, Input, Label } from '@/components/ui';
import { profiles } from '@/content/profiles';

const fieldClass = 'relative grid bg-[#cb9553] p-px [clip-path:var(--access-cut)] focus-within:bg-[#ffe1a4]';
const controlClass = 'min-w-0 w-full min-h-[clamp(2.75rem,5.65vh,3.35rem)]! rounded-none! border-0! bg-[#100d0b]! text-(--access-ink)! [clip-path:var(--access-cut)]';
const iconClass = 'pointer-events-none absolute start-[.9rem] top-1/2 z-1 size-6 -translate-y-1/2 text-(--access-gold)';
const labelClass = 'grid gap-1.5 text-[clamp(.95rem,1.4vw,1.2rem)]';

type StudentRegistrationProps = {
  busy: boolean;
  register: FormEventHandler<HTMLFormElement>;
  switchEntry: () => void;
};

export function StudentRegistration({ busy, register, switchEntry }: StudentRegistrationProps) {
  return <form className="mt-[clamp(1rem,3.3vh,2rem)] grid gap-[clamp(.65rem,1.7vh,1.15rem)]" onSubmit={register}>
    <Label className={labelClass}>
      Class registration code
      <span className={fieldClass}>
        <svg className={iconClass} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.6 3.2a5.8 5.8 0 0 0-5.4 7.9L2.5 18v3.5H6v-2.3h2.3v-2.4l3.3-3.3a5.8 5.8 0 1 0 3-10.3Z" />
          <circle cx="16.3" cy="7.5" r="1.5" />
        </svg>
        <Input className={`${controlClass} ps-12!`} name="joinCode" required autoCapitalize="characters" autoComplete="off" />
      </span>
    </Label>
    <Label className={labelClass}>
      Your name
      <span className={fieldClass}>
        <svg className={iconClass} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <circle cx="12" cy="7" r="4" /><path d="M3 22v-2a6 6 0 0 1 6-6h6a6 6 0 0 1 6 6v2" />
        </svg>
        <Input className={`${controlClass} ps-12!`} name="name" required maxLength={100} autoComplete="name" />
      </span>
    </Label>
    <Label className={labelClass}>
      District
      <span className={fieldClass}>
        <select className={`${controlClass} appearance-none pe-10! ps-5!`} name="district" defaultValue="" required>
          <option value="" disabled>Choose a district</option>
          {Object.values(profiles).map(({ district, industry }) =>
            <option key={district} value={district}>District {district} · {industry}</option>
          )}
        </select>
        <svg className="pointer-events-none absolute end-4 top-1/2 size-5 -translate-y-1/2 text-(--access-gold)" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 9 7 7 7-7" /></svg>
      </span>
    </Label>
    <Button className="student-access-join relative isolate mt-1 min-h-[clamp(2.9rem,7vh,4.1rem)]! rounded-none! border-0! bg-transparent! text-[clamp(1.1rem,2.2vw,1.65rem)]! font-extrabold! text-[#170e05]!" disabled={busy}>Save and join</Button>
    <button type="button" disabled={busy} onClick={switchEntry}
      className="mx-auto inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent px-2 font-semibold! text-[clamp(1rem,1.5vw,1.25rem)]! text-(--access-gold) underline underline-offset-4 hover:text-[#ffe3a7]">
      <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m11 4-8 8 8 8M3 12h19" /></svg>
      Back to sign in
    </button>
  </form>;
}

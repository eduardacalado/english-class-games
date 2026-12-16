import { useState } from 'react';
import { TeacherIcon } from '../TeacherIcon';

async function copyCode(code: string) {
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(code);
      return;
    } catch {
      // Classroom browsers can deny clipboard access even when the API exists.
    }
  }
  const field = document.createElement('textarea');
  field.value = code;
  field.readOnly = true;
  field.className = 'fixed left-0 top-0 size-px opacity-0';
  field.setAttribute('aria-hidden', 'true');
  field.tabIndex = -1;
  const previousFocus = document.activeElement;
  document.body.append(field);
  try {
    field.select();
    if (!document.execCommand('copy')) throw new Error('Clipboard unavailable');
  } finally {
    field.remove();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  }
}

const buttonClass = 'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0 text-primary hover:bg-[#3b2b1b]';

export function AccessCode({ code, label }: { code: string; label: string }) {
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState('');
  const revealLabel = `${revealed ? 'Ocultar' : 'Revelar'} ${label.toLowerCase()}`;

  async function copy() {
    try {
      await copyCode(code);
      setFeedback('Código copiado.');
    } catch {
      setFeedback('Não foi possível copiar. Revele o código para copiar manualmente.');
    }
  }

  return <div>
    <div className="flex flex-wrap items-center gap-x-2">
      <span>{label}</span>
      {revealed ? <code className="max-w-full font-bold tracking-wider text-foreground [overflow-wrap:anywhere]">{code}</code>
        : <span aria-label="Código oculto" className="font-mono tracking-[.2em]">••••••</span>}
      <div className="flex items-center">
        <button type="button" className={buttonClass} aria-label={revealLabel} onClick={() => {
          setRevealed(!revealed);
          setFeedback('');
        }}>
          <TeacherIcon name={revealed ? 'eyeOff' : 'eye'} className="size-5" />
        </button>
        <button type="button" className={buttonClass} aria-label={`Copiar ${label.toLowerCase()}`} onClick={() => void copy()}>
          <TeacherIcon name="copy" className="size-5" />
        </button>
      </div>
    </div>
    {feedback && <p className="m-0 text-xs text-primary" role="status">{feedback}</p>}
  </div>;
}

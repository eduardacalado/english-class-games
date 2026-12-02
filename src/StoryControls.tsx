export function Dialogue({ speaker, children }: { speaker: string; children: string }) {
  return <figure className="dialogue">
    <figcaption>{speaker}</figcaption>
    <blockquote><p>{children}</p></blockquote>
  </figure>;
}

type Choice = { label: string; onChoose: () => void };
export function Choices({ options, disabled }: { options: readonly Choice[]; disabled?: boolean }) {
  return <div className="story-actions">
    {options.map(({ label, onChoose }) =>
      <button key={label} type="button" disabled={disabled} onClick={onChoose}>{label}</button>
    )}
  </div>;
}

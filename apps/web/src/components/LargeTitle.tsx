/** Título grande de pestaña (como el título grande nativo de iOS), con subtítulo opcional. */
export function LargeTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className={`large-title${subtitle ? "" : " large-title--plain"}`}>
      <h1>{title}</h1>
      {subtitle ? <p>{subtitle}</p> : null}
    </header>
  );
}

/** Code shown read-only with line numbers; the line the replay is at is lit (slides, where no editor is open). */
export function CodeLines({ code, line }: { code: string; line: number | null }) {
  return (
    <pre
      className="max-h-[45%] min-h-16 shrink-0 overflow-auto rounded-[10px] bg-code-bg py-2 font-code text-[15px] leading-relaxed text-code-fg"
      data-testid="code-lines"
    >
      {code
        .replace(/\n$/, '')
        .split('\n')
        .map((text, i) => (
          <div
            key={i}
            className={`flex gap-3 px-3 ${i + 1 === line ? 'bg-sun/25 outline outline-1 outline-sun' : ''}`}
            data-current={i + 1 === line}
          >
            <span className="w-5 shrink-0 text-right text-[#6c7086]">{i + 1}</span>
            <span className="whitespace-pre">{text}</span>
          </div>
        ))}
    </pre>
  );
}

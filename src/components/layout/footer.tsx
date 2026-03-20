export function Footer() {
  return (
    <footer className="relative bg-[var(--bg-secondary)]">
      {/* Warm amber accent line at top */}
      <div className="h-px bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent opacity-30" />
      {/* Separator */}
      <div className="h-px bg-[var(--border)]" />

      <div className="max-w-7xl mx-auto px-6 py-10">
        <p className="text-xs text-[var(--fg-muted)] text-center leading-relaxed max-w-2xl mx-auto">
          <strong className="text-[var(--fg-secondary)] font-semibold">Medical Disclaimer:</strong>{' '}
          This system is for informational purposes only. It does not provide medical advice,
          diagnosis, or treatment. Always consult a qualified healthcare professional.
        </p>
        <div className="mt-4 flex items-center justify-center gap-1.5">
          <span className="w-1 h-1 rounded-full bg-[var(--accent)] opacity-40" />
          <p className="text-xs text-[var(--fg-muted)] text-center opacity-70">
            Powered by NCCN, ESMO, Japanese Gastric Cancer Treatment Guidelines, WHO/IARC
          </p>
          <span className="w-1 h-1 rounded-full bg-[var(--accent)] opacity-40" />
        </div>
      </div>
    </footer>
  );
}

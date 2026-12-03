// Marca Woodji: o topo de um tronco serrado (anéis de crescimento) com um corte em cunha.
export const BRAND = {
  floresta: '#1F4A37',
  pinho: '#F2B13A',
  mukwa: '#9A4A26',
  serradura: '#F4F3EF',
  carvao: '#1C211E',
  noite: '#101A15',
};

export function Mark({ size = 40, mono = false, title = 'Woodji' }: { size?: number; mono?: boolean; title?: string }) {
  const bg = mono ? 'currentColor' : BRAND.floresta;
  const ring = mono ? 'var(--color-background-body, #fff)' : BRAND.pinho;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={title}>
      <rect width="64" height="64" rx="15" fill={bg} />
      <g fill="none" stroke={ring} strokeLinecap="round">
        <circle cx="30.5" cy="34" r="4.2" strokeWidth="3.4" />
        <ellipse cx="31.3" cy="33.2" rx="11.6" ry="11" strokeWidth="3.2" />
        <ellipse cx="32" cy="32.4" rx="19" ry="18.2" strokeWidth="3.2" />
      </g>
      {/* corte da serra: cunha que abre os anéis */}
      <path d="M31 33 L58 8 L58 22 Z" fill={bg} />
    </svg>
  );
}

export function Logo({ size = 36, mono = false }: { size?: number; mono?: boolean }) {
  return (
    <svg height={size} viewBox="0 0 196 64" role="img" aria-label="Woodji">
      <g transform="scale(1)"><Mark size={64} mono={mono} title="" /></g>
      <text x="76" y="49" fontFamily='"Big Shoulders Display", "Hanken Grotesk", sans-serif' fontWeight="800" fontSize="52" textLength="112" lengthAdjust="spacingAndGlyphs" fill={mono ? 'currentColor' : 'var(--wj-wordmark, #1C211E)'}>woodji</text>
    </svg>
  );
}

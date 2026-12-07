import { useId } from 'react';

// Textura de veio de madeira desenhada em SVG (ruído esticado na horizontal),
// para não depender de fotografias.
export type Species = 'wenge' | 'mukwa' | 'mussivi' | 'kambala' | 'pinho' | 'mdf' | 'contra';

export const SPECIES: Record<Species, { dark: string; light: string; name: string; note: string }> = {
  wenge: { dark: '#24160F', light: '#4A3022', name: 'Wengé', note: '' },
  mukwa: { dark: '#6B2E17', light: '#B3602F', name: 'Mukwa', note: 'Avermelhada, estável, para mobiliário fino.' },
  mussivi: { dark: '#4A1D12', light: '#8E3B25', name: 'Mussivi', note: 'Escura e muito dura. Mesas e portas para durar.' },
  kambala: { dark: '#7A4418', light: '#C9802F', name: 'Kambala', note: 'Dourada, resiste à humidade. Exterior e decks.' },
  pinho: { dark: '#C0852E', light: '#F2CE7E', name: 'Pinho', note: 'Clara e leve. Estantes, camas, peças pintadas.' },
  mdf: { dark: '#B3AA9C', light: '#D4CCBF', name: 'MDF', note: 'Liso e económico. Roupeiros e cozinhas lacadas.' },
  contra: { dark: '#9C7446', light: '#E4CFA6', name: 'Contraplacado', note: 'Camadas cruzadas. Forte e leve.' },
};

export function speciesFor(materialId: string, name = ''): Species {
  const s = (materialId + ' ' + name).toLowerCase();
  if (s.includes('mussivi')) return 'mussivi';
  if (s.includes('kambala')) return 'kambala';
  if (s.includes('mukwa')) return 'mukwa';
  if (s.includes('pinho') || s.includes('pine')) return 'pinho';
  if (s.includes('contra')) return 'contra';
  return 'mdf';
}

/** Preenche o contentor com veio de madeira. `seed` muda o desenho do veio. */
export function WoodGrain({ species = 'mukwa', seed = 3, className, rings = false, colors }: { species?: Species; seed?: number; className?: string; rings?: boolean; colors?: { light: string; dark: string } }) {
  const id = useId().replace(/:/g, '');
  const c = colors ?? SPECIES[species];
  return (
    <svg className={'wj-wood ' + (className ?? '')} aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 800 400">
      <defs>
        <filter id={'g' + id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={rings ? '0.012 0.012' : '0.0025 0.06'} numOctaves={3} seed={seed} result="n" />
          <feColorMatrix in="n" type="luminanceToAlpha" result="l" />
          <feComponentTransfer in="l" result="b">
            <feFuncA type="table" tableValues="0 .9 .2 1 .35 .95 .1 .8 .3 1" />
          </feComponentTransfer>
          <feFlood floodColor={c.dark} result="d" />
          <feComposite in="d" in2="b" operator="in" result="lines" />
          <feFlood floodColor={c.light} result="base" />
          <feMerge><feMergeNode in="base" /><feMergeNode in="lines" /></feMerge>
        </filter>
      </defs>
      <rect width="800" height="400" filter={`url(#g${id})`} />
    </svg>
  );
}

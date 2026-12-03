import { useId } from 'react';
import { SPECIES } from './Wood';

// Um roupeiro em quatro estados: esboço, desenho técnico, na oficina (madeira), entregue.
// As camadas aparecem e desaparecem conforme o passo ativo do scroll.
export function PieceStage({ stage }: { stage: number }) {
  const id = useId().replace(/:/g, '');
  const c = SPECIES.mukwa;
  const on = (n: number) => ({ className: 'wj-layer' + (stage >= n ? ' on' : '') });
  const only = (n: number) => ({ className: 'wj-layer' + (stage === n ? ' on' : '') });
  // traço de lápis: linhas ligeiramente tortas
  const wob = 'M92 72 Q200 66 310 74 M308 70 Q314 230 306 392 M310 390 Q200 396 90 388 M92 392 Q86 230 94 70 M200 70 Q204 230 198 392 M176 220 l2 26 M222 218 l-1 28 M90 350 Q200 356 310 348';
  return (
    <svg className="wj-stage" viewBox="0 0 400 470" role="img" aria-label={['Esboço à mão de um roupeiro', 'Desenho técnico com medidas', 'Roupeiro em madeira na oficina', 'Roupeiro entregue'][stage] ?? ''}>
      <defs>
        <filter id={'w' + id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05 0.004" numOctaves={3} seed={7} result="n" />
          <feColorMatrix in="n" type="luminanceToAlpha" result="l" />
          <feComponentTransfer in="l" result="b"><feFuncA type="table" tableValues="0 .9 .2 1 .35 .95 .1 .8 .3 1" /></feComponentTransfer>
          <feFlood floodColor={c.dark} result="d" /><feComposite in="d" in2="b" operator="in" result="lines" />
          <feFlood floodColor={c.light} result="base" /><feMerge><feMergeNode in="base" /><feMergeNode in="lines" /></feMerge>
        </filter>
        <clipPath id={'c' + id}><rect x="90" y="70" width="110" height="280" /><rect x="200" y="70" width="110" height="280" /><rect x="90" y="350" width="220" height="40" /></clipPath>
        <pattern id={'p' + id} width="14" height="14" patternUnits="userSpaceOnUse"><path d="M14 0H0V14" fill="none" stroke="currentColor" strokeOpacity=".08" /></pattern>
      </defs>
      <rect width="400" height="470" fill={`url(#p${id})`} />
      {/* 0. esboço */}
      <g {...only(0)}><path d={wob} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity=".75" />
        <text x="120" y="440" className="wj-hand">roupeiro p/ o nicho?</text></g>
      {/* 1+. linhas técnicas */}
      <g {...on(1)} fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="90" y="70" width="220" height="320" /><line x1="200" y1="70" x2="200" y2="350" /><line x1="90" y1="350" x2="310" y2="350" />
      </g>
      {/* 1. cotas */}
      <g {...only(1)} className={'wj-layer wj-dims' + (stage === 1 ? ' on' : '')}>
        <line x1="90" y1="414" x2="310" y2="414" /><line x1="90" y1="406" x2="90" y2="422" /><line x1="310" y1="406" x2="310" y2="422" />
        <text x="200" y="440" textAnchor="middle">180 cm</text>
        <line x1="56" y1="70" x2="56" y2="390" /><line x1="48" y1="70" x2="64" y2="70" /><line x1="48" y1="390" x2="64" y2="390" />
        <text x="46" y="234" textAnchor="end">220</text>
      </g>
      {/* 2+. madeira */}
      <g {...on(2)}>
        <rect x="90" y="70" width="220" height="320" filter={`url(#w${id})`} clipPath={`url(#c${id})`} />
        <g fill="none" stroke="#2A140B" strokeOpacity=".55" strokeWidth="2"><rect x="90" y="70" width="220" height="320" /><line x1="200" y1="70" x2="200" y2="350" /><line x1="90" y1="350" x2="310" y2="350" /></g>
        <rect x="186" y="206" width="5" height="40" rx="2.5" fill="#E9D9B8" /><rect x="209" y="206" width="5" height="40" rx="2.5" fill="#E9D9B8" />
      </g>
      {/* 3. entregue */}
      <g {...on(3)}>
        <ellipse cx="200" cy="398" rx="150" ry="10" fill="currentColor" opacity=".12" />
        <g transform="rotate(-8 300 120)"><rect x="236" y="96" width="140" height="42" rx="6" fill="none" stroke="var(--wj-pinho)" strokeWidth="3.5" />
          <text x="306" y="126" textAnchor="middle" textLength="112" lengthAdjust="spacingAndGlyphs" className="wj-stamptext">ENTREGUE</text></g>
      </g>
    </svg>
  );
}

/** Corte transversal de um tronco: anéis, cerne e casca. Gira com o scroll. */
export function LogSlice({ className }: { className?: string }) {
  const rings = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg className={'wj-log ' + (className ?? '')} viewBox="-210 -210 420 420" aria-hidden="true">
      <circle r="205" fill="#3A2416" />
      <circle r="190" fill="#C7955A" />
      {rings.map((i) => {
        const r = 182 - i * 12.5;
        const wob = (k: number) => (Math.sin(i * 1.7 + k) * 4).toFixed(1);
        return <path key={i} fill="none" stroke={i % 3 === 0 ? '#8A5A2E' : '#A87440'} strokeWidth={i % 3 === 0 ? 3 : 1.6} opacity=".85"
          d={`M${r} ${wob(0)} C${r} ${r * .56} ${r * .56} ${r} 0 ${r + +wob(1)} C${-r * .56} ${r} ${-r - +wob(2)} ${r * .56} ${-r} 0 C${-r} ${-r * .56} ${-r * .56} ${-r - +wob(3)} 0 ${-r} C${r * .56} ${-r} ${r} ${-r * .56} ${r} ${wob(0)}Z`} transform={`translate(${(i * 0.9).toFixed(1)} ${(i * 0.6).toFixed(1)})`} />;
      })}
      <circle cx="13" cy="9" r="7" fill="#6E4422" />
      <path d="M14 10 L170 -70" stroke="#3A2416" strokeWidth="3" opacity=".5" />
    </svg>
  );
}

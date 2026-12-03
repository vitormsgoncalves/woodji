import type { Shape } from '../lib/model';

// Desenho técnico gerado a partir das medidas: vista de frente, vista lateral e perspetiva.
// Tudo em SVG com cotas em cm, para a folha de orçamento e para o cliente.

interface P { w: number; h: number; d: number; shape: Shape; title?: string; animate?: boolean; compact?: boolean }

const fmt = (n: number) => (Math.round(n * 10) / 10).toLocaleString('pt-PT');

function Dim({ x1, y1, x2, y2, label, side = 1 }: { x1: number; y1: number; x2: number; y2: number; label: string; side?: 1 | -1 }) {
  const horiz = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const off = 14 * side;
  const ax1 = horiz ? x1 : x1 + off, ay1 = horiz ? y1 + off : y1;
  const ax2 = horiz ? x2 : x2 + off, ay2 = horiz ? y2 + off : y2;
  const mx = (ax1 + ax2) / 2, my = (ay1 + ay2) / 2;
  return (
    <g className="wj-dim">
      <line x1={x1} y1={y1} x2={ax1 + (horiz ? 0 : 4 * side)} y2={ay1 + (horiz ? 4 * side : 0)} />
      <line x1={x2} y1={y2} x2={ax2 + (horiz ? 0 : 4 * side)} y2={ay2 + (horiz ? 4 * side : 0)} />
      <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} markerStart="url(#wj-tick)" markerEnd="url(#wj-tick)" />
      <text x={mx + (horiz ? 0 : 6 * side)} y={my + (horiz ? (side > 0 ? 14 : -6) : 4)}
        textAnchor={horiz ? 'middle' : side > 0 ? 'start' : 'end'}>{label}</text>
    </g>
  );
}

export function Drawing({ w, h, d, shape, title, animate, compact }: P) {
  w = Math.max(1, w || 1); h = Math.max(1, h || 1); d = Math.max(1, d || 1);
  const W = 640, H = compact ? 300 : 340;
  // escala comum às duas vistas para manter proporções reais
  const avail = W - 300;
  const s = Math.min(avail / (w + d + 40), (H - 110) / h, 3);
  const fw = w * s, fh = h * s, sd = d * s;
  const top = 46, left = 78;
  const fy = top + (H - 110 - fh) / 2 + 10;
  const sx = left + fw + 70;

  const front = (() => {
    const x = left, y = fy;
    switch (shape) {
      case 'mesa': {
        const t = Math.max(4, 4 * s), leg = Math.max(5, 6 * s);
        return <>
          <rect x={x} y={y} width={fw} height={t} />
          <rect x={x + leg} y={y + t} width={leg} height={fh - t} />
          <rect x={x + fw - 2 * leg} y={y + t} width={leg} height={fh - t} />
          <line x1={x + 2 * leg} y1={y + t + 10 * s} x2={x + fw - 2 * leg} y2={y + t + 10 * s} className="wj-thin" />
        </>;
      }
      case 'painel':
        return <>
          <rect x={x} y={y} width={fw} height={fh} />
          <rect x={x + fw * 0.12} y={y + fh * 0.08} width={fw * 0.76} height={fh * 0.36} className="wj-thin" />
          <rect x={x + fw * 0.12} y={y + fh * 0.52} width={fw * 0.76} height={fh * 0.4} className="wj-thin" />
          <circle cx={x + fw * 0.88} cy={y + fh * 0.5} r={Math.max(2, 2.5 * s)} />
        </>;
      case 'prateleira':
        return <>
          <rect x={x} y={y} width={fw} height={fh} />
          <line x1={x} y1={y + fh * 0.5} x2={x + fw} y2={y + fh * 0.5} className="wj-thin" />
        </>;
      default: {
        const doors = Math.max(1, Math.min(4, Math.round(w / 50)));
        const dw = fw / doors;
        return <>
          <rect x={x} y={y} width={fw} height={fh} />
          {Array.from({ length: doors - 1 }, (_, i) => <line key={i} x1={x + dw * (i + 1)} y1={y} x2={x + dw * (i + 1)} y2={y + fh} className="wj-thin" />)}
          {Array.from({ length: doors }, (_, i) => <line key={'p' + i} x1={x + dw * i + dw * (i % 2 ? 0.14 : 0.86)} y1={y + fh * 0.42} x2={x + dw * i + dw * (i % 2 ? 0.14 : 0.86)} y2={y + fh * 0.58} />)}
          <line x1={x} y1={y + fh - Math.max(6, 8 * s)} x2={x + fw} y2={y + fh - Math.max(6, 8 * s)} className="wj-thin" />
        </>;
      }
    }
  })();

  const side = shape === 'mesa'
    ? <><rect x={sx} y={fy} width={sd} height={Math.max(4, 4 * s)} /><rect x={sx + 6 * s} y={fy + 4 * s} width={Math.max(5, 6 * s)} height={fh - 4 * s} /><rect x={sx + sd - 12 * s} y={fy + 4 * s} width={Math.max(5, 6 * s)} height={fh - 4 * s} /></>
    : <rect x={sx} y={fy} width={sd} height={fh} />;

  // perspetiva cavaleira pequena, canto superior direito
  const iso = (() => {
    const k = Math.min(70 / Math.max(w, h, d), 1.2);
    const a = w * k, b = h * k, c = d * k * 0.5;
    const ox = W - a - c - 24, oy = 34 + c;
    return (
      <g className="wj-iso" aria-hidden="true">
        <rect x={ox} y={oy} width={a} height={b} />
        <path d={`M${ox} ${oy} l${c} ${-c} h${a} l${-c} ${c} M${ox + a + c} ${oy - c} v${b} l${-c} ${c}`} />
      </g>
    );
  })();

  return (
    <svg className={'wj-drawing' + (animate ? ' is-animated' : '')} viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label={`Desenho técnico${title ? ' de ' + title : ''}: ${fmt(w)} cm de largura, ${fmt(h)} cm de altura, ${fmt(d)} cm de profundidade`}>
      <defs>
        <pattern id="wj-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" className="wj-gridline" /></pattern>
        <marker id="wj-tick" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M2 8 L8 2" className="wj-tickmark" /></marker>
      </defs>
      <rect width={W} height={H} className="wj-paper" />
      <rect width={W} height={H} fill="url(#wj-grid)" />
      <g className="wj-lines">
        {front}
        {side}
        {iso}
      </g>
      <Dim x1={left} y1={fy + fh} x2={left + fw} y2={fy + fh} label={`${fmt(w)} cm`} />
      <Dim x1={left} y1={fy} x2={left} y2={fy + fh} label={`${fmt(h)} cm`} side={-1} />
      <Dim x1={sx} y1={fy + fh} x2={sx + sd} y2={fy + fh} label={`${fmt(d)} cm`} />
      <text x={left} y={24} className="wj-cap">Frente</text>
      <text x={sx} y={24} className="wj-cap">Lado</text>
    </svg>
  );
}

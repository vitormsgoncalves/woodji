import { WoodGrain, SPECIES, speciesFor, type Species } from './Wood';
import { blobUrl, useFileUrls } from '../lib/platform';
import type { Material } from '../lib/model';

// Uma tábua da secção "Escolha a madeira": textura desenhada, cores próprias ou fotografia.
export const TEXTURES: { value: string; label: string }[] = [
  ...(Object.keys(SPECIES) as Species[]).map((k) => ({ value: k, label: SPECIES[k].name })),
  { value: 'cores', label: 'Cores próprias' },
  { value: 'foto', label: 'Fotografia' },
];

/** Diz se o texto por cima da textura deve ser escuro (madeiras claras). */
function isLight(hex: string) {
  const h = hex.replace('#', '');
  if (h.length < 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

export function materialLook(m: Material) {
  const tex = m.texture ?? speciesFor(m.id, m.name);
  if (tex === 'foto' && m.photo) return { kind: 'foto' as const, light: false };
  if (tex === 'cores') return { kind: 'cores' as const, light: isLight(m.light || '#C8914F') };
  const sp = (tex in SPECIES ? tex : speciesFor(m.id, m.name)) as Species;
  return { kind: 'grain' as const, sp, light: isLight(SPECIES[sp].light) };
}

export function Plank({ m, i = 0, className = '' }: { m: Material; i?: number; className?: string }) {
  useFileUrls();
  const look = materialLook(m);
  const note = m.note ?? (look.kind === 'grain' ? SPECIES[look.sp].note : '');
  return (
    <article className={'wj-plank ' + className} style={{ ['--i' as string]: i }}>
      {look.kind === 'foto' && m.photo
        ? <img className="wj-plank-photo" src={blobUrl(m.photo.id) || undefined} alt="" />
        : look.kind === 'cores'
          ? <WoodGrain colors={{ light: m.light || '#C8914F', dark: m.dark || '#7E4F24' }} seed={i + 2} />
          : <WoodGrain species={look.sp} seed={i + 2} />}
      {look.kind === 'foto' && <span className="wj-plank-shade" aria-hidden="true" />}
      <span className="wj-plank-txt" data-light={look.light ? '1' : undefined}>
        <strong>{m.name}</strong>
        {note && <span>{note}</span>}
      </span>
    </article>
  );
}

/** Fundo grande (abertura e faixa final) a partir de um nome de textura. */
export function Backdrop({ texture, seed, className }: { texture: string; seed: number; className?: string }) {
  const sp = (texture in SPECIES ? texture : 'wenge') as Species;
  return <WoodGrain species={sp} seed={seed} className={className} />;
}

/** Amostra pequena (cartão de escolha no pedido). */
export function WoodSwatch({ m }: { m: Material }) {
  useFileUrls();
  const look = materialLook(m);
  return (
    <span className="wj-swatchbox" aria-hidden="true">
      {look.kind === 'foto' && m.photo
        ? <img src={blobUrl(m.photo.id) || undefined} alt="" />
        : look.kind === 'cores'
          ? <WoodGrain colors={{ light: m.light || '#C8914F', dark: m.dark || '#7E4F24' }} seed={m.name.length} />
          : <WoodGrain species={look.sp} seed={m.name.length} />}
    </span>
  );
}

import { Badge } from '@astryxdesign/core/Badge';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { Text } from '@astryxdesign/core/Text';
import { Link } from '@astryxdesign/core/Link';
import { Grid } from '@astryxdesign/core/Grid';
import { useEffect, useState } from 'react';
import { blobUrl, useFileUrls } from './lib/platform';
import { FLOW, STATUS, fileSize, type FileRef, type Status } from './lib/model';

export function useHash(def: string) {
  const read = () => (location.hash || '').replace(/^#/, '') || def;
  const [h, setH] = useState(read);
  useEffect(() => {
    const on = () => { setH(read()); window.scrollTo({ top: 0 }); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  });
  return h;
}
export const go = (h: string) => { location.hash = h; };

export function StatusBadge({ s }: { s: Status }) {
  const t = STATUS[s];
  return <Badge variant={t.tone} label={t.label} />;
}

/** Barra de progresso do pedido: um segmento por etapa. */
export function Track({ s }: { s: Status }) {
  const i = FLOW.indexOf(s);
  return (
    <span className="wj-track" role="img" aria-label={s === 'cancelado' ? 'Pedido cancelado' : `Etapa ${i + 1} de ${FLOW.length}: ${STATUS[s].label}`}>
      {FLOW.map((f, k) => <span key={f} className={k < i ? 'on' : k === i ? 'now' : ''} />)}
    </span>
  );
}

export function Files({ files }: { files: FileRef[] }) {
  useFileUrls();
  if (!files.length) return <Text color="secondary">Sem ficheiros.</Text>;
  const imgs = files.filter((f) => f.type.startsWith('image/'));
  const docs = files.filter((f) => !f.type.startsWith('image/'));
  return (
    <VStack gap={2}>
      {imgs.length > 0 && (
        <Grid columns={{ minWidth: 120, max: 4 }} gap={2}>
          {imgs.map((f) => (
            <a key={f.id} href={blobUrl(f.id) || undefined} target="_blank" rel="noreferrer" aria-label={'Abrir ' + f.name}>
              <img className="wj-img" src={blobUrl(f.id) || undefined} alt={f.name} width={160} height={120} loading="lazy" />
            </a>
          ))}
        </Grid>
      )}
      {docs.map((f) => (
        <HStack key={f.id} gap={2} align="center">
          <Link href={blobUrl(f.id) || undefined} target="_blank" label={f.name}>{f.name}</Link>
          <Text color="secondary" size="sm">{fileSize(f.size)}</Text>
        </HStack>
      ))}
    </VStack>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <VStack gap={0.5}>
      <Text color="secondary">{label}</Text>
      <span className="wj-num" style={{ fontSize: 40, lineHeight: 1 }}>{value}</span>
      {hint && <Text color="secondary" size="sm">{hint}</Text>}
    </VStack>
  );
}

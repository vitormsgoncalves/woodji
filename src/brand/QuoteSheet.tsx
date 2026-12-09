import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Table } from '@astryxdesign/core/Table';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Logo } from './Logo';
import { Drawing } from './Drawing';
import { DAY, date, kz, totals, type Order, type Quote, type QuoteItem, type Settings } from '../lib/model';
import { blobUrl, useFileUrls } from '../lib/platform';

/** A folha de orçamento, tal como o cliente a vê. */
export function QuoteSheet({ o, q, s }: { o: Order; q: Quote; s: Settings }) {
  useFileUrls();
  const [sel, setSel] = useState(q.items[0]?.id ?? '');
  const item = q.items.find((i) => i.id === sel) ?? q.items[0];
  const t = totals(q, s);
  const mat = (id: string) => s.materials.find((m) => m.id === id)?.name ?? id;
  const issued = q.issuedAt ?? Date.now();
  const stamp = o.admin.paidAt ? 'PAGO' : o.admin.status === 'cancelado' ? 'CANCELADO' : 'ORÇAMENTO';

  const rows: (QuoteItem & { total: number })[] = q.items.map((i) => ({ ...i, total: i.unit * i.qty }));
  return (
    <VStack className="wj-sheet" gap={5} padding={6}>
      <HStack hAlign="between" vAlign="start" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Logo size={30} />
          <Text color="secondary">{s.address}</Text>
        </VStack>
        <VStack gap={1} hAlign="end">
          <span className="wj-stamp">{stamp}</span>
          <Text weight="semibold">{o.code}</Text>
          <Text color="secondary">Emitido a {date(issued)}</Text>
        </VStack>
      </HStack>

      <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
        <MetadataList title="Cliente">
          <MetadataListItem label="Nome">{o.profile.name || '—'}</MetadataListItem>
          <MetadataListItem label="Telefone">{o.profile.phone || '—'}</MetadataListItem>
          {o.profile.nif && <MetadataListItem label="NIF">{o.profile.nif}</MetadataListItem>}
        </MetadataList>
        <MetadataList title="Condições">
          <MetadataListItem label="Prazo de entrega">{q.leadDays} dias após o pagamento</MetadataListItem>
          <MetadataListItem label="Válido até">{date(issued + q.validDays * DAY)}</MetadataListItem>
          {o.admin.deliveryDate && <MetadataListItem label="Entrega prevista">{date(o.admin.deliveryDate)}</MetadataListItem>}
        </MetadataList>
      </Grid>

      <VStack gap={2}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Heading level={3}>Desenho</Heading>
          {q.items.length > 1 && (
            <SegmentedControl label="Peça desenhada" value={item?.id ?? ''} onChange={setSel}>
              {q.items.map((i, k) => <SegmentedControlItem key={i.id} value={i.id} label={`Peça ${k + 1}`} />)}
            </SegmentedControl>
          )}
        </HStack>
        {q.drawingFile
          ? <img className="wj-img" style={{ aspectRatio: 'auto' }} src={blobUrl(q.drawingFile.id) || undefined} alt={'Desenho de ' + o.title} />
          : item && <Drawing w={item.w} h={item.h} d={item.d} shape={item.shape} title={item.desc} />}
      </VStack>

      <VStack gap={2}>
        <Heading level={3}>Orçamento por peça</Heading>
        <span className="wj-scroll">
          <Table<QuoteItem & { total: number }> data={rows} idKey="id" density="compact" columns={[
            { key: 'desc', header: 'Peça', renderCell: (r) => <VStack gap={0}><Text weight="medium">{r.desc}</Text><Text color="secondary" size="sm">Mão de obra + material + acabamento</Text><Text color="secondary" size="sm">Transporte e montagem incluídos</Text></VStack> },
            { key: 'dims', header: 'Medidas (cm)', renderCell: (r) => <Text hasTabularNumbers textWrap="nowrap">{r.w} × {r.h} × {r.d}</Text> },
            { key: 'material', header: 'Material', renderCell: (r) => mat(r.material) },
            { key: 'qty', header: 'Qtd.', align: 'end' },
            { key: 'total', header: 'Valor', align: 'end', renderCell: (r) => <Text hasTabularNumbers textWrap="nowrap">{kz(r.total)}</Text> },
          ]} />
        </span>
      </VStack>

      <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
        <VStack gap={1}>
          {q.notes && <><Heading level={3}>Notas</Heading><Text>{q.notes}</Text></>}
        </VStack>
        <VStack gap={1}>
          <Line l="Peças (mão de obra + material + acabamento)" v={kz(t.materials)} />
          {q.labor > 0 && <Line l="Mão de obra" v={kz(q.labor)} />}
          {q.finish > 0 && <Line l="Acabamento" v={kz(q.finish)} />}
          {q.delivery > 0 && <Line l="Transporte e montagem" v={kz(q.delivery)} />}
          {!q.delivery && <Line l="Transporte e montagem" v="Incluído" />}
          {q.discount > 0 && <Line l="Desconto" v={'− ' + kz(q.discount)} />}
          {q.vat && <Line l={`IVA ${s.vatPct}%`} v={kz(t.vat)} />}
          <HStack hAlign="between" vAlign="end" paddingBlockStart={2}>
            <Text weight="semibold">Total</Text>
            <span className="wj-num" style={{ fontSize: 40, lineHeight: 1 }}>{kz(t.total)}</span>
          </HStack>
        </VStack>
      </Grid>
    </VStack>
  );
}

function Line({ l, v }: { l: string; v: string }) {
  return <HStack hAlign="between" gap={2}><Text color="secondary">{l}</Text><Text hasTabularNumbers textWrap="nowrap">{v}</Text></HStack>;
}

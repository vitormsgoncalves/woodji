import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Table } from '@astryxdesign/core/Table';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { List, ListItem } from '@astryxdesign/core/List';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Badge } from '@astryxdesign/core/Badge';
import { useStore } from '../lib/store';
import { date, kz, totals, type Order, type Profile } from '../lib/model';
import { StatusBadge } from '../ui';

interface Row { [k: string]: unknown; uid: string; profile: Profile; orders: Order[]; spent: number; last: number; open: number }

export function Clients() {
  const { clients, settings } = useStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Row | null>(null);
  const rows: Row[] = useMemo(() => clients.map((c) => ({
    ...c,
    spent: c.orders.filter((o) => o.admin.paidAt).reduce((a, o) => a + (o.admin.paidAmount ?? (o.admin.quote ? totals(o.admin.quote, settings).total : 0)), 0),
    last: c.orders[0]?.createdAt ?? 0,
    open: c.orders.filter((o) => !['entregue', 'cancelado'].includes(o.admin.status)).length,
  })).filter((r) => !q.trim() || [r.profile.name, r.profile.phone, r.profile.email, r.profile.company, r.profile.nif].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => b.last - a.last), [clients, settings, q]);

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={0.5}>
          <Heading level={1}>Clientes</Heading>
          <Text color="secondary">{clients.length} fichas. Cada cliente preenche a sua ao fazer o primeiro pedido.</Text>
        </VStack>
        <TextInput label="Procurar clientes" isLabelHidden type="search" startIcon="search" value={q} onChange={setQ} hasClear placeholder="Nome, telefone, NIF" width={300} />
      </HStack>
      <span className="wj-scroll">
        <Table<Row> data={rows} idKey="uid" hasHover columns={[
          { key: 'name', header: 'Cliente', renderCell: (r) => <HStack gap={2} vAlign="center"><Avatar name={r.profile.name || '?'} size="sm" tooltip={false} /><Button variant="ghost" size="sm" label={r.profile.name || 'Sem nome'} onClick={() => setSel(r)} />{r.profile.deleteRequestedAt && <Badge variant="error" label="Pediu eliminação" />}</HStack> },
          { key: 'phone', header: 'Telefone', renderCell: (r) => <Text textWrap="nowrap">{r.profile.phone || '—'}</Text> },
          { key: 'city', header: 'Cidade', renderCell: (r) => r.profile.city || '—' },
          { key: 'orders', header: 'Pedidos', align: 'end', renderCell: (r) => <Text hasTabularNumbers>{r.orders.length}{r.open ? ` (${r.open} em curso)` : ''}</Text> },
          { key: 'spent', header: 'Total pago', align: 'end', renderCell: (r) => <Text hasTabularNumbers textWrap="nowrap">{kz(r.spent)}</Text> },
          { key: 'last', header: 'Último pedido', align: 'end', renderCell: (r) => <Text textWrap="nowrap">{date(r.last || undefined)}</Text> },
        ]} emptyState={<EmptyState isCompact title={q ? 'Nenhum cliente encontrado' : 'Ainda não há clientes'} description={q ? 'Procure por nome, telefone ou NIF.' : 'A ficha aparece aqui quando alguém faz o primeiro pedido.'} />} />
      </span>

      <Dialog isOpen={!!sel} onOpenChange={(v) => !v && setSel(null)} width={620}>
        {sel && <>
          <DialogHeader title={sel.profile.name || 'Cliente sem nome'} subtitle={sel.profile.company || undefined} onOpenChange={(v) => !v && setSel(null)} />
          <VStack gap={4} padding={5}>
            <MetadataList columns="multi">
              <MetadataListItem label="Telefone">{sel.profile.phone || '—'}</MetadataListItem>
              <MetadataListItem label="Email">{sel.profile.email || '—'}</MetadataListItem>
              <MetadataListItem label="NIF">{sel.profile.nif || '—'}</MetadataListItem>
              <MetadataListItem label="Morada">{[sel.profile.address, sel.profile.city].filter(Boolean).join(', ') || '—'}</MetadataListItem>
              <MetadataListItem label="Total pago">{kz(sel.spent)}</MetadataListItem>
            </MetadataList>
            {sel.profile.notes && <Text>{sel.profile.notes}</Text>}
            {sel.profile.addresses.length > 0 && <VStack gap={0.5}><Text weight="semibold">Moradas</Text>{sel.profile.addresses.map((a) => <Text key={a.id}>{a.label ? a.label + ': ' : ''}{a.line}, {a.city}{a.isDefault ? ' (predefinida)' : ''}</Text>)}</VStack>}
            <Heading level={3}>Pedidos</Heading>
            <List hasDividers density="compact">
              {sel.orders.map((o) => <ListItem key={o.id} href={'#admin-pedido-' + o.id} label={o.title} description={<Text color="secondary">{o.code}, {date(o.createdAt)}</Text>} endContent={<StatusBadge s={o.admin.status} />} />)}
            </List>
          </VStack>
        </>}
      </Dialog>
    </VStack>
  );
}

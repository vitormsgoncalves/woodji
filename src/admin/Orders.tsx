import { useMemo, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { Table } from '@astryxdesign/core/Table';
import { Link } from '@astryxdesign/core/Link';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Button } from '@astryxdesign/core/Button';
import { useStore } from '../lib/store';
import { awaitingPaymentCheck, date, kz, totals, type Order } from '../lib/model';
import { StatusBadge } from '../ui';

const GROUPS: { v: string; label: string; f: (o: Order) => boolean }[] = [
  { v: 'acao', label: 'Para responder', f: (o) => o.admin.status === 'recebido' || o.admin.status === 'em_analise' || awaitingPaymentCheck(o) },
  { v: 'espera', label: 'À espera do cliente', f: (o) => o.admin.status === 'orcamentado' && !o.payment },
  { v: 'oficina', label: 'Na oficina', f: (o) => ['pago', 'em_producao', 'pronto'].includes(o.admin.status) },
  { v: 'fechados', label: 'Fechados', f: (o) => o.admin.status === 'entregue' || o.admin.status === 'cancelado' },
  { v: 'todos', label: 'Todos', f: () => true },
];

export function AdminOrders() {
  const { allOrders, settings } = useStore();
  const [tab, setTab] = useState('acao');
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const g = GROUPS.find((x) => x.v === tab)!;
    const needle = q.trim().toLowerCase();
    return allOrders.filter(g.f).filter((o) => !needle || [o.code, o.title, o.profile.name, o.profile.phone, o.category].join(' ').toLowerCase().includes(needle));
  }, [allOrders, tab, q]);

  return (
    <VStack gap={4}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <Heading level={1}>Pedidos</Heading>
        <TextInput label="Procurar pedidos" isLabelHidden type="search" startIcon="search" value={q} onChange={setQ} hasClear placeholder="Código, cliente, telefone" width={300} />
      </HStack>
      <TabList value={tab} onChange={setTab} hasDivider>
        {GROUPS.map((g) => <Tab key={g.v} value={g.v} label={`${g.label} (${allOrders.filter(g.f).length})`} />)}
      </TabList>
      <span className="wj-scroll">
        <Table<Order> data={rows} idKey="id" hasHover columns={[
          { key: 'title', header: 'Pedido', renderCell: (o) => <VStack gap={0}><Link href={'#admin-pedido-' + o.id} label={o.title}>{o.title}</Link><Text color="secondary" size="sm">{o.code}</Text></VStack> },
          { key: 'client', header: 'Cliente', renderCell: (o) => <VStack gap={0}><Text>{o.profile.name || 'Sem nome'}</Text><Text color="secondary" size="sm">{o.profile.phone}</Text></VStack> },
          { key: 'cat', header: 'Tipo', renderCell: (o) => o.category },
          { key: 'st', header: 'Estado', renderCell: (o) => <VStack gap={0.5}><StatusBadge s={o.admin.status} />{awaitingPaymentCheck(o) && <Text size="sm" weight="semibold">Comprovativo recebido</Text>}</VStack> },
          { key: 'total', header: 'Valor', align: 'end', renderCell: (o) => <Text hasTabularNumbers textWrap="nowrap">{o.admin.quote ? kz(totals(o.admin.quote, settings).total) : '—'}</Text> },
          { key: 'date', header: 'Pedido a', align: 'end', renderCell: (o) => <Text textWrap="nowrap">{date(o.createdAt)}</Text> },
        ]} emptyState={<EmptyState isCompact title={q ? `Nenhum pedido encontrado para "${q}"` : 'Nenhum pedido neste grupo'} description={q ? 'Procure pelo código WJ, nome ou telefone.' : 'Os pedidos novos dos clientes entram em "Para responder".'} actions={q ? <Button label="Limpar pesquisa" onClick={() => setQ('')} /> : undefined} />} />
      </span>
    </VStack>
  );
}

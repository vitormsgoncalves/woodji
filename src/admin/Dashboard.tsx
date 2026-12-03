import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Table } from '@astryxdesign/core/Table';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Link } from '@astryxdesign/core/Link';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../lib/store';
import { FLOW, STATUS, awaitingPaymentCheck, date, kz, totals, type Order } from '../lib/model';
import { Stat, StatusBadge } from '../ui';

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export function Dashboard() {
  const { allOrders, settings, clients } = useStore();
  const now = new Date();
  const value = (o: Order) => o.admin.paidAmount ?? (o.admin.quote ? totals(o.admin.quote, settings).total : 0);
  const paid = allOrders.filter((o) => o.admin.paidAt);
  const monthKey = (t: number) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
  const thisM = now.getFullYear() * 12 + now.getMonth();
  const revMonth = paid.filter((o) => monthKey(o.admin.paidAt!) === thisM).reduce((a, o) => a + value(o), 0);
  const revPrev = paid.filter((o) => monthKey(o.admin.paidAt!) === thisM - 1).reduce((a, o) => a + value(o), 0);
  const toQuote = allOrders.filter((o) => o.admin.status === 'recebido' || o.admin.status === 'em_analise');
  const toCheck = allOrders.filter(awaitingPaymentCheck);
  const inProd = allOrders.filter((o) => o.admin.status === 'pago' || o.admin.status === 'em_producao');
  const quoted = allOrders.filter((o) => o.admin.quote?.issuedAt);
  const conv = quoted.length ? Math.round(paid.length / quoted.length * 100) : 0;
  const avg = paid.length ? paid.reduce((a, o) => a + value(o), 0) / paid.length : 0;
  const pipeline = allOrders.filter((o) => o.admin.status === 'orcamentado').reduce((a, o) => a + value(o), 0);

  const series = Array.from({ length: 6 }, (_, i) => {
    const k = thisM - 5 + i;
    return { m: MONTHS[((k % 12) + 12) % 12], v: paid.filter((o) => monthKey(o.admin.paidAt!) === k).reduce((a, o) => a + value(o), 0) };
  });
  const byStatus = [...FLOW, 'cancelado' as const].map((s) => ({ s, n: allOrders.filter((o) => o.admin.status === s).length }));
  const maxN = Math.max(1, ...byStatus.map((b) => b.n));
  const deliveries = allOrders.filter((o) => o.admin.deliveryDate && ['pago', 'em_producao', 'pronto'].includes(o.admin.status))
    .sort((a, b) => a.admin.deliveryDate! - b.admin.deliveryDate!).slice(0, 6);
  const action = [...toCheck, ...toQuote].slice(0, 8);
  const delta = revPrev ? Math.round((revMonth - revPrev) / revPrev * 100) : null;

  return (
    <VStack gap={6}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1}>{toQuote.length + toCheck.length > 0 ? (toQuote.length + toCheck.length === 1 ? '1 pedido à espera da oficina' : `${toQuote.length + toCheck.length} pedidos à espera da oficina`) : 'Nada à espera de resposta'}</Heading>
          <Text color="secondary">{toQuote.length} por orçamentar, {toCheck.length} pagamentos por confirmar, {inProd.length} em produção.</Text>
        </VStack>
        <Button label="Ver todos os pedidos" href="#admin-pedidos" />
      </HStack>

      <Grid columns={{ minWidth: 180, max: 4 }} gap={5}>
        <Stat label={`Vendas de ${MONTHS[now.getMonth()]}`} value={kz(revMonth)} hint={delta === null ? 'Sem vendas no mês anterior' : `${delta >= 0 ? '+' : ''}${delta}% face a ${MONTHS[(now.getMonth() + 11) % 12]}`} />
        <Stat label="Orçamentos por pagar" value={kz(pipeline)} hint={`${allOrders.filter((o) => o.admin.status === 'orcamentado').length} por pagar`} />
        <Stat label="Taxa de aceitação" value={`${conv}%`} hint={`${paid.length} pagos de ${quoted.length} orçamentados`} />
        <Stat label="Valor médio por pedido" value={kz(avg)} hint={`${clients.length} clientes registados`} />
      </Grid>

      <Grid columns={{ minWidth: 320, max: 2 }} gap={5}>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={2}>Vendas pagas, últimos 6 meses</Heading>
            <span style={{ display: 'block', height: 240 }} role="img" aria-label={'Vendas por mês: ' + series.map((s) => `${s.m} ${kz(s.v)}`).join(', ')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" />
                  <XAxis dataKey="m" tickLine={false} axisLine={false} tick={{ fill: 'var(--color-text-secondary)', fontSize: 13 }} />
                  <YAxis tickLine={false} axisLine={false} width={56} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} tickFormatter={(v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + ' M' : v >= 1e3 ? Math.round(v / 1e3) + ' mil' : String(v))} />
                  <Tooltip cursor={{ fill: 'var(--color-background-muted)' }} formatter={(v) => [kz(Number(v)), 'Vendas']} contentStyle={{ background: 'var(--color-background-popover)', border: '1px solid var(--color-border)', borderRadius: 8 }} />
                  <Bar dataKey="v" fill="var(--wj-floresta)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </span>
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={3}>
            <Heading level={2}>Pedidos por estado</Heading>
            <VStack gap={1.5} as="ul" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {byStatus.map((b) => (
                <HStack as="li" key={b.s} gap={3} vAlign="center">
                  <span style={{ flex: 'none', width: 'min(150px, 40%)' }}><Text textWrap="nowrap">{STATUS[b.s].label}</Text></span>
                  <span style={{ flex: 1, height: 12, borderRadius: 6, background: 'var(--color-background-muted)', overflow: 'hidden' }}>
                    <span style={{ display: 'block', height: '100%', width: `${b.n / maxN * 100}%`, background: b.s === 'cancelado' ? 'var(--color-border-emphasized)' : 'var(--wj-floresta)' }} />
                  </span>
                  <Text hasTabularNumbers weight="semibold">{b.n}</Text>
                </HStack>
              ))}
            </VStack>
          </VStack>
        </Card>
      </Grid>

      <Grid columns={{ minWidth: 360, max: 2 }} gap={5}>
        <VStack gap={2}>
          <Heading level={2}>Precisa de resposta</Heading>
          {action.length === 0 ? <EmptyState isCompact title="Tudo respondido" description="Pedidos novos e comprovativos aparecem aqui." /> : (
            <Table<Order> data={action} idKey="id" density="compact" columns={[
              { key: 'code', header: 'Pedido', renderCell: (o) => <VStack gap={0}><Link href={'#admin-pedido-' + o.id} label={o.title}>{o.title}</Link><Text color="secondary" size="sm">{o.profile.name || 'Sem nome'}</Text></VStack> },
              { key: 'st', header: 'Falta', renderCell: (o) => awaitingPaymentCheck(o) ? <Text weight="semibold">Confirmar pagamento</Text> : <Text>Fazer orçamento</Text> },
              { key: 'at', header: 'Desde', align: 'end', renderCell: (o) => <Text textWrap="nowrap">{date(o.payment?.sentAt ?? o.createdAt)}</Text> },
            ]} />
          )}
        </VStack>
        <VStack gap={2}>
          <Heading level={2}>Próximas entregas</Heading>
          {deliveries.length === 0 ? <EmptyState isCompact title="Sem entregas marcadas" description="A data entra aqui quando confirma um pagamento." /> : (
            <Table<Order> data={deliveries} idKey="id" density="compact" columns={[
              { key: 'code', header: 'Pedido', renderCell: (o) => <Link href={'#admin-pedido-' + o.id} label={o.title}>{o.title}</Link> },
              { key: 'st', header: 'Estado', renderCell: (o) => <StatusBadge s={o.admin.status} /> },
              { key: 'd', header: 'Entrega', align: 'end', renderCell: (o) => <Text textWrap="nowrap" weight={o.admin.deliveryDate! < Date.now() ? 'bold' : 'normal'}>{date(o.admin.deliveryDate)}</Text> },
            ]} />
          )}
        </VStack>
      </Grid>
    </VStack>
  );
}

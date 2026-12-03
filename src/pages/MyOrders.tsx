import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Banner } from '@astryxdesign/core/Banner';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Selector } from '@astryxdesign/core/Selector';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Spinner } from '@astryxdesign/core/Spinner';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { STATUS, date, dateTime, kz, totals, type Order } from '../lib/model';
import { QuoteSheet } from '../brand/QuoteSheet';
import { Files, StatusBadge, Track, go } from '../ui';

const page = { paddingBlock: 6 as const, paddingInline: 4 as const, maxWidth: 1000, width: '100%', style: { marginInline: 'auto' } };

export function MyOrders() {
  const { myOrders, load, settings } = useStore();
  return (
    <VStack gap={5} {...page}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={1}>
          <Heading level={1}>Os meus pedidos</Heading>
          <Text color="secondary">O estado de cada pedido atualiza aqui assim que a oficina avança.</Text>
        </VStack>
        <Button label="Novo pedido" variant="primary" href="#pedir" />
      </HStack>
      {load === 'loading' ? <Spinner label="A carregar pedidos" /> : myOrders.length === 0 ? (
        <EmptyState title="Ainda não fez nenhum pedido" description="Envie fotos ou um esboço da peça que quer. O orçamento aparece aqui." actions={<Button label="Pedir orçamento" variant="primary" href="#pedir" />} />
      ) : (
        <List hasDividers edge="flush">
          {myOrders.map((o) => (
            <ListItem key={o.id} href={'#pedido-' + o.id} label={<Text weight="semibold">{o.title}</Text>}
              description={<VStack gap={1} paddingBlockStart={1}><Text color="secondary">{o.code}, pedido a {date(o.createdAt)}</Text><Track s={o.admin.status} /></VStack>}
              endContent={<VStack gap={1} hAlign="end"><StatusBadge s={o.admin.status} />{o.admin.quote && <Text hasTabularNumbers textWrap="nowrap">{kz(totals(o.admin.quote, settings).total)}</Text>}</VStack>} />
          ))}
        </List>
      )}
    </VStack>
  );
}

export function OrderDetail({ id }: { id: string }) {
  const st = useStore();
  const toast = useToast();
  const o = st.myOrders.find((x) => x.id === id);
  const [payOpen, setPayOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!o) {
    if (st.load === 'loading') return <VStack {...page}><Spinner label="A carregar pedido" /></VStack>;
    return <VStack {...page}><EmptyState title="Pedido não encontrado" description="O link pode estar errado, ou o pedido pertence a outra conta." actions={<Button label="Ver os meus pedidos" href="#pedidos" />} /></VStack>;
  }
  const a = o.admin;
  const q = a.status !== 'recebido' && a.status !== 'em_analise' ? a.quote : undefined;
  const canPay = a.status === 'orcamentado' && !o.payment;
  const canCancel = (a.status === 'recebido' || a.status === 'em_analise' || a.status === 'orcamentado') && !o.payment && !o.cancelledAt;
  const total = q ? totals(q, st.settings).total : 0;

  async function cancel() {
    setBusy(true);
    try { await st.patchMyOrder(o!.id, { cancelledAt: Date.now() }); toast({ body: `Pedido ${o!.code} cancelado.` }); setCancelOpen(false); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível cancelar.' }); }
    finally { setBusy(false); }
  }

  return (
    <VStack gap={6} {...page}>
      <VStack gap={3}>
        <HStack><Button label="Todos os pedidos" variant="ghost" href="#pedidos" /></HStack>
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
          <VStack gap={1}>
            <Text color="secondary">{o.code}</Text>
            <Heading level={1}>{o.title}</Heading>
          </VStack>
          <StatusBadge s={a.status} />
        </HStack>
        <Track s={a.status} />
        <Text size="lg">{a.status === 'orcamentado' && o.payment ? 'Recebemos o comprovativo. Confirmamos o pagamento em breve.' : STATUS[a.status].client}</Text>
      </VStack>

      {a.deliveryDate && a.status !== 'entregue' && a.status !== 'cancelado' && (
        <Banner status="info" title={`Entrega prevista: ${date(a.deliveryDate)}`} description="Ligamos antes para combinar a hora." collapsible={false} />
      )}

      {canPay && (
        <Card variant="yellow" padding={5}>
          <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
            <VStack gap={0.5}>
              <Text weight="semibold">Orçamento pronto: {kz(total)}</Text>
              <Text>Prazo de {q?.leadDays} dias depois do pagamento. Veja a folha abaixo.</Text>
            </VStack>
            <Button label="Aceitar e pagar" variant="primary" size="lg" onClick={() => setPayOpen(true)} />
          </HStack>
        </Card>
      )}

      {q ? <QuoteSheet o={o} q={q} s={st.settings} /> : a.status !== 'cancelado' && (
        <Card variant="muted" padding={5}><Text>A folha de orçamento aparece aqui quando estiver pronta. Avisamos pelo telefone da sua ficha se faltar alguma informação.</Text></Card>
      )}

      <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
        <VStack gap={3}>
          <Heading level={2}>O que enviou</Heading>
          <MetadataList>
            <MetadataListItem label="Tipo">{o.category}</MetadataListItem>
            {o.dims && <MetadataListItem label="Medidas">{o.dims.w} × {o.dims.h} × {o.dims.d} cm</MetadataListItem>}
            {o.budget ? <MetadataListItem label="Valor previsto">{kz(o.budget)}</MetadataListItem> : null}
            {o.deadline && <MetadataListItem label="Para quando">{o.deadline}</MetadataListItem>}
          </MetadataList>
          <Text>{o.description}</Text>
          <Files files={o.files} />
        </VStack>
        <VStack gap={3}>
          <Heading level={2}>Histórico</Heading>
          <List density="compact">
            {[...a.history].reverse().map((hst, i) => (
              <ListItem key={i} label={STATUS[hst.status].label} description={hst.note ? <Text color="secondary">{hst.note}</Text> : undefined} endContent={<Text color="secondary" textWrap="nowrap">{dateTime(hst.at)}</Text>} />
            ))}
            {o.payment && <ListItem label="Comprovativo enviado" description={<Text color="secondary">{o.payment.method}</Text>} endContent={<Text color="secondary" textWrap="nowrap">{dateTime(o.payment.sentAt)}</Text>} />}
            {o.cancelledAt && <ListItem label="Cancelado por si" endContent={<Text color="secondary" textWrap="nowrap">{dateTime(o.cancelledAt)}</Text>} />}
          </List>
          {canCancel && <HStack><Button label="Cancelar pedido" variant="ghost" onClick={() => setCancelOpen(true)} /></HStack>}
        </VStack>
      </Grid>

      {payOpen && q && <PayDialog o={o} total={total} onClose={() => setPayOpen(false)} />}
      <Dialog isOpen={cancelOpen} onOpenChange={setCancelOpen} width={440}>
        <DialogHeader title={`Cancelar o pedido ${o.code}?`} onOpenChange={setCancelOpen} />
        <VStack gap={4} padding={5}>
          <Text>A oficina deixa de trabalhar neste orçamento. Para retomar, terá de fazer um pedido novo.</Text>
          <HStack gap={2} hAlign="end" wrap="wrap">
            <Button label="Manter pedido" onClick={() => setCancelOpen(false)} />
            <Button label="Cancelar pedido" variant="destructive" isLoading={busy} onClick={cancel} />
          </HStack>
        </VStack>
      </Dialog>
    </VStack>
  );
}

const METHODS = ['Transferência bancária', 'Multicaixa Express', 'Depósito no balcão'];

function PayDialog({ o, total, onClose }: { o: Order; total: number; onClose: () => void }) {
  const st = useStore();
  const toast = useToast();
  const s = st.settings;
  const [method, setMethod] = useState<string | null>(METHODS[0]);
  const [file, setFile] = useState<File | null>(null);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');

  const copy = async (k: string, v: string) => { try { await navigator.clipboard.writeText(v); setCopied(k); } catch { setCopied(''); } };

  async function send() {
    setTried(true);
    if (!file) return;
    setBusy(true);
    try {
      const proof = await st.upload(file);
      await st.patchMyOrder(o.id, { acceptedAt: Date.now(), payment: { method: method ?? METHODS[0], reference: o.code, proof, sentAt: Date.now() } });
      toast({ body: 'Comprovativo enviado. Avisamos quando o pagamento for confirmado.' });
      onClose();
      go('pedido-' + o.id);
    } catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'O envio falhou. Tente de novo.' }); }
    finally { setBusy(false); }
  }

  return (
    <Dialog isOpen onOpenChange={(v) => !v && onClose()} width={520} purpose="form">
      <DialogHeader title="Aceitar e pagar" subtitle={`${o.code}, ${kz(total)}`} onOpenChange={(v) => !v && onClose()} />
      <VStack gap={4} padding={5}>
        <Text>Pague o valor total e envie o comprovativo. Use o código do pedido como descritivo.</Text>
        <MetadataList>
          <MetadataListItem label="Valor"><HStack gap={2} vAlign="center"><Text weight="semibold">{kz(total)}</Text></HStack></MetadataListItem>
          <MetadataListItem label="Descritivo"><HStack gap={2} vAlign="center"><Text>{o.code}</Text><Button size="sm" variant="ghost" label={copied === 'ref' ? 'Copiado' : 'Copiar'} onClick={() => copy('ref', o.code)} /></HStack></MetadataListItem>
          {s.bank && <MetadataListItem label="Banco">{s.bank}</MetadataListItem>}
          {s.iban && <MetadataListItem label="IBAN"><HStack gap={2} vAlign="center" wrap="wrap"><Text wordBreak="break-all">{s.iban}</Text><Button size="sm" variant="ghost" label={copied === 'iban' ? 'Copiado' : 'Copiar'} onClick={() => copy('iban', s.iban)} /></HStack></MetadataListItem>}
          {s.holder && <MetadataListItem label="Titular">{s.holder}</MetadataListItem>}
          {s.express && <MetadataListItem label="Multicaixa Express">{s.express}</MetadataListItem>}
        </MetadataList>
        {!s.iban && !s.express && <Banner status="warning" title="Dados de pagamento por configurar" description="Contacte a Woodji para receber o IBAN antes de pagar." collapsible={false} />}
        <Selector label="Como pagou" options={METHODS} value={method ?? undefined} onChange={setMethod} width="100%" />
        <FileInput label="Comprovativo" mode="dropzone" value={file} onChange={(f) => setFile(Array.isArray(f) ? f[0] ?? null : f)} accept="image/*,application/pdf" maxSize={20 * 1024 * 1024}
          isRequired description="Foto ou PDF do talão ou da confirmação no telemóvel." status={tried && !file ? { type: 'error', message: 'Junte o comprovativo para enviar.' } : undefined} />
        <HStack gap={2} hAlign="end" wrap="wrap">
          <Button label="Fechar" onClick={onClose} />
          <Button label="Enviar comprovativo" variant="primary" isLoading={busy} onClick={send} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

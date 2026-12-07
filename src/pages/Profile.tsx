import { useEffect, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Divider } from '@astryxdesign/core/Divider';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { kz, totals, type Profile } from '../lib/model';
import { Stat } from '../ui';

export function ProfilePage({ embedded = false }: { embedded?: boolean }) {
  const st = useStore();
  const toast = useToast();
  const [f, setF] = useState<Profile>(st.profile);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  // carrega a ficha quando chega da base de dados (sem apagar o que já foi escrito)
  const [touched, setTouched] = useState(false);
  const savedJson = JSON.stringify(st.profile);
  useEffect(() => { if (!touched) setF(st.profile); }, [savedJson]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: keyof Profile) => (v: string) => { setTouched(true); setF((x) => ({ ...x, [k]: v })); };
  const dirty = JSON.stringify(f) !== JSON.stringify(st.profile);
  const errName = !f.name.trim() ? 'Indique o seu nome.' : '';
  const errPhone = f.phone.replace(/\D/g, '').length < 9 ? 'Indique um telefone com pelo menos 9 dígitos.' : '';
  const errMail = f.email && !/^\S+@\S+\.\S+$/.test(f.email) ? 'O email não parece completo, por exemplo nome@exemplo.ao.' : '';

  const paid = st.myOrders.filter((o) => o.admin.paidAt);
  const spent = paid.reduce((a, o) => a + (o.admin.paidAmount ?? (o.admin.quote ? totals(o.admin.quote, st.settings).total : 0)), 0);
  const open = st.myOrders.filter((o) => !['entregue', 'cancelado'].includes(o.admin.status)).length;

  async function save(e?: React.FormEvent) {
    e?.preventDefault(); setTried(true);
    if (errName || errPhone || errMail) return;
    setBusy(true);
    try { await st.saveProfile({ ...f, name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim() }); setTouched(false); toast({ body: 'Ficha guardada.' }); }
    catch (err) { toast({ type: 'error', body: err instanceof Error ? err.message : 'Não foi possível guardar. Tente de novo.' }); }
    finally { setBusy(false); }
  }
  const stt = (m: string) => (tried && m ? { type: 'error' as const, message: m } : undefined);

  return (
    <form onSubmit={save} noValidate style={{ display: "contents" }}>
    <VStack gap={6} paddingBlock={embedded ? 0 : 6} paddingInline={embedded ? 0 : 4} maxWidth={820} width="100%" style={{ marginInline: embedded ? undefined : 'auto' }}>
      {!embedded && <>
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Avatar name={f.name || 'Cliente'} size="lg" tooltip={false} />
        <VStack gap={0.5}>
          <Heading level={1}>Ficha de cliente</Heading>
          <Text color="secondary">Usamos estes dados nos orçamentos, nas faturas e para combinar a entrega.</Text>
        </VStack>
      </HStack>

      <Grid columns={{ minWidth: 160, max: 3 }} gap={4}>
        <Stat label="Pedidos" value={String(st.myOrders.length)} />
        <Stat label="Em curso" value={String(open)} />
        <Stat label="Total pago" value={kz(spent)} />
      </Grid>
      <Divider />
      </>}

      <Heading level={2}>Contacto</Heading>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <TextInput label="Nome completo" value={f.name} onChange={set('name')} autoComplete="name" isRequired status={stt(errName)} />
        <TextInput label="Telefone" type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" isRequired status={stt(errPhone)} />
        <TextInput label="Email" type="email" value={f.email} onChange={set('email')} autoComplete="email" isOptional status={stt(errMail)} />
        <TextInput label="Empresa" value={f.company} onChange={set('company')} autoComplete="organization" isOptional />
        <TextInput label="NIF" value={f.nif} onChange={set('nif')} isOptional description="Para a fatura sair em seu nome ou da empresa." />
      </Grid>

      {!embedded && <>
      <Heading level={2}>Morada de entrega</Heading>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <TextInput label="Rua, número, bairro" value={f.address} onChange={set('address')} autoComplete="street-address" isOptional />
        <TextInput label="Cidade" value={f.city} onChange={set('city')} autoComplete="address-level2" isOptional />
      </Grid>
      <TextArea label="Indicações para a entrega" value={f.notes} onChange={set('notes')} rows={3} isOptional placeholder="Prédio sem elevador, 3.º andar. Portão azul." />
      </>}

      <HStack gap={2} wrap="wrap">
        <Button type="submit" label="Guardar ficha" variant="primary" isLoading={busy} isDisabled={!dirty && !tried} />
        {dirty && <Button label="Desfazer alterações" variant="ghost" onClick={() => { setTouched(false); setF(st.profile); }} />}
      </HStack>
    </VStack>
    </form>
  );
}

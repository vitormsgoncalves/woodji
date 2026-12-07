import { useEffect, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Switch } from '@astryxdesign/core/Switch';
import { useToast } from '@astryxdesign/core/Toast';
import { useStore } from '../lib/store';
import { uid, type Settings } from '../lib/model';

export function SettingsPage() {
  const st = useStore();
  const toast = useToast();
  const [f, setF] = useState<Settings>(st.settings);
  const [busy, setBusy] = useState(false);
  const saved = JSON.stringify(st.settings);
  useEffect(() => { setF(st.settings); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(f) !== saved;
  const set = <K extends keyof Settings>(k: K) => (v: Settings[K]) => setF((x) => ({ ...x, [k]: v }));

  async function save() {
    if (f.materials.some((m) => !m.name.trim())) { toast({ type: 'error', body: 'Dê nome a todos os materiais antes de guardar.' }); return; }
    setBusy(true);
    try { await st.saveSettings(f); toast({ body: 'Definições guardadas. Os novos orçamentos usam estes valores.' }); }
    catch (e) { toast({ type: 'error', body: e instanceof Error ? e.message : 'Não foi possível guardar.' }); }
    finally { setBusy(false); }
  }

  return (
    <VStack gap={6} maxWidth={860}>
      <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
        <VStack gap={0.5}>
          <Heading level={1}>Definições da loja</Heading>
          <Text color="secondary">Contactos e dados de pagamento aparecem aos clientes. Os preços servem para calcular cada orçamento.</Text>
        </VStack>
        <Button label="Guardar definições" variant="primary" onClick={save} isLoading={busy} isDisabled={!dirty} />
      </HStack>

      <Heading level={2}>Contactos</Heading>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <TextInput label="Nome da empresa" value={f.company} onChange={set('company')} />
        <TextInput label="Telefone" type="tel" value={f.phone} onChange={set('phone')} placeholder="923 000 000" />
        <TextInput label="Email" type="email" value={f.email} onChange={set('email')} placeholder="orcamentos@woodji.ao" />
        <TextInput label="Morada" value={f.address} onChange={set('address')} />
      </Grid>

      <Divider />
      <Heading level={2}>Pagamento</Heading>
      <Text color="secondary">Mostrado ao cliente quando aceita o orçamento. A loja não processa pagamentos: o cliente paga no banco e envia o comprovativo.</Text>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        <TextInput label="Banco" value={f.bank} onChange={set('bank')} placeholder="BAI" />
        <TextInput label="Titular da conta" value={f.holder} onChange={set('holder')} />
        <TextInput label="IBAN" value={f.iban} onChange={set('iban')} placeholder="AO06 0000 0000 0000 0000 0000 0" />
        <TextInput label="Número Multicaixa Express" type="tel" value={f.express} onChange={set('express')} isOptional />
      </Grid>
      <VStack gap={2}>
        <Heading level={3}>Métodos que o cliente vê</Heading>
        <Switch label="Multicaixa Express" description={st.expressEnabled ? 'Automático: o cliente recebe o pedido na app e o pedido fica pago sozinho.' : 'Manual: o cliente paga para o número acima e envia a captura do ecrã. O modo automático liga-se com o contrato ProxyPay.'} value={f.payExpress} onChange={set('payExpress')} />
        <Switch label="Cartão Visa" description="Precisa de um link de pagamento do banco ou do prestador de pagamentos." value={f.payVisa} onChange={set('payVisa')} />
        {f.payVisa && <TextInput label="Link de pagamento com cartão" type="url" value={f.visaLink} onChange={set('visaLink')} isOptional placeholder="https://pagamentos.exemplo.ao/pagar?ref={codigo}&valor={valor}"
          description="Pode usar {codigo} e {valor}: são trocados pelo código do pedido e o total. Sem link, o cliente vê o cartão como disponível em breve." />}
        <Switch label="Transferência bancária" description="Mostra o banco, o IBAN e o titular." value={f.payTransfer} onChange={set('payTransfer')} />
      </VStack>

      <Divider />
      <Heading level={2}>Preços e prazos</Heading>
      <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
        <NumberInput label="Mão de obra sugerida" units="%" value={f.laborPct} onChange={set('laborPct')} min={0} max={300} description="Sobre o valor das peças." />
        <NumberInput label="IVA" units="%" value={f.vatPct} onChange={set('vatPct')} min={0} max={100} />
        <NumberInput label="Prazo habitual" units="dias" value={f.leadDays} onChange={set('leadDays')} min={1} isIntegerOnly />
      </Grid>

      <VStack gap={2}>
        <Heading level={3}>Materiais</Heading>
        <Text color="secondary">Preço por m² de chapa ou madeira, já com a sua margem.</Text>
        {f.materials.map((m, i) => (
          <HStack key={m.id} gap={2} vAlign="end" wrap="wrap">
            <span style={{ flex: '2 1 220px' }}><TextInput label={`Material ${i + 1}`} value={m.name} onChange={(v) => set('materials')(f.materials.map((x) => (x.id === m.id ? { ...x, name: v } : x)))} /></span>
            <span style={{ flex: '1 1 160px' }}><NumberInput label="Preço por m²" units="Kz" value={m.m2} onChange={(v) => set('materials')(f.materials.map((x) => (x.id === m.id ? { ...x, m2: v } : x)))} min={0} step={500} /></span>
            <Button variant="ghost" label={`Remover ${m.name || 'material'}`} onClick={() => set('materials')(f.materials.filter((x) => x.id !== m.id))} isDisabled={f.materials.length < 2} />
          </HStack>
        ))}
        <HStack><Button label="Adicionar material" onClick={() => set('materials')([...f.materials, { id: uid(), name: '', m2: 0 }])} /></HStack>
      </VStack>

      <HStack gap={2}>
        <Button label="Guardar definições" variant="primary" onClick={save} isLoading={busy} isDisabled={!dirty} />
        {dirty && <Button label="Desfazer alterações" variant="ghost" onClick={() => setF(st.settings)} />}
      </HStack>
    </VStack>
  );
}

import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Banner } from '@astryxdesign/core/Banner';
import { Divider } from '@astryxdesign/core/Divider';
import { useStore, type Provider } from '../lib/store';
import { siGoogle } from 'simple-icons';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={siGoogle.path} fill={'#' + siGoogle.hex} /></svg>
);

/** Entrada ou registo com Google ou link por email. A conta cria-se na primeira entrada. */
export function AuthCard({ title, description }: { title: string; description: string }) {
  const st = useStore();
  const [busy, setBusy] = useState<'' | Provider | 'email'>('');
  // Se o regresso do Google trouxer um erro, mostra-o em vez de ficar parado.
  const [error, setError] = useState(() => {
    const q = new URLSearchParams(location.search + '&' + location.hash.replace(/^#/, ''));
    const msg = q.get('error_description');
    return msg ? `A entrada com Google não terminou: ${msg.replace(/\+/g, ' ')}. Tente de novo.` : '';
  });
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');

  async function go(p: Provider) {
    setError(''); setBusy(p);
    try { await st.signIn(p); } catch (e) { setError(e instanceof Error ? e.message : 'A entrada falhou. Tente de novo.'); setBusy(''); }
  }
  async function byEmail(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Escreva um email completo, por exemplo nome@exemplo.ao.'); return; }
    setBusy('email');
    try { await st.signInEmail(email.trim()); setSent(email.trim()); }
    catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível enviar o email.'); }
    finally { setBusy(''); }
  }

  return (
    <Card padding={6} width="100%" maxWidth={520}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>{title}</Heading>
          <Text color="secondary">{description}</Text>
        </VStack>
        <VStack gap={2}>
          <Button label="Continuar com Google" icon={<GoogleIcon />} size="lg" width="100%" onClick={() => go('google')} isLoading={busy === 'google'} isDisabled={!!busy && busy !== 'google'} />
        </VStack>
        <HStack gap={2} vAlign="center"><Divider /><Text color="secondary" textWrap="nowrap">ou com o email</Text><Divider /></HStack>
        {sent ? (
          <Banner status="success" title="Verifique o seu email" description={`Enviámos um link de entrada para ${sent}. Abra-o neste dispositivo.`} collapsible={false} />
        ) : (
          <form onSubmit={byEmail} noValidate>
            <HStack gap={2} vAlign="end" wrap="wrap">
              <span style={{ flex: '1 1 220px' }}><TextInput label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} placeholder="nome@exemplo.ao" /></span>
              <Button type="submit" label="Enviar link de entrada" isLoading={busy === 'email'} />
            </HStack>
          </form>
        )}
        {error && <Banner status="error" title="Não entrou" description={error} collapsible={false} />}
        <Text color="secondary" size="sm">Na primeira entrada a conta é criada. Usamos o nome e o email só para os seus pedidos.</Text>
      </VStack>
    </Card>
  );
}

/** Mostra o cartão de entrada em vez da página, quando a loja exige conta e ninguém entrou. */
export function NeedsAccount({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const st = useStore();
  if (st.mode !== 'supabase' || st.signedIn) return <>{children}</>;
  if (!st.authReady) return null;
  return (
    <VStack paddingBlock={8} paddingInline={4} hAlign="center" width="100%">
      <AuthCard title={title} description={description} />
    </VStack>
  );
}

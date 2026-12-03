import { useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { Table } from '@astryxdesign/core/Table';
import { Card } from '@astryxdesign/core/Card';
import { BRAND, Logo, Mark } from '../brand/Logo';
import { Drawing } from '../brand/Drawing';
import { StatusBadge, Track } from '../ui';

const COLORS = [
  { n: 'Floresta', hex: BRAND.floresta, ink: '#F4F3EF', use: 'Cor principal. Marca, botões principais, a banda de abertura.' },
  { n: 'Pinho', hex: BRAND.pinho, ink: '#1C211E', use: 'Acento. Um destaque por ecrã: o passo atual, um aviso de pagamento.' },
  { n: 'Mukwa', hex: BRAND.mukwa, ink: '#F4F3EF', use: 'Apoio. Cotas do desenho técnico, carimbo, números de passos.' },
  { n: 'Serradura', hex: BRAND.serradura, ink: '#1C211E', use: 'Fundo das páginas claras.' },
  { n: 'Carvão', hex: BRAND.carvao, ink: '#F4F3EF', use: 'Texto. Nunca preto puro.' },
  { n: 'Noite', hex: BRAND.noite, ink: '#F4F3EF', use: 'Fundo do modo escuro.' },
];

const VOICE = [
  { id: '1', rule: 'Diga o preço e o prazo, sem rodeios', yes: 'Total: 485 000 Kz. Entrega em 21 dias.', no: 'Temos uma proposta muito competitiva para si!' },
  { id: '2', rule: 'Botões dizem o que acontece', yes: 'Enviar comprovativo', no: 'Submeter' },
  { id: '3', rule: 'Erros explicam como resolver', yes: 'Junte pelo menos uma foto, esboço ou documento.', no: 'Erro no formulário.' },
  { id: '4', rule: 'Fale da peça, não de nós', yes: 'O roupeiro está pronto para entrega.', no: 'A Woodji tem o prazer de informar…' },
  { id: '5', rule: 'Medidas sempre em cm, valores em Kz', yes: '180 × 220 × 60 cm', no: '1,8 m por 2,2 metros' },
];

export function Brand() {
  const [copied, setCopied] = useState('');
  const copy = async (hex: string) => { try { await navigator.clipboard.writeText(hex); setCopied(hex); } catch { setCopied(''); } };
  return (
    <VStack gap={8} paddingBlock={6} paddingInline={4} maxWidth={1100} width="100%" style={{ marginInline: 'auto' }}>
      <VStack gap={2}>
        <Heading level={1}>Guia da marca Woodji</Heading>
        <Text color="secondary" size="lg">Wood, de madeira, e ji, curto e fácil de dizer. A marca é uma oficina que mostra o trabalho: medidas, desenho, preço. Estas regras servem para o site, as folhas de orçamento, a carrinha e as redes sociais.</Text>
      </VStack>

      <VStack gap={4} as="section" aria-labelledby="b-logo">
        <Heading level={2} id="b-logo">Logótipo</Heading>
        <Text>O símbolo é o topo de um tronco serrado: três anéis de crescimento e o corte em cunha da serra. Ao lado, o nome em minúsculas, em Big Shoulders Display ExtraBold.</Text>
        <Grid columns={{ minWidth: 240, max: 3 }} gap={3}>
          <Card padding={6}><VStack gap={3} hAlign="center"><Logo size={56} /><Text color="secondary">Versão principal</Text></VStack></Card>
          <Card padding={6} variant="default"><VStack gap={3} hAlign="center"><span className="wj-swatch" style={{ background: BRAND.floresta, color: BRAND.serradura, minHeight: 0, alignItems: 'center', ['--wj-wordmark' as string]: BRAND.serradura }}><Logo size={56} /></span><Text color="secondary">Sobre Floresta</Text></VStack></Card>
          <Card padding={6}><VStack gap={3} hAlign="center"><HStack gap={4} vAlign="center"><Mark size={56} /><span style={{ color: 'var(--color-text-primary)' }}><Mark size={56} mono title="Woodji, versão a uma cor" /></span></HStack><Text color="secondary">Símbolo sozinho e a uma cor</Text></VStack></Card>
        </Grid>
        <Grid columns={{ minWidth: 260, max: 2 }} gap={4}>
          <VStack gap={1}><Heading level={3}>Sim</Heading><Text>Deixe à volta do logótipo um espaço livre igual a metade da altura do símbolo. Tamanho mínimo: 24 px de altura no ecrã, 10 mm impresso.</Text></VStack>
          <VStack gap={1}><Heading level={3}>Não</Heading><Text>Não estique, não rode, não mude as cores dos anéis, não junte sombras, não ponha o logótipo diretamente sobre fotografias com muito detalhe.</Text></VStack>
        </Grid>
      </VStack>

      <Divider />

      <VStack gap={4} as="section" aria-labelledby="b-cor">
        <Heading level={2} id="b-cor">Cor</Heading>
        <Text>Floresta domina, Pinho aparece uma vez por ecrã, Mukwa marca os detalhes técnicos. As cores vêm da madeira: a folha, a resina do pinho e o mukwa, madeira africana de tom avermelhado.</Text>
        <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
          {COLORS.map((c) => (
            <VStack key={c.n} gap={1.5}>
              <span className="wj-swatch" style={{ background: c.hex, color: c.ink, border: '1px solid var(--color-border)' }}>
                <strong style={{ fontFamily: 'var(--font-family-heading)', fontSize: 24 }}>{c.n}</strong>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{c.hex}</span>
              </span>
              <Text color="secondary">{c.use}</Text>
              <HStack><Button size="sm" variant="ghost" label={copied === c.hex ? 'Copiado' : `Copiar ${c.hex}`} onClick={() => copy(c.hex)} /></HStack>
            </VStack>
          ))}
        </Grid>
      </VStack>

      <Divider />

      <VStack gap={4} as="section" aria-labelledby="b-tipo">
        <Heading level={2} id="b-tipo">Tipografia</Heading>
        <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
          <VStack gap={2}>
            <span style={{ fontFamily: 'var(--font-family-heading)', fontWeight: 800, fontSize: 64, lineHeight: 1 }}>Aa 0123</span>
            <Heading level={3}>Big Shoulders Display</Heading>
            <Text color="secondary">Títulos, números grandes, preços e o logótipo. Pesos 700 e 800. Condensada como as letras pintadas em caixotes de madeira.</Text>
          </VStack>
          <VStack gap={2}>
            <span style={{ fontWeight: 500, fontSize: 64, lineHeight: 1 }}>Aa 0123</span>
            <Heading level={3}>Hanken Grotesk</Heading>
            <Text color="secondary">Todo o texto corrido, formulários e tabelas. Pesos 400 a 700. Mínimo 16 px no telemóvel.</Text>
          </VStack>
        </Grid>
      </VStack>

      <Divider />

      <VStack gap={4} as="section" aria-labelledby="b-voz">
        <Heading level={2} id="b-voz">Como escrevemos</Heading>
        <span className="wj-scroll">
          <Table data={VOICE} idKey="id" columns={[
            { key: 'rule', header: 'Regra', renderCell: (r) => <Text weight="semibold">{r.rule}</Text> },
            { key: 'yes', header: 'Assim', renderCell: (r) => <Text>{r.yes}</Text> },
            { key: 'no', header: 'Assim não', renderCell: (r) => <Text color="secondary" hasStrikethrough>{r.no}</Text> },
          ]} />
        </span>
      </VStack>

      <Divider />

      <VStack gap={4} as="section" aria-labelledby="b-el">
        <Heading level={2} id="b-el">Elementos</Heading>
        <Grid columns={{ minWidth: 300, max: 2 }} gap={6}>
          <VStack gap={2}>
            <Heading level={3}>Desenho técnico</Heading>
            <Text color="secondary">Gerado a partir das medidas de cada orçamento: frente, lado e perspetiva, com cotas em cm. Linhas na cor do texto, cotas em Mukwa, papel milimétrico.</Text>
            <Drawing w={160} h={75} d={90} shape="mesa" title="mesa de jantar" compact />
          </VStack>
          <VStack gap={3}>
            <Heading level={3}>Carimbo</Heading>
            <HStack gap={3} wrap="wrap"><span className="wj-stamp">ORÇAMENTO</span><span className="wj-stamp">PAGO</span></HStack>
            <Text color="secondary">Aparece só na folha de orçamento, ligeiramente rodado, como um carimbo de oficina.</Text>
            <Heading level={3}>Estados do pedido</Heading>
            <HStack gap={1} wrap="wrap"><StatusBadge s="recebido" /><StatusBadge s="orcamentado" /><StatusBadge s="em_producao" /><StatusBadge s="entregue" /></HStack>
            <Track s="em_producao" />
            <Text color="secondary">Sete etapas, sempre pela mesma ordem. O segmento da etapa atual é Pinho.</Text>
          </VStack>
        </Grid>
      </VStack>
    </VStack>
  );
}

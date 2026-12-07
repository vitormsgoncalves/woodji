import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useStore } from '../lib/store';
import { Plank, Backdrop } from '../brand/Plank';
import { LogSlice, PieceStage } from '../brand/Story';
import { ProjectCard, ProjectDialog } from './Projects';
import { groupOf, type Project, type Material } from '../lib/model';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';

const STEPS = [
  { t: 'Comece com o que tem', d: 'Uma foto do espaço, um desenho num papel, uma imagem que guardou do Instagram. Se souber as medidas, melhor. Se não souber, nós medimos.' },
  { t: 'Nós medimos e desenhamos', d: 'Recebe uma folha de orçamento com o desenho técnico, as medidas em centímetros, a madeira escolhida, o preço e o prazo de entrega.' },
  { t: 'A madeira ganha forma', d: 'Depois do pagamento, a peça entra na oficina: corte, montagem, lixa, verniz. Vê em que etapa está, sempre que quiser.' },
  { t: 'Chega a sua casa', d: 'Combinamos a hora, entregamos e montamos. O pedido fica guardado na sua ficha para a próxima vez.' },
];

export function Home() {
  const { settings, myOrders, projects, p } = useStore();
  const [stage, setStage] = useState(0);
  const [open, setOpen] = useState<Project | null>(null);
  const steps = useRef<(HTMLElement | null)[]>([]);
  const strip = useRef<HTMLDivElement>(null);

  // O passo que está a meio do ecrã define o estado do desenho.
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.i)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const scrollStrip = (dir: number) => strip.current?.scrollBy({ left: dir * strip.current.clientWidth * 0.8, behavior: 'smooth' });
  const shown = projects.slice(0, 8);
  const woods = settings.materials.filter((m) => m.showHome !== false);

  return (
    <div className="wj-home">
      <section className="wj-h2" aria-labelledby="hero-t">
        <Backdrop texture={settings.heroWood} seed={11} className="wj-h2-bg" />
        <span className="wj-h2-shade" aria-hidden="true" />
        <span className="wj-wrap wj-h2-in">
          <span className="wj-h2-txt">
            <h1 id="hero-t">Madeira à sua medida.</h1>
            <p>Mande uma foto, um esboço ou só as medidas. Devolvemos o orçamento com desenho, preço e prazo, e fazemos a peça na nossa oficina.</p>
            <HStack gap={2} wrap="wrap">
              <Button label="Pedir orçamento" size="lg" href="#pedir" variant="primary" className="wj-pinho-btn" />
              {myOrders.length > 0
                ? <Button label={`Os meus pedidos (${myOrders.length})`} size="lg" href="#pedidos" variant="ghost" className="wj-light-btn" />
                : projects.length > 0 && <Button label="Ver trabalhos entregues" size="lg" href="#projetos" variant="ghost" className="wj-light-btn" />}
            </HStack>
          </span>
          <LogSlice className="wj-h2-log" />
        </span>
        <a className="wj-cue" href="#como">Veja como se faz</a>
      </section>

      <section id="como" className="wj-story" aria-labelledby="story-t">
        <span className="wj-wrap wj-story-in">
          <span className="wj-story-steps">
            <h2 id="story-t" className="wj-kicker">Do esboço à peça</h2>
            {STEPS.map((s, i) => (
              <article key={s.t} className={'wj-step' + (stage === i ? ' is-on' : '')} data-i={i} ref={(el) => { steps.current[i] = el; }}>
                <span className="wj-step-n" aria-hidden="true">{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </article>
            ))}
          </span>
          <span className="wj-story-pin" aria-live="polite">
            <PieceStage stage={stage} />
          </span>
        </span>
      </section>

      <section className="wj-woods" aria-labelledby="woods-t">
        <span className="wj-wrap">
          <VStack gap={2} className="wj-reveal">
            <h2 id="woods-t" className="wj-kicker">{settings.woodsTitle}</h2>
            <Text size="lg" color="secondary">{settings.woodsText}</Text>
          </VStack>
          <WoodsTabs woods={woods} />
        </span>
      </section>

      {(shown.length > 0 || p?.isAdmin) && (
        <section className="wj-work" aria-labelledby="work-t">
          <span className="wj-wrap">
            <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
              <VStack gap={1} className="wj-reveal">
                <h2 id="work-t" className="wj-kicker">Trabalhos entregues</h2>
                <Text size="lg" color="secondary">Peças feitas por medida, já em uso.</Text>
              </VStack>
              <HStack gap={2}>
                {shown.length > 2 && <><Button label="Anteriores" onClick={() => scrollStrip(-1)} /><Button label="Seguintes" onClick={() => scrollStrip(1)} /></>}
                <Button label={shown.length ? 'Ver todos' : 'Adicionar o primeiro'} variant={shown.length ? 'secondary' : 'primary'} href={shown.length ? '#projetos' : '#admin-projetos'} />
              </HStack>
            </HStack>
            {shown.length === 0
              ? <Text color="secondary">Só a equipa vê esta secção enquanto estiver vazia. Publique um pedido entregue ou adicione fotos de trabalhos antigos.</Text>
              : <div className="wj-strip" ref={strip}>{shown.map((x) => <ProjectCard key={x.id} p={x} onOpen={() => setOpen(x)} />)}</div>}
          </span>
        </section>
      )}

      <section className="wj-cta" aria-labelledby="cta-t">
        <Backdrop texture={settings.ctaWood} seed={5} className="wj-h2-bg" />
        <span className="wj-h2-shade" aria-hidden="true" />
        <span className="wj-wrap wj-cta-in wj-reveal">
          <h2 id="cta-t">Tem a ideia? Nós temos a madeira.</h2>
          <p>Envie fotos ou um esboço. A folha de orçamento chega a esta página, com desenho, preço e prazo.</p>
          <Button label="Pedir orçamento" size="lg" href="#pedir" variant="primary" className="wj-pinho-btn" />
        </span>
      </section>

      <footer className="wj-wrap wj-foot">
        <VStack gap={0.5}>
          <Heading level={3}>Woodji</Heading>
          <Text color="secondary">{settings.address}</Text>
        </VStack>
        <VStack gap={0.5}>
          {settings.phone && <Text>{settings.phone}</Text>}
          {settings.email && <Text>{settings.email}</Text>}
        </VStack>
      </footer>
      {open && <ProjectDialog p={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Madeiras da página inicial em dois separadores (maciças / placas), em tábuas curtas lado a lado. */
function WoodsTabs({ woods }: { woods: Material[] }) {
  const mac = woods.filter((m) => groupOf(m) === 'macico');
  const pla = woods.filter((m) => groupOf(m) === 'placa');
  const [tab, setTab] = useState<'macico' | 'placa'>(mac.length ? 'macico' : 'placa');
  const list = tab === 'macico' ? mac : pla;
  return (
    <VStack gap={4} style={{ marginTop: 28 }}>
      {mac.length > 0 && pla.length > 0 && (
        <span className="wj-woodtabs">
          <SegmentedControl label="Tipo de madeira" value={tab} onChange={(v) => setTab(v as 'macico' | 'placa')}>
            <SegmentedControlItem value="macico" label={`Maciças (${mac.length})`} />
            <SegmentedControlItem value="placa" label={`MDF e placas (${pla.length})`} />
          </SegmentedControl>
        </span>
      )}
      <span className="wj-planks is-grid" key={tab}>
        {list.map((m, i) => <Plank key={m.id} m={m} i={i} className="is-compact" />)}
      </span>
      <Text color="secondary">Não encontra a que procura? No pedido pode escolher <a href="#pedir">Outra</a> e descrevê-la, ou pedir que a Woodji aconselhe.</Text>
    </VStack>
  );
}

import { useEffect, useRef, useState } from 'react';
import { VStack } from '@astryxdesign/core/VStack';
import { HStack } from '@astryxdesign/core/HStack';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { useStore } from '../lib/store';
import { WoodGrain, SPECIES, speciesFor } from '../brand/Wood';
import { LogSlice, PieceStage } from '../brand/Story';
import { ProjectCard, ProjectDialog } from './Projects';
import type { Project } from '../lib/model';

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
  const woods = settings.materials.map((m) => ({ ...m, sp: speciesFor(m.id, m.name) }));

  return (
    <div className="wj-home">
      <section className="wj-h2" aria-labelledby="hero-t">
        <WoodGrain species="wenge" seed={11} className="wj-h2-bg" />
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
            <h2 id="woods-t" className="wj-kicker">Escolha a madeira</h2>
            <Text size="lg" color="secondary">Cada orçamento diz qual foi usada e porquê. Estas são as que temos na oficina.</Text>
          </VStack>
          <span className="wj-planks">
            {woods.map((m, i) => (
              <article key={m.id} className="wj-plank wj-reveal" style={{ ['--i' as string]: i }}>
                <WoodGrain species={m.sp} seed={i + 2} />
                <span className="wj-plank-txt" data-light={['pinho', 'mdf', 'contra', 'kambala'].includes(m.sp) ? '1' : undefined}>
                  <strong>{m.name}</strong>
                  <span>{SPECIES[m.sp].note}</span>
                </span>
              </article>
            ))}
          </span>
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
        <WoodGrain species="mukwa" seed={5} className="wj-h2-bg" />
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

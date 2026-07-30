import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styled, { css, keyframes } from 'styled-components';
import { useAuthStore } from '../store/authStore';
import { getSiteOrigin, usePageMeta } from '../hooks/usePageMeta';
import { isJwtExpired } from '../utils/jwt';

const fadeUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const kenBurns = keyframes`
  from { transform: scale(1.08); }
  to { transform: scale(1); }
`;

const bob = keyframes`
  0%, 100% { transform: translateY(0); opacity: 0.7; }
  50% { transform: translateY(6px); opacity: 1; }
`;

const Page = styled.div`
  min-height: 100vh;
  color: #0f274d;
  background: #eef2ef;
  font-family: 'Manrope', system-ui, sans-serif;
  scroll-behavior: smooth;
`;

const TopBar = styled.header<{ $scrolled: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px clamp(16px, 4vw, 48px);
  transition:
    background 0.28s ease,
    box-shadow 0.28s ease,
    padding 0.28s ease;
  background: ${(p) =>
    p.$scrolled ? 'rgba(238, 242, 239, 0.92)' : 'transparent'};
  backdrop-filter: ${(p) => (p.$scrolled ? 'blur(14px)' : 'none')};
  box-shadow: ${(p) =>
    p.$scrolled ? '0 1px 0 rgba(15, 39, 77, 0.08)' : 'none'};
`;

const BrandMark = styled(Link)<{ $light: boolean }>`
  font-family: 'Fraunces', Georgia, serif;
  font-weight: 700;
  font-size: 1.4rem;
  letter-spacing: -0.03em;
  color: ${(p) => (p.$light ? '#fff' : '#0f274d')};
  text-decoration: none;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.88;
    color: ${(p) => (p.$light ? '#fff' : '#0f274d')};
  }
`;

const NavActions = styled.nav`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
`;

const GhostLink = styled.a<{ $light: boolean }>`
  color: ${(p) => (p.$light ? 'rgba(255,255,255,0.88)' : '#0f274d')};
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  padding: 10px 12px;
  border-radius: 8px;
  transition:
    color 0.2s ease,
    background 0.2s ease;

  &:hover {
    color: ${(p) => (p.$light ? '#fff' : '#1a936f')};
    background: ${(p) =>
      p.$light ? 'rgba(255,255,255,0.1)' : 'rgba(15,39,77,0.05)'};
  }

  @media (max-width: 720px) {
    display: none;
  }
`;

const PrimaryBtn = styled(Link)<{ $light: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 42px;
  padding: 0 18px;
  border-radius: 999px;
  background: ${(p) => (p.$light ? '#fff' : '#0f274d')};
  color: ${(p) => (p.$light ? '#0f274d' : '#fff')} !important;
  font-weight: 700;
  font-size: 0.94rem;
  text-decoration: none;
  transition:
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
  box-shadow: ${(p) =>
    p.$light ? '0 8px 24px rgba(15, 39, 77, 0.18)' : 'none'};

  &:hover {
    background: ${(p) => (p.$light ? '#f3f6f4' : '#163a6b')};
    transform: translateY(-1px);
  }
`;

const AccentBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 999px;
  background: #1a936f;
  color: #fff !important;
  font-weight: 700;
  font-size: 1rem;
  text-decoration: none;
  transition:
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
  box-shadow: 0 12px 28px rgba(26, 147, 111, 0.28);

  &:hover {
    background: #157a5c;
    transform: translateY(-1px);
  }
`;

const OutlineBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 999px;
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  color: #fff !important;
  font-weight: 700;
  font-size: 1rem;
  text-decoration: none;
  backdrop-filter: blur(6px);
  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: #fff;
  }
`;

const DarkOutlineBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;
  border-radius: 999px;
  border: 1.5px solid rgba(255, 255, 255, 0.45);
  color: #fff !important;
  font-weight: 700;
  font-size: 1rem;
  text-decoration: none;
  transition: background 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
`;

const Hero = styled.section`
  position: relative;
  min-height: 100svh;
  display: flex;
  align-items: flex-end;
  overflow: hidden;
  color: #fff;
`;

const HeroMedia = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 55% center;
    animation: ${kenBurns} 22s ease-out forwards;
  }

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background:
      linear-gradient(
        105deg,
        rgba(15, 39, 77, 0.82) 0%,
        rgba(15, 39, 77, 0.45) 48%,
        rgba(15, 39, 77, 0.25) 100%
      ),
      linear-gradient(
        180deg,
        rgba(15, 39, 77, 0.2) 0%,
        rgba(15, 39, 77, 0.55) 55%,
        rgba(15, 39, 77, 0.92) 100%
      );
  }
`;

const HeroInner = styled.div`
  position: relative;
  z-index: 1;
  width: min(1120px, 100%);
  margin: 0 auto;
  padding: 96px clamp(16px, 4vw, 48px) 72px;
  animation: ${fadeUp} 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
`;

const HeroBrand = styled.p`
  font-family: 'Fraunces', Georgia, serif;
  font-size: clamp(3rem, 8vw, 5.2rem);
  font-weight: 700;
  letter-spacing: -0.04em;
  line-height: 0.95;
  margin: 0 0 20px;
  text-shadow: 0 8px 40px rgba(0, 0, 0, 0.25);
`;

const HeroLead = styled.h1`
  font-family: 'Manrope', system-ui, sans-serif;
  font-size: clamp(1.2rem, 2.6vw, 1.65rem);
  font-weight: 600;
  line-height: 1.35;
  max-width: 28ch;
  margin: 0 0 14px;
  color: rgba(255, 255, 255, 0.97);
`;

const HeroSupport = styled.p`
  margin: 0 0 32px;
  max-width: 40ch;
  font-size: clamp(1rem, 1.5vw, 1.1rem);
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.8);
`;

const CtaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
`;

const ScrollHint = styled.a`
  position: absolute;
  z-index: 2;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  animation: ${bob} 2.2s ease-in-out infinite;

  span {
    width: 1px;
    height: 28px;
    background: linear-gradient(
      180deg,
      rgba(255, 255, 255, 0.8),
      transparent
    );
  }

  @media (max-width: 640px) {
    display: none;
  }
`;

const SectionShell = styled.section<{ $tone?: 'default' | 'muted' | 'ink' }>`
  ${(p) =>
    p.$tone === 'muted'
      ? css`
          background: #e6ebe8;
        `
      : p.$tone === 'ink'
        ? css`
            background:
              radial-gradient(
                900px 420px at 12% -10%,
                rgba(26, 147, 111, 0.22),
                transparent 55%
              ),
              #0f274d;
            color: #fff;
          `
        : css`
            background: #eef2ef;
          `}
`;

const Section = styled.div`
  width: min(1120px, 100%);
  margin: 0 auto;
  padding: clamp(64px, 9vw, 108px) clamp(16px, 4vw, 48px);
`;

const Reveal = styled.div<{ $visible: boolean; $delay?: number }>`
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  transform: translateY(${(p) => (p.$visible ? '0' : '18px')});
  transition:
    opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1)
      ${(p) => p.$delay ?? 0}ms,
    transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${(p) => p.$delay ?? 0}ms;
`;

const SectionEyebrow = styled.p<{ $onDark?: boolean }>`
  margin: 0 0 12px;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${(p) => (p.$onDark ? '#8aecce' : '#1a936f')};
`;

const SectionTitle = styled.h2<{ $onDark?: boolean; $wide?: boolean }>`
  font-family: 'Fraunces', Georgia, serif;
  font-size: clamp(1.85rem, 3.8vw, 2.55rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.12;
  margin: 0 0 14px;
  max-width: ${(p) => (p.$wide ? '28ch' : '18ch')};
  color: ${(p) => (p.$onDark ? '#fff' : '#0f274d')};
`;

const SectionText = styled.p<{ $onDark?: boolean }>`
  margin: 0;
  max-width: 52ch;
  font-size: 1.05rem;
  line-height: 1.7;
  color: ${(p) => (p.$onDark ? 'rgba(255,255,255,0.72)' : '#4a5d73')};
`;

const Split = styled.div`
  display: grid;
  gap: clamp(36px, 6vw, 72px);
  align-items: start;

  @media (min-width: 900px) {
    grid-template-columns: 1.05fr 0.95fr;
  }
`;

const AudienceList = styled.div`
  display: grid;
  gap: 0;
`;

const AudienceItem = styled.div`
  padding: 22px 0 22px 18px;
  border-left: 3px solid #1a936f;

  & + & {
    margin-top: 8px;
    border-left-color: rgba(15, 39, 77, 0.2);
  }

  h3 {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.3rem;
    margin: 0 0 8px;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: #4a5d73;
    line-height: 1.65;
    font-size: 0.98rem;
  }
`;

const FeatureGrid = styled.ul`
  list-style: none;
  margin: 40px 0 0;
  padding: 0;
  display: grid;
  gap: 0;
  border-top: 1px solid rgba(15, 39, 77, 0.12);

  @media (min-width: 800px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const FeatureItem = styled.li`
  padding: 28px 0;
  border-bottom: 1px solid rgba(15, 39, 77, 0.12);

  @media (min-width: 800px) {
    padding: 28px 28px 28px 0;

    &:nth-child(even) {
      padding-left: 28px;
      border-left: 1px solid rgba(15, 39, 77, 0.12);
    }
  }

  h3 {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.22rem;
    margin: 0 0 8px;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: #4a5d73;
    line-height: 1.6;
    font-size: 0.98rem;
    max-width: 36ch;
  }
`;

const Steps = styled.ol`
  list-style: none;
  margin: 44px 0 0;
  padding: 0;
  display: grid;
  gap: 36px;
  counter-reset: step;

  @media (min-width: 800px) {
    grid-template-columns: repeat(3, 1fr);
    gap: 40px;
  }
`;

const Step = styled.li`
  counter-increment: step;
  position: relative;

  &::before {
    content: counter(step, decimal-leading-zero);
    display: block;
    font-family: 'Fraunces', Georgia, serif;
    font-size: 2.4rem;
    font-weight: 700;
    color: #1a936f;
    margin-bottom: 12px;
    letter-spacing: -0.04em;
    line-height: 1;
  }

  h3 {
    margin: 0 0 10px;
    font-size: 1.2rem;
    font-family: 'Fraunces', Georgia, serif;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: #4a5d73;
    line-height: 1.65;
    font-size: 0.98rem;
  }
`;

const BandInner = styled.div`
  width: min(1120px, 100%);
  margin: 0 auto;
  padding: clamp(64px, 9vw, 100px) clamp(16px, 4vw, 48px);
  display: grid;
  gap: 28px;

  @media (min-width: 860px) {
    grid-template-columns: 1.3fr auto;
    align-items: end;
  }
`;

const Footer = styled.footer`
  background: #0f274d;
  color: rgba(255, 255, 255, 0.72);
  padding: clamp(48px, 7vw, 72px) clamp(16px, 4vw, 48px) 28px;
`;

const FooterInner = styled.div`
  width: min(1120px, 100%);
  margin: 0 auto;
  display: grid;
  gap: 36px;

  @media (min-width: 760px) {
    grid-template-columns: 1.4fr 1fr 1fr;
    gap: 48px;
    align-items: start;
  }
`;

const FooterBrand = styled.div`
  font-family: 'Fraunces', Georgia, serif;
  font-weight: 700;
  font-size: 1.55rem;
  letter-spacing: -0.03em;
  color: #fff;
  line-height: 1.15;
`;

const FooterLead = styled.p`
  margin: 12px 0 0;
  max-width: 32ch;
  font-size: 0.95rem;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.62);
`;

const FooterColTitle = styled.h3`
  margin: 0 0 14px;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.42);
`;

const FooterLinkList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
`;

const FooterLink = styled.a`
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 0.95rem;
  transition: color 0.2s ease;

  &:hover {
    color: #fff;
  }
`;

const FooterMail = styled.a`
  display: inline-block;
  color: #fff;
  text-decoration: none;
  font-size: 1.02rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  border-bottom: 1px solid rgba(255, 255, 255, 0.28);
  padding-bottom: 2px;
  transition:
    border-color 0.2s ease,
    color 0.2s ease;

  &:hover {
    color: #fff;
    border-bottom-color: #1a936f;
  }
`;

const FooterMeta = styled.p`
  margin: 10px 0 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.5);
`;

const FooterBottom = styled.div`
  width: min(1120px, 100%);
  margin: 40px auto 0;
  padding-top: 22px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.8rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.42);

  p {
    margin: 0;
  }
`;

const FEATURES = [
  {
    title: 'Espaços multi-negócio',
    text: 'Separe filiais, CNPJs ou projetos e alterne o contexto ativo sem misturar dados.',
  },
  {
    title: 'Lançamentos e recorrências',
    text: 'Receitas e despesas por competência, com séries recorrentes e extrato mensal claro.',
  },
  {
    title: 'Contas a pagar com alertas',
    text: 'Vencimentos sob controle: avisos no topo e registro de pagamento no fluxo.',
  },
  {
    title: 'Investimentos e economias',
    text: 'Posições, aportes, resgates, rentabilidade e o que foi economizado mês a mês.',
  },
  {
    title: 'Seguros e documentos',
    text: 'Apólices com alertas de vigência e arquivos PF/PJ organizados com upload seguro.',
  },
  {
    title: 'Dashboard e acesso cliente',
    text: 'Visão do mês para o gestor; cliente acompanha em modo leitura, sem alterar dados.',
  },
] as const;

function buildJsonLd(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    '@id': `${origin}/#app`,
    name: 'Financeiro',
    url: `${origin}/`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    inLanguage: 'pt-BR',
    description:
      'Painel web de gestão financeira multi-espaço para lançamentos, contas a pagar, investimentos, seguros, economias e documentos.',
    image: `${origin}/marketing-hero.jpg`,
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      price: '0',
      priceCurrency: 'BRL',
    },
    featureList: FEATURES.map((f) => f.title),
    provider: {
      '@type': 'Organization',
      name: 'Holanda Desenvolvimento de Software ME',
      taxID: '50.509.731/0001-35',
      url: `${origin}/`,
    },
  };
}

function useInView(threshold = 0.18) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function RevealBlock({
  children,
  delay = 0,
}: {
  children: ReactNode;
  delay?: number;
}) {
  const { ref, visible } = useInView();
  return (
    <Reveal ref={ref} $visible={visible} $delay={delay}>
      {children}
    </Reveal>
  );
}

export function MarketingLandingPage() {
  const token = useAuthStore((s) => s.token);
  const loggedIn = !!token && !isJwtExpired(token);
  const [scrolled, setScrolled] = useState(false);

  usePageMeta({
    title:
      'Financeiro | Gestão financeira para negócios, filiais e clientes',
    description:
      'Controle lançamentos, contas a pagar, investimentos, seguros, economias e documentos em um painel multi-espaço. Alertas de vencimento, dashboard mensal e acesso cliente somente leitura.',
    path: '/',
    image: '/marketing-hero.jpg',
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const id = 'financeiro-jsonld-app';
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(buildJsonLd(getSiteOrigin()));
    return () => {
      script?.remove();
    };
  }, []);

  const lightNav = !scrolled;

  return (
    <Page>
      <TopBar $scrolled={scrolled}>
        <BrandMark to="/" $light={lightNav}>
          Financeiro
        </BrandMark>
        <NavActions aria-label="Navegação principal">
          <GhostLink href="#para-quem" $light={lightNav}>
            Para quem é
          </GhostLink>
          <GhostLink href="#funcionalidades" $light={lightNav}>
            Funcionalidades
          </GhostLink>
          <GhostLink href="#como-funciona" $light={lightNav}>
            Como funciona
          </GhostLink>
          {loggedIn ? (
            <PrimaryBtn to="/dashboard" $light={lightNav}>
              Ir ao painel
            </PrimaryBtn>
          ) : (
            <PrimaryBtn to="/login" $light={lightNav}>
              Entrar
            </PrimaryBtn>
          )}
        </NavActions>
      </TopBar>

      <Hero aria-label="Apresentação">
        <HeroMedia>
          <img
            src="/marketing-hero.jpg"
            alt="Ambiente de trabalho com painel financeiro em notebook"
            width={1920}
            height={1080}
            fetchPriority="high"
          />
        </HeroMedia>
        <HeroInner>
          <HeroBrand>Financeiro</HeroBrand>
          <HeroLead>
            Caixa, vencimentos e investimentos no mesmo lugar.
          </HeroLead>
          <HeroSupport>
            Painel multi-espaço para quem opera um ou vários negócios — com
            alertas, extrato mensal e acesso seguro para o cliente acompanhar.
          </HeroSupport>
          <CtaRow>
            {loggedIn ? (
              <AccentBtn to="/dashboard">Abrir painel</AccentBtn>
            ) : (
              <>
                <AccentBtn to="/login">Começar agora</AccentBtn>
                <OutlineBtn to="/login">Já tenho conta</OutlineBtn>
              </>
            )}
          </CtaRow>
        </HeroInner>
        <ScrollHint href="#para-quem" aria-label="Ver mais conteúdo">
          Explorar
          <span />
        </ScrollHint>
      </Hero>

      <SectionShell id="para-quem" aria-labelledby="para-quem-title">
        <Section>
          <RevealBlock>
            <Split>
              <div>
                <SectionEyebrow>Para quem é</SectionEyebrow>
                <SectionTitle id="para-quem-title">
                  Clareza no dia a dia financeiro
                </SectionTitle>
                <SectionText>
                  Concentre o que costuma ficar em planilhas e lembretes:
                  competência do mês, contas a pagar, apólices, documentos e
                  investimentos — com espaços separados por negócio ou filial.
                </SectionText>
              </div>
              <AudienceList>
                <AudienceItem>
                  <h3>Gestores</h3>
                  <p>
                    Cadastram espaços, lançamentos, categorias e usuários;
                    operam pagamentos, aportes e arquivos com visão completa.
                  </p>
                </AudienceItem>
                <AudienceItem>
                  <h3>Clientes</h3>
                  <p>
                    Acompanham dashboard, extrato, contas, seguros e documentos
                    do próprio espaço — sem alterar dados sensíveis.
                  </p>
                </AudienceItem>
              </AudienceList>
            </Split>
          </RevealBlock>
        </Section>
      </SectionShell>

      <SectionShell
        $tone="muted"
        id="funcionalidades"
        aria-labelledby="features-title"
      >
        <Section>
          <RevealBlock>
            <SectionEyebrow>O que você controla</SectionEyebrow>
            <SectionTitle id="features-title" $wide>
              Tudo que o painel já entrega
            </SectionTitle>
            <SectionText>
              Pensado para o ritmo real da gestão: escolher o mês, agir nos
              alertas e manter o histórico organizado.
            </SectionText>
          </RevealBlock>
          <FeatureGrid>
            {FEATURES.map((f, i) => (
              <FeatureItem key={f.title}>
                <RevealBlock delay={i * 60}>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </RevealBlock>
              </FeatureItem>
            ))}
          </FeatureGrid>
        </Section>
      </SectionShell>

      <SectionShell id="como-funciona" aria-labelledby="how-title">
        <Section>
          <RevealBlock>
            <SectionEyebrow>Como funciona</SectionEyebrow>
            <SectionTitle id="how-title">Do acesso à rotina</SectionTitle>
            <SectionText>
              Em poucos passos o espaço fica operacional — e o mês de competência
              passa a guiar lançamentos e indicadores.
            </SectionText>
          </RevealBlock>
          <Steps>
            <Step>
              <RevealBlock delay={0}>
                <h3>Acesse o painel</h3>
                <p>
                  Entre com seu usuário. Gestores escolhem o espaço ativo;
                  clientes já veem o espaço vinculado.
                </p>
              </RevealBlock>
            </Step>
            <Step>
              <RevealBlock delay={80}>
                <h3>Organize o mês</h3>
                <p>
                  Defina a competência, registre movimentos e contas a pagar e
                  acompanhe o dashboard.
                </p>
              </RevealBlock>
            </Step>
            <Step>
              <RevealBlock delay={160}>
                <h3>Antecipe o que vence</h3>
                <p>
                  Alertas de contas e seguros no topo levam direto ao que precisa
                  de atenção.
                </p>
              </RevealBlock>
            </Step>
          </Steps>
        </Section>
      </SectionShell>

      <SectionShell $tone="ink" aria-labelledby="cta-final-title">
        <BandInner>
          <RevealBlock>
            <SectionEyebrow $onDark>Próximo passo</SectionEyebrow>
            <SectionTitle id="cta-final-title" $onDark $wide>
              Pronto para colocar a casa em ordem?
            </SectionTitle>
            <SectionText $onDark>
              Centralize lançamentos, vencimentos, investimentos e documentos
              com a mesma linguagem do seu dia a dia.
            </SectionText>
          </RevealBlock>
          <RevealBlock delay={100}>
            <CtaRow>
              {loggedIn ? (
                <AccentBtn to="/dashboard">Ir ao painel</AccentBtn>
              ) : (
                <>
                  <AccentBtn to="/login">Entrar na plataforma</AccentBtn>
                  <DarkOutlineBtn to="#funcionalidades">
                    Ver funcionalidades
                  </DarkOutlineBtn>
                </>
              )}
            </CtaRow>
          </RevealBlock>
        </BandInner>
      </SectionShell>

      <Footer>
        <FooterInner>
          <div>
            <FooterBrand>Financeiro</FooterBrand>
            <FooterLead>
              Painel multi-espaço para caixa, vencimentos, seguros e
              investimentos — com clareza no dia a dia.
            </FooterLead>
          </div>

          <div>
            <FooterColTitle>Navegação</FooterColTitle>
            <FooterLinkList>
              <li>
                <FooterLink href="#para-quem">Para quem é</FooterLink>
              </li>
              <li>
                <FooterLink href="#funcionalidades">Funcionalidades</FooterLink>
              </li>
              <li>
                <FooterLink href="#como-funciona">Como funciona</FooterLink>
              </li>
              <li>
                <FooterLink as={Link} to="/login">
                  Entrar
                </FooterLink>
              </li>
            </FooterLinkList>
          </div>

          <div>
            <FooterColTitle>Contato</FooterColTitle>
            <FooterMail href="mailto:contato@brunoholanda.com">
              contato@brunoholanda.com
            </FooterMail>
            <FooterMeta>
              Holanda Desenvolvimento de Software
              <br />
              CNPJ 50.509.731/0001-35
            </FooterMeta>
          </div>
        </FooterInner>

        <FooterBottom>
          <p>© 2026 Holanda Dev Software. Todos os direitos reservados.</p>
          <p>financial.brunoholanda.com</p>
        </FooterBottom>
      </Footer>
    </Page>
  );
}

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import styled, { css, keyframes } from 'styled-components';
import {
  AppstoreOutlined,
  BellOutlined,
  CheckCircleFilled,
  CloudUploadOutlined,
  FileProtectOutlined,
  FolderOpenOutlined,
  LineChartOutlined,
  LockOutlined,
  RetweetOutlined,
  RiseOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useAuthStore } from '../store/authStore';
import { getSiteOrigin, usePageMeta } from '../hooks/usePageMeta';
import { fetchBillingPlan } from '../services/financeApi';
import { formatCents } from '../utils/currency';
import { isJwtExpired } from '../utils/jwt';
import type { BillingPlan } from '../types';

const NAVY = '#0f274d';
const GREEN = '#1a936f';
const MINT = '#8aecce';
const BODY = '#4a5d73';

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

const float = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
`;

const grow = keyframes`
  from { transform: scaleY(0.2); }
  to { transform: scaleY(1); }
`;

const Page = styled.div`
  min-height: 100vh;
  color: ${NAVY};
  background: #eef2ef;
  font-family: 'Manrope', system-ui, sans-serif;
  scroll-behavior: smooth;

  @media (max-width: 760px) {
    padding-bottom: 78px;
  }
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
    box-shadow 0.28s ease;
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
  color: ${(p) => (p.$light ? '#fff' : NAVY)};
  text-decoration: none;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.88;
    color: ${(p) => (p.$light ? '#fff' : NAVY)};
  }
`;

const NavActions = styled.nav`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: nowrap;
  justify-content: flex-end;
`;

const GhostLink = styled.a<{ $light: boolean }>`
  color: ${(p) => (p.$light ? 'rgba(255,255,255,0.88)' : NAVY)};
  text-decoration: none;
  font-weight: 600;
  font-size: 0.92rem;
  padding: 10px 12px;
  border-radius: 8px;
  transition:
    color 0.2s ease,
    background 0.2s ease;

  &:hover {
    color: ${(p) => (p.$light ? '#fff' : GREEN)};
    background: ${(p) =>
      p.$light ? 'rgba(255,255,255,0.1)' : 'rgba(15,39,77,0.05)'};
  }

  @media (max-width: 940px) {
    display: none;
  }
`;

const LoginLink = styled(GhostLink)`
  @media (max-width: 940px) {
    display: inline-flex;
  }

  @media (max-width: 420px) {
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
  background: ${(p) => (p.$light ? '#fff' : NAVY)};
  color: ${(p) => (p.$light ? NAVY : '#fff')} !important;
  font-weight: 700;
  font-size: 0.94rem;
  white-space: nowrap;
  text-decoration: none;
  transition:
    background 0.2s ease,
    transform 0.2s ease;
  box-shadow: ${(p) =>
    p.$light ? '0 8px 24px rgba(15, 39, 77, 0.18)' : 'none'};

  &:hover {
    background: ${(p) => (p.$light ? '#f3f6f4' : '#163a6b')};
    transform: translateY(-1px);
  }
`;

const accentStyles = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 52px;
  padding: 0 26px;
  border: none;
  border-radius: 999px;
  background: ${GREEN};
  color: #fff !important;
  font-family: inherit;
  font-weight: 700;
  font-size: 1.02rem;
  text-decoration: none;
  cursor: pointer;
  transition:
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
  box-shadow: 0 14px 30px rgba(26, 147, 111, 0.32);

  &:hover {
    background: #157a5c;
    transform: translateY(-1px);
    box-shadow: 0 18px 34px rgba(26, 147, 111, 0.36);
  }
`;

const AccentBtn = styled(Link)`
  ${accentStyles}
`;

const AccentSubmit = styled.button`
  ${accentStyles}
`;

const OutlineBtn = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  padding: 0 24px;
  border-radius: 999px;
  border: 1.5px solid rgba(255, 255, 255, 0.6);
  color: #fff !important;
  font-weight: 700;
  font-size: 1.02rem;
  text-decoration: none;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: #fff;
  }
`;

const Hero = styled.section`
  position: relative;
  overflow: hidden;
  color: #fff;
  background:
    radial-gradient(
      760px 420px at 88% 8%,
      rgba(26, 147, 111, 0.4),
      transparent 62%
    ),
    radial-gradient(
      620px 380px at 6% 96%,
      rgba(38, 96, 173, 0.42),
      transparent 60%
    ),
    linear-gradient(168deg, #0d2246 0%, #0f274d 46%, #0a1b36 100%);
`;

const HeroGlow = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.5;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(circle at 50% 0%, #000 0%, transparent 72%);
`;

const HeroInner = styled.div`
  position: relative;
  z-index: 1;
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: clamp(104px, 14vh, 148px) clamp(16px, 4vw, 48px)
    clamp(56px, 8vw, 84px);
  display: grid;
  gap: clamp(40px, 6vw, 64px);
  align-items: center;
  animation: ${fadeUp} 0.8s cubic-bezier(0.22, 1, 0.36, 1) both;

  @media (min-width: 1000px) {
    grid-template-columns: 1.02fr 0.98fr;
  }
`;

const TrialBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px 7px 10px;
  margin-bottom: 20px;
  border-radius: 999px;
  border: 1px solid rgba(138, 236, 206, 0.4);
  background: rgba(26, 147, 111, 0.18);
  color: ${MINT};
  font-size: 0.86rem;
  font-weight: 700;
  letter-spacing: 0.01em;

  strong {
    color: #fff;
  }
`;

const HeroTitle = styled.h1`
  font-family: 'Fraunces', Georgia, serif;
  font-size: clamp(2.2rem, 4.8vw, 3.4rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.06;
  margin: 0 0 18px;
  max-width: 19ch;
  text-shadow: 0 8px 40px rgba(0, 0, 0, 0.2);

  em {
    font-style: normal;
    color: ${MINT};
  }
`;

const HeroLead = styled.p`
  margin: 0 0 28px;
  max-width: 46ch;
  font-size: clamp(1.02rem, 1.5vw, 1.15rem);
  line-height: 1.62;
  color: rgba(255, 255, 255, 0.82);
`;

const HeroForm = styled.form`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  max-width: 520px;

  input {
    flex: 1 1 240px;
    min-width: 0;
    min-height: 52px;
    padding: 0 20px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.3);
    background: rgba(255, 255, 255, 0.1);
    color: #fff;
    font-family: inherit;
    font-size: 1rem;
    transition:
      border-color 0.2s ease,
      background 0.2s ease;
  }

  input::placeholder {
    color: rgba(255, 255, 255, 0.58);
  }

  input:focus {
    outline: none;
    border-color: ${MINT};
    background: rgba(255, 255, 255, 0.16);
  }

  @media (max-width: 520px) {
    button {
      width: 100%;
    }
  }
`;

const HeroNote = styled.p`
  margin: 14px 0 0;
  font-size: 0.92rem;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.66);

  a {
    color: #fff;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
`;

const HeroChecks = styled.ul`
  list-style: none;
  margin: 26px 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 10px 22px;

  li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.93rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.86);
  }

  .anticon {
    color: ${MINT};
    font-size: 1rem;
  }
`;

/* ---------- Prévia do painel (ilustração) ---------- */

const PreviewWrap = styled.div`
  position: relative;
  animation: ${float} 7s ease-in-out infinite;

  @media (max-width: 999px) {
    animation: none;
    max-width: 560px;
  }
`;

const PreviewCard = styled.div`
  border-radius: 16px;
  overflow: hidden;
  background: #f7f9fb;
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-shadow:
    0 40px 80px -28px rgba(3, 12, 28, 0.7),
    0 0 0 1px rgba(15, 39, 77, 0.06);
`;

const PreviewBar = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background: #0a1b36;

  span.dots {
    display: inline-flex;
    gap: 5px;
  }

  span.dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.25);
  }

  span.url {
    flex: 1;
    padding: 4px 10px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.08);
    color: rgba(255, 255, 255, 0.62);
    font-size: 0.68rem;
    letter-spacing: 0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const PreviewBody = styled.div`
  display: grid;
  grid-template-columns: 136px 1fr;
  min-height: 320px;

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

const PreviewNav = styled.div`
  padding: 14px 10px;
  background: #10294f;
  display: grid;
  align-content: start;
  gap: 6px;

  span {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 7px 8px;
    border-radius: 7px;
    font-size: 0.68rem;
    font-weight: 600;
    white-space: nowrap;
    color: rgba(255, 255, 255, 0.6);
  }

  span.active {
    background: rgba(26, 147, 111, 0.24);
    color: #fff;
  }

  .anticon {
    font-size: 0.78rem;
  }

  @media (max-width: 520px) {
    display: none;
  }
`;

const PreviewMain = styled.div`
  padding: 16px;
  display: grid;
  gap: 12px;
  align-content: start;
`;

const PreviewKpis = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;

  div {
    padding: 10px 11px;
    border-radius: 10px;
    background: #fff;
    border: 1px solid rgba(15, 39, 77, 0.09);
  }

  small {
    display: block;
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #8494a7;
  }

  b {
    display: block;
    margin-top: 3px;
    font-size: 0.86rem;
    letter-spacing: -0.02em;
    color: ${NAVY};
  }

  b.in {
    color: ${GREEN};
  }

  b.out {
    color: #c0392b;
  }
`;

const PreviewPanel = styled.div`
  padding: 12px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid rgba(15, 39, 77, 0.09);

  header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
  }

  strong {
    font-size: 0.72rem;
    color: ${NAVY};
  }

  em {
    font-style: normal;
    font-size: 0.62rem;
    color: #8494a7;
  }
`;

const PreviewChart = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 6px;
  height: 74px;

  i {
    flex: 1;
    border-radius: 4px 4px 2px 2px;
    background: linear-gradient(180deg, ${GREEN}, rgba(26, 147, 111, 0.35));
    transform-origin: bottom;
    animation: ${grow} 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
`;

const PreviewRows = styled.div`
  display: grid;
  gap: 7px;

  div {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 9px;
    border-radius: 7px;
    background: #f6f8fa;
    font-size: 0.68rem;
    color: ${NAVY};
  }

  b {
    font-size: 0.68rem;
  }

  u {
    text-decoration: none;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 0.6rem;
    font-weight: 700;
  }

  u.due {
    background: rgba(192, 57, 43, 0.12);
    color: #c0392b;
  }

  u.soon {
    background: rgba(230, 162, 60, 0.16);
    color: #b9770e;
  }
`;

const PreviewToast = styled.div`
  position: absolute;
  right: -10px;
  bottom: -22px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 12px;
  background: #fff;
  color: ${NAVY};
  box-shadow: 0 22px 44px -18px rgba(3, 12, 28, 0.6);

  .anticon {
    color: ${GREEN};
    font-size: 1.1rem;
  }

  b {
    display: block;
    font-size: 0.82rem;
    letter-spacing: -0.01em;
  }

  small {
    color: #7a8ba1;
    font-size: 0.72rem;
  }

  @media (max-width: 999px) {
    position: static;
    margin-top: 14px;
  }
`;

/* ---------- Faixa de garantias ---------- */

const ProofBand = styled.div`
  background: #e6ebe8;
  border-bottom: 1px solid rgba(15, 39, 77, 0.08);
`;

const ProofInner = styled.dl`
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: clamp(26px, 4vw, 40px) clamp(16px, 4vw, 48px);
  display: grid;
  gap: 22px 32px;
  grid-template-columns: repeat(2, 1fr);

  @media (min-width: 860px) {
    grid-template-columns: repeat(4, 1fr);
  }

  dt {
    font-family: 'Fraunces', Georgia, serif;
    font-size: clamp(1.3rem, 2.4vw, 1.7rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    color: ${NAVY};
  }

  dd {
    margin: 4px 0 0;
    font-size: 0.9rem;
    line-height: 1.5;
    color: ${BODY};
  }
`;

/* ---------- Seções ---------- */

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
                rgba(26, 147, 111, 0.24),
                transparent 55%
              ),
              ${NAVY};
            color: #fff;
          `
        : css`
            background: #eef2ef;
          `}
`;

const Section = styled.div`
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: clamp(60px, 8vw, 100px) clamp(16px, 4vw, 48px);
`;

const Reveal = styled.div<{ $visible: boolean; $delay?: number }>`
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  transform: translateY(${(p) => (p.$visible ? '0' : '18px')});
  transition:
    opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${(p) => p.$delay ?? 0}ms,
    transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) ${(p) => p.$delay ?? 0}ms;
`;

const SectionEyebrow = styled.p<{ $onDark?: boolean }>`
  margin: 0 0 12px;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${(p) => (p.$onDark ? MINT : GREEN)};
`;

const SectionTitle = styled.h2<{ $onDark?: boolean; $wide?: boolean }>`
  font-family: 'Fraunces', Georgia, serif;
  font-size: clamp(1.85rem, 3.8vw, 2.55rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.12;
  margin: 0 0 14px;
  max-width: ${(p) => (p.$wide ? '30ch' : '20ch')};
  color: ${(p) => (p.$onDark ? '#fff' : NAVY)};
`;

const SectionText = styled.p<{ $onDark?: boolean }>`
  margin: 0;
  max-width: 56ch;
  font-size: 1.05rem;
  line-height: 1.7;
  color: ${(p) => (p.$onDark ? 'rgba(255,255,255,0.74)' : BODY)};
`;

const Split = styled.div`
  display: grid;
  gap: clamp(32px, 5vw, 64px);
  align-items: center;

  @media (min-width: 940px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const PainList = styled.ul`
  list-style: none;
  margin: 28px 0 0;
  padding: 0;
  display: grid;
  gap: 14px;

  li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    font-size: 1rem;
    line-height: 1.55;
    color: ${BODY};
  }

  .anticon {
    margin-top: 3px;
    color: ${GREEN};
    font-size: 1.05rem;
  }

  strong {
    color: ${NAVY};
  }
`;

const AudienceGrid = styled.div`
  display: grid;
  gap: 16px;

  @media (min-width: 620px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const AudienceCard = styled.div`
  padding: 24px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid rgba(15, 39, 77, 0.1);
  box-shadow: 0 18px 40px -32px rgba(15, 39, 77, 0.5);

  .anticon {
    font-size: 1.5rem;
    color: ${GREEN};
  }

  h3 {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.24rem;
    margin: 14px 0 8px;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: ${BODY};
    line-height: 1.62;
    font-size: 0.97rem;
  }
`;

const FeatureGrid = styled.ul`
  list-style: none;
  margin: 44px 0 0;
  padding: 0;
  display: grid;
  gap: 16px;

  @media (min-width: 700px) {
    grid-template-columns: 1fr 1fr;
  }

  @media (min-width: 1040px) {
    grid-template-columns: repeat(3, 1fr);
  }
`;

const FeatureItem = styled.li`
  height: 100%;
  padding: 24px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid rgba(15, 39, 77, 0.1);
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    border-color 0.25s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba(26, 147, 111, 0.45);
    box-shadow: 0 22px 44px -30px rgba(15, 39, 77, 0.55);
  }

  .anticon {
    font-size: 1.4rem;
    color: ${GREEN};
  }

  h3 {
    font-family: 'Fraunces', Georgia, serif;
    font-size: 1.16rem;
    margin: 13px 0 7px;
    letter-spacing: -0.02em;
  }

  p {
    margin: 0;
    color: ${BODY};
    line-height: 1.58;
    font-size: 0.95rem;
  }
`;

const Steps = styled.ol`
  list-style: none;
  margin: 44px 0 0;
  padding: 0;
  display: grid;
  gap: 32px;
  counter-reset: step;

  @media (min-width: 820px) {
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
    color: ${GREEN};
    margin-bottom: 10px;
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
    color: ${BODY};
    line-height: 1.65;
    font-size: 0.98rem;
  }
`;

/* ---------- Preço ---------- */

const PriceLayout = styled.div`
  margin-top: 40px;
  display: grid;
  gap: clamp(20px, 3vw, 32px);
  align-items: stretch;

  @media (min-width: 860px) {
    grid-template-columns: 1fr 1fr;
  }
`;

const PriceCard = styled.div<{ $featured?: boolean }>`
  position: relative;
  height: 100%;
  padding: 28px;
  border-radius: 18px;
  background: #fff;
  border: 1px solid
    ${(p) => (p.$featured ? 'rgba(196, 165, 116, 0.7)' : 'rgba(26, 147, 111, 0.35)')};
  box-shadow: ${(p) =>
    p.$featured
      ? '0 34px 64px -32px rgba(15, 39, 77, 0.6)'
      : '0 30px 60px -34px rgba(15, 39, 77, 0.45)'};
  display: flex;
  flex-direction: column;
`;

const PriceBadge = styled.span`
  position: absolute;
  top: -12px;
  right: 20px;
  padding: 5px 12px;
  border-radius: 999px;
  background: ${NAVY};
  color: #fff;
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
`;

/** Empurra o botão para a base, alinhando os dois cartões. */
const PriceSpacer = styled.div`
  flex: 1;
`;

const TrialBlock = styled.div`
  margin-top: clamp(32px, 5vw, 48px);
`;

const PriceTag = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 6px 0 4px;

  strong {
    font-family: 'Fraunces', Georgia, serif;
    font-size: clamp(2.4rem, 5vw, 3.1rem);
    font-weight: 700;
    letter-spacing: -0.04em;
    line-height: 1;
    color: ${NAVY};
  }

  span {
    font-size: 1rem;
    font-weight: 600;
    color: ${BODY};
  }
`;

const PriceLine = styled.p`
  margin: 0 0 20px;
  font-size: 0.95rem;
  line-height: 1.55;
  color: ${BODY};
`;

const PriceList = styled.ul`
  list-style: none;
  margin: 0 0 24px;
  padding: 0;
  display: grid;
  gap: 10px;

  li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    font-size: 0.96rem;
    line-height: 1.5;
    color: ${NAVY};
  }

  .anticon {
    margin-top: 3px;
    color: ${GREEN};
  }
`;

const PriceFoot = styled.p`
  margin: 16px 0 0;
  font-size: 0.85rem;
  line-height: 1.55;
  color: #7a8ba1;
`;

/* ---------- Dúvidas ---------- */

const FaqList = styled.div`
  margin-top: 36px;
  display: grid;
  gap: 12px;

  @media (min-width: 940px) {
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }
`;

const FaqItem = styled.details`
  border-radius: 12px;
  background: #fff;
  border: 1px solid rgba(15, 39, 77, 0.1);
  padding: 16px 18px;
  transition: border-color 0.2s ease;

  &[open] {
    border-color: rgba(26, 147, 111, 0.4);
  }

  summary {
    cursor: pointer;
    list-style: none;
    font-weight: 700;
    font-size: 1rem;
    color: ${NAVY};
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  summary::after {
    content: '+';
    font-size: 1.3rem;
    line-height: 1;
    color: ${GREEN};
    font-weight: 700;
  }

  &[open] summary::after {
    content: '–';
  }

  p {
    margin: 12px 0 0;
    font-size: 0.96rem;
    line-height: 1.65;
    color: ${BODY};
  }
`;

/* ---------- CTA final, rodapé e barra fixa ---------- */

const BandInner = styled.div`
  width: min(1180px, 100%);
  margin: 0 auto;
  padding: clamp(60px, 8vw, 96px) clamp(16px, 4vw, 48px);
  display: grid;
  gap: 28px;

  @media (min-width: 880px) {
    grid-template-columns: 1.3fr auto;
    align-items: end;
  }
`;

const CtaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
`;

const StickyCta = styled.div<{ $visible: boolean }>`
  display: none;

  @media (max-width: 760px) {
    display: ${(p) => (p.$visible ? 'block' : 'none')};
    position: fixed;
    z-index: 45;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px));
    background: rgba(10, 27, 54, 0.96);
    backdrop-filter: blur(10px);
    box-shadow: 0 -6px 24px rgba(3, 12, 28, 0.35);

    a {
      width: 100%;
      min-height: 48px;
      box-shadow: none;
    }
  }
`;

const Footer = styled.footer`
  background: ${NAVY};
  color: rgba(255, 255, 255, 0.72);
  padding: clamp(48px, 7vw, 72px) clamp(16px, 4vw, 48px) 28px;
`;

const FooterInner = styled.div`
  width: min(1180px, 100%);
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
  max-width: 34ch;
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
    border-bottom-color: ${GREEN};
  }
`;

const FooterMeta = styled.p`
  margin: 10px 0 0;
  font-size: 0.88rem;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.5);
`;

const FooterBottom = styled.div`
  width: min(1180px, 100%);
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
    icon: <LineChartOutlined />,
    title: 'Dashboard do mês',
    text: 'Entradas, saídas, saldo e comparativo mensal na abertura do painel — sem montar relatório.',
  },
  {
    icon: <BellOutlined />,
    title: 'Contas a pagar com aviso',
    text: 'Vencimentos destacados no topo e e-mail diário do que venceu ou vence nos próximos dias.',
  },
  {
    icon: <RetweetOutlined />,
    title: 'Lançamentos e recorrências',
    text: 'Receitas e despesas por competência, com séries recorrentes criadas uma única vez.',
  },
  {
    icon: <CloudUploadOutlined />,
    title: 'Importação do extrato',
    text: 'Suba o arquivo OFX, QFX ou CSV do banco, confira a prévia e confirme os lançamentos.',
  },
  {
    icon: <RiseOutlined />,
    title: 'Investimentos e economias',
    text: 'Aportes, resgates, rentabilidade por período e quanto sobrou de economia mês a mês.',
  },
  {
    icon: <FileProtectOutlined />,
    title: 'Seguros com vigência',
    text: 'Apólices organizadas e aviso por e-mail antes de cada renovação vencer.',
  },
  {
    icon: <FolderOpenOutlined />,
    title: 'Documentos no lugar certo',
    text: 'Contratos e comprovantes PF/PJ guardados por espaço, com upload e download seguros.',
  },
  {
    icon: <AppstoreOutlined />,
    title: 'Espaços multi-negócio',
    text: 'Filiais, CNPJs ou clientes em espaços separados, alternando o contexto em um clique.',
  },
  {
    icon: <TeamOutlined />,
    title: 'Acesso do cliente',
    text: 'Cada cliente acompanha o próprio espaço em modo leitura, sem alterar seus dados.',
  },
] as const;

const FAQ = [
  {
    q: 'Preciso de cartão de crédito para testar?',
    a: 'Não. O cadastro leva menos de dois minutos e libera 15 dias completos, com todas as funções. O cartão só entra em cena se você decidir continuar.',
  },
  {
    q: 'O que acontece quando os 15 dias terminam?',
    a: 'O painel fica bloqueado até a assinatura ser confirmada, mas nada é apagado: seus lançamentos, documentos e espaços continuam guardados esperando você.',
  },
  {
    q: 'Como funciona a cobrança?',
    a: 'O plano padrão custa R$ 49 por mês e inclui até 10 documentos guardados. A renovação é automática no cartão pela Stripe, o acesso é liberado na hora do pagamento e o recibo chega por e-mail.',
  },
  {
    q: 'E se eu precisar guardar mais de 10 documentos?',
    a: 'Aí entra o Premium: R$ 78 por mês (os R$ 49 do plano padrão mais R$ 29) com documentos sem limite. A troca é feita no próprio painel, a cobrança é proporcional aos dias restantes e você pode voltar ao plano padrão quando quiser.',
  },
  {
    q: 'Posso cancelar quando quiser?',
    a: 'Sim, sem multa e sem ligar para ninguém: em Assinatura você abre o portal de cobrança e cancela. O acesso continua até o fim do período já pago.',
  },
  {
    q: 'Quantos negócios e pessoas posso ter?',
    a: 'Crie quantos espaços precisar (filiais, CNPJs, clientes) na mesma licença e dê acesso somente leitura para cada cliente acompanhar o espaço dele.',
  },
  {
    q: 'Meus dados ficam seguros?',
    a: 'Cada login pede um código enviado ao seu e-mail (verificação em dois fatores), as senhas são guardadas criptografadas e cada espaço só é visto por quem tem permissão.',
  },
] as const;

function buildJsonLd(
  origin: string,
  priceCents: number,
  premiumPriceCents: number,
  documentLimit: number,
  trialDays: number,
) {
  const price = (priceCents / 100).toFixed(2);
  const premiumPrice = (premiumPriceCents / 100).toFixed(2);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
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
        offers: [
          {
            '@type': 'Offer',
            name: 'Plano Padrão',
            availability: 'https://schema.org/InStock',
            price,
            priceCurrency: 'BRL',
            url: `${origin}/signup`,
            description: `Licença mensal com até ${documentLimit} documentos e ${trialDays} dias de teste grátis, sem cartão de crédito.`,
          },
          {
            '@type': 'Offer',
            name: 'Plano Premium',
            availability: 'https://schema.org/InStock',
            price: premiumPrice,
            priceCurrency: 'BRL',
            url: `${origin}/signup`,
            description:
              'Licença mensal com documentos sem limite, para quem guarda muitos contratos e comprovantes.',
          },
        ],
        featureList: FEATURES.map((f) => f.title),
        provider: {
          '@type': 'Organization',
          name: 'Holanda Desenvolvimento de Software ME',
          taxID: '50.509.731/0001-35',
          url: `${origin}/`,
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${origin}/#faq`,
        mainEntity: FAQ.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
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

const CHART_BARS = [42, 58, 36, 64, 52, 78, 60, 88, 70, 96, 74, 100];

/** Ilustração do painel: dá contexto visual sem depender de captura de tela. */
function PanelPreview() {
  return (
    <PreviewWrap aria-hidden="true">
      <PreviewCard>
        <PreviewBar>
          <span className="dots">
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
          </span>
          <span className="url">financial.brunoholanda.com/dashboard</span>
        </PreviewBar>
        <PreviewBody>
          <PreviewNav>
            <span className="active">
              <LineChartOutlined /> Dashboard
            </span>
            <span>
              <RetweetOutlined /> Lançamentos
            </span>
            <span>
              <BellOutlined /> Contas
            </span>
            <span>
              <RiseOutlined /> Investimentos
            </span>
            <span>
              <FolderOpenOutlined /> Documentos
            </span>
          </PreviewNav>
          <PreviewMain>
            <PreviewKpis>
              <div>
                <small>Entradas</small>
                <b className="in">R$ 48.300</b>
              </div>
              <div>
                <small>Saídas</small>
                <b className="out">R$ 31.640</b>
              </div>
              <div>
                <small>Saldo</small>
                <b>R$ 16.660</b>
              </div>
            </PreviewKpis>
            <PreviewPanel>
              <header>
                <strong>Resultado por mês</strong>
                <em>últimos 12 meses</em>
              </header>
              <PreviewChart>
                {CHART_BARS.map((h, i) => (
                  <i
                    key={h + i}
                    style={{
                      height: `${h}%`,
                      animationDelay: `${i * 55}ms`,
                    }}
                  />
                ))}
              </PreviewChart>
            </PreviewPanel>
            <PreviewPanel>
              <header>
                <strong>Contas a pagar</strong>
                <em>próximos vencimentos</em>
              </header>
              <PreviewRows>
                <div>
                  <span>Energia elétrica</span>
                  <b>R$ 842,10</b>
                  <u className="due">vence hoje</u>
                </div>
                <div>
                  <span>Aluguel da loja</span>
                  <b>R$ 3.200,00</b>
                  <u className="soon">em 3 dias</u>
                </div>
              </PreviewRows>
            </PreviewPanel>
          </PreviewMain>
        </PreviewBody>
      </PreviewCard>
      <PreviewToast>
        <BellOutlined />
        <div>
          <b>Aviso enviado por e-mail</b>
          <small>2 contas vencem esta semana</small>
        </div>
      </PreviewToast>
    </PreviewWrap>
  );
}

export function MarketingLandingPage() {
  const token = useAuthStore((s) => s.token);
  const loggedIn = !!token && !isJwtExpired(token);
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [email, setEmail] = useState('');
  const [plan, setPlan] = useState<BillingPlan>({
    trialDays: 15,
    currency: 'BRL',
    priceCents: 4900,
    premiumExtraCents: 2900,
    premiumPriceCents: 7800,
    standardDocumentLimit: 10,
  });

  usePageMeta({
    title: 'Financeiro | Teste grátis 15 dias o painel do seu negócio',
    description:
      'Lançamentos, contas a pagar com aviso por e-mail, investimentos, seguros e documentos em um painel multi-espaço. Teste 15 dias grátis, sem cartão. Depois, R$ 49 por mês.',
    path: '/',
    image: '/marketing-hero.jpg',
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Valores do plano vêm do servidor: preço e teste ficam sempre iguais ao cobrado.
  useEffect(() => {
    fetchBillingPlan()
      .then(setPlan)
      .catch(() => {
        /* mantém o padrão exibido */
      });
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
    script.textContent = JSON.stringify(
      buildJsonLd(
        getSiteOrigin(),
        plan.priceCents,
        plan.premiumPriceCents,
        plan.standardDocumentLimit,
        plan.trialDays,
      ),
    );
    return () => {
      script?.remove();
    };
  }, [plan]);

  const lightNav = !scrolled;
  const price = formatCents(plan.priceCents, plan.currency);
  const premiumPrice = formatCents(plan.premiumPriceCents, plan.currency);
  const premiumExtra = formatCents(plan.premiumExtraCents, plan.currency);
  const documentLimit = plan.standardDocumentLimit;
  const trialDays = plan.trialDays;

  /** O e-mail digitado aqui já chega preenchido no cadastro. */
  const onStart = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    navigate(value ? `/signup?email=${encodeURIComponent(value)}` : '/signup');
  };

  return (
    <Page>
      <TopBar $scrolled={scrolled}>
        <BrandMark to="/" $light={lightNav}>
          Financeiro
        </BrandMark>
        <NavActions aria-label="Navegação principal">
          <GhostLink href="#funcionalidades" $light={lightNav}>
            Funcionalidades
          </GhostLink>
          <GhostLink href="#como-funciona" $light={lightNav}>
            Como funciona
          </GhostLink>
          <GhostLink href="#precos" $light={lightNav}>
            Preço
          </GhostLink>
          <GhostLink href="#duvidas" $light={lightNav}>
            Dúvidas
          </GhostLink>
          {loggedIn ? (
            <PrimaryBtn to="/dashboard" $light={lightNav}>
              Ir ao painel
            </PrimaryBtn>
          ) : (
            <>
              <LoginLink as={Link} to="/login" $light={lightNav}>
                Entrar
              </LoginLink>
              <PrimaryBtn to="/signup" $light={lightNav}>
                Criar conta grátis
              </PrimaryBtn>
            </>
          )}
        </NavActions>
      </TopBar>

      <Hero aria-label="Apresentação">
        <HeroGlow aria-hidden="true" />
        <HeroInner>
          <div>
            <TrialBadge>
              <CheckCircleFilled />
              <span>
                <strong>{trialDays} dias grátis</strong> · sem cartão de crédito
              </span>
            </TrialBadge>
            <HeroTitle>
              O financeiro do seu negócio <em>sob controle</em>
            </HeroTitle>
            <HeroLead>
              Lançamentos, contas a pagar, investimentos, seguros e documentos
              em um só painel — com aviso por e-mail antes de cada vencimento e
              espaços separados para cada negócio.
            </HeroLead>

            {loggedIn ? (
              <CtaRow>
                <AccentBtn to="/dashboard">Abrir meu painel</AccentBtn>
              </CtaRow>
            ) : (
              <>
                <HeroForm onSubmit={onStart}>
                  <input
                    id="hero-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    aria-label="Seu e-mail para criar a conta"
                    placeholder="voce@empresa.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <AccentSubmit type="submit">
                    Começar teste grátis
                  </AccentSubmit>
                </HeroForm>
                <HeroNote>
                  Conta pronta em 2 minutos. Já tem conta?{' '}
                  <Link to="/login">Entrar</Link>
                </HeroNote>
                <HeroChecks>
                  <li>
                    <CheckCircleFilled /> {trialDays} dias completos
                  </li>
                  <li>
                    <CheckCircleFilled /> Sem contrato de fidelidade
                  </li>
                  <li>
                    <CheckCircleFilled /> Depois, {price}/mês
                  </li>
                </HeroChecks>
              </>
            )}
          </div>
          <PanelPreview />
        </HeroInner>
      </Hero>

      <ProofBand>
        <ProofInner>
          <div>
            <dt>{trialDays} dias</dt>
            <dd>de teste grátis, com todas as funções liberadas</dd>
          </div>
          <div>
            <dt>{price}/mês</dt>
            <dd>plano único, sem taxa de instalação</dd>
          </div>
          <div>
            <dt>Login em 2 etapas</dt>
            <dd>código enviado ao seu e-mail a cada acesso</dd>
          </div>
          <div>
            <dt>Espaços à vontade</dt>
            <dd>filiais, CNPJs ou clientes na mesma licença</dd>
          </div>
        </ProofInner>
      </ProofBand>

      <SectionShell id="para-quem" aria-labelledby="para-quem-title">
        <Section>
          <RevealBlock>
            <Split>
              <div>
                <SectionEyebrow>Por que trocar a planilha</SectionEyebrow>
                <SectionTitle id="para-quem-title">
                  Pare de descobrir o vencimento depois da multa
                </SectionTitle>
                <SectionText>
                  A planilha não avisa, não guarda o comprovante e não separa um
                  negócio do outro. O painel faz as três coisas e mostra o mês
                  fechado sem você montar relatório.
                </SectionText>
                <PainList>
                  <li>
                    <CheckCircleFilled />
                    <span>
                      <strong>Nada mais vence escondido:</strong> alerta no topo
                      do painel e e-mail diário do que está próximo.
                    </span>
                  </li>
                  <li>
                    <CheckCircleFilled />
                    <span>
                      <strong>Cada negócio no seu espaço:</strong> filiais,
                      CNPJs e clientes sem misturar números.
                    </span>
                  </li>
                  <li>
                    <CheckCircleFilled />
                    <span>
                      <strong>Histórico junto do dinheiro:</strong> contrato,
                      apólice e comprovante anexados onde você procura.
                    </span>
                  </li>
                </PainList>
              </div>
              <AudienceGrid>
                <AudienceCard>
                  <AppstoreOutlined />
                  <h3>Para quem administra</h3>
                  <p>
                    Você cadastra espaços, lançamentos e categorias, paga
                    contas, registra aportes e enxerga o mês inteiro em um
                    lugar.
                  </p>
                </AudienceCard>
                <AudienceCard>
                  <TeamOutlined />
                  <h3>Para quem acompanha</h3>
                  <p>
                    Seu cliente ou sócio abre o espaço dele e vê dashboard,
                    contas e documentos em modo leitura, sem alterar nada.
                  </p>
                </AudienceCard>
                <AudienceCard>
                  <LockOutlined />
                  <h3>Acesso protegido</h3>
                  <p>
                    Verificação em dois fatores por e-mail em cada login e
                    permissões separadas por espaço de trabalho.
                  </p>
                </AudienceCard>
                <AudienceCard>
                  <BellOutlined />
                  <h3>Rotina no automático</h3>
                  <p>
                    Contas recorrentes lançadas uma vez e e-mails diários de
                    contas e seguros a vencer, sem você lembrar.
                  </p>
                </AudienceCard>
              </AudienceGrid>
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
            <SectionEyebrow>O que está incluído</SectionEyebrow>
            <SectionTitle id="features-title" $wide>
              Tudo liberado desde o primeiro dia do teste
            </SectionTitle>
            <SectionText>
              Sem versão reduzida: no teste grátis você usa exatamente o mesmo
              painel de quem já assina.
            </SectionText>
          </RevealBlock>
          <FeatureGrid>
            {FEATURES.map((f, i) => (
              <FeatureItem key={f.title}>
                <RevealBlock delay={(i % 3) * 70}>
                  {f.icon}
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
            <SectionTitle id="how-title">
              Do cadastro ao primeiro mês organizado
            </SectionTitle>
            <SectionText>
              Nada de implantação demorada: você cria a conta, traz seus números
              e o painel passa a avisar o que precisa de atenção.
            </SectionText>
          </RevealBlock>
          <Steps>
            <Step>
              <RevealBlock delay={0}>
                <h3>Crie sua conta grátis</h3>
                <p>
                  Nome, e-mail, senha e o nome do seu negócio. Sem cartão e sem
                  contrato — o primeiro espaço já nasce pronto para uso.
                </p>
              </RevealBlock>
            </Step>
            <Step>
              <RevealBlock delay={80}>
                <h3>Traga seus números</h3>
                <p>
                  Lance receitas e despesas do mês ou importe o extrato do banco
                  em OFX, QFX ou CSV e confirme o que entra no painel.
                </p>
              </RevealBlock>
            </Step>
            <Step>
              <RevealBlock delay={160}>
                <h3>Deixe o painel avisar</h3>
                <p>
                  Contas e seguros a vencer aparecem no topo e chegam por
                  e-mail; o dashboard mostra o resultado do mês fechando.
                </p>
              </RevealBlock>
            </Step>
          </Steps>
          {!loggedIn ? (
            <RevealBlock delay={220}>
              <CtaRow style={{ marginTop: 40 }}>
                <AccentBtn to="/signup">
                  Criar conta e testar {trialDays} dias
                </AccentBtn>
              </CtaRow>
            </RevealBlock>
          ) : null}
        </Section>
      </SectionShell>

      <SectionShell $tone="muted" id="precos" aria-labelledby="price-title">
        <Section>
          <RevealBlock>
            <SectionEyebrow>Preço</SectionEyebrow>
            <SectionTitle id="price-title" $wide>
              Um plano para todo mundo, um extra para quem guarda muito
              documento
            </SectionTitle>
            <SectionText>
              Comece pelos {trialDays} dias grátis. Depois, o plano padrão é{' '}
              {price} por mês com todos os módulos e até {documentLimit}{' '}
              documentos guardados. Se precisar de mais arquivos, o Premium
              libera documentos sem limite por {premiumExtra} a mais.
            </SectionText>
          </RevealBlock>

          <PriceLayout>
            <RevealBlock>
              <PriceCard>
                <SectionEyebrow style={{ marginBottom: 4 }}>
                  Plano padrão
                </SectionEyebrow>
                <PriceTag>
                  <strong>{price}</strong>
                  <span>/mês</span>
                </PriceTag>
                <PriceLine>
                  {trialDays} dias grátis antes da primeira cobrança.
                </PriceLine>
                <PriceList>
                  <li>
                    <CheckCircleFilled /> Todos os módulos, sem limite de
                    lançamentos
                  </li>
                  <li>
                    <CheckCircleFilled /> Até {documentLimit} documentos
                    guardados na conta
                  </li>
                  <li>
                    <CheckCircleFilled /> Espaços ilimitados para filiais e
                    clientes
                  </li>
                  <li>
                    <CheckCircleFilled /> Acessos de cliente em modo leitura
                  </li>
                  <li>
                    <CheckCircleFilled /> Alertas por e-mail de contas e seguros
                  </li>
                </PriceList>
                <PriceSpacer />
                {loggedIn ? (
                  <AccentBtn to="/assinatura">Ver minha assinatura</AccentBtn>
                ) : (
                  <AccentBtn to="/signup">Começar sem cartão</AccentBtn>
                )}
                <PriceFoot>
                  Pagamento em cartão pela Stripe, com renovação mensal
                  automática. Cancele quando quiser, direto no painel.
                </PriceFoot>
              </PriceCard>
            </RevealBlock>

            <RevealBlock delay={90}>
              <PriceCard $featured>
                <PriceBadge>Documentos sem limite</PriceBadge>
                <SectionEyebrow style={{ marginBottom: 4 }}>
                  Plano Premium
                </SectionEyebrow>
                <PriceTag>
                  <strong>{premiumPrice}</strong>
                  <span>/mês</span>
                </PriceTag>
                <PriceLine>
                  O plano padrão de {price} mais {premiumExtra} — para quem
                  guarda contratos, apólices e comprovantes sem contar.
                </PriceLine>
                <PriceList>
                  <li>
                    <CheckCircleFilled /> Tudo do plano padrão
                  </li>
                  <li>
                    <CheckCircleFilled /> Documentos sem limite, em todos os
                    espaços
                  </li>
                  <li>
                    <CheckCircleFilled /> Upgrade em um clique, cobrança
                    proporcional
                  </li>
                  <li>
                    <CheckCircleFilled /> Volte ao plano padrão quando quiser
                  </li>
                </PriceList>
                <PriceSpacer />
                {loggedIn ? (
                  <AccentBtn to="/assinatura">Assinar o Premium</AccentBtn>
                ) : (
                  <AccentBtn to="/signup">
                    Testar grátis e decidir depois
                  </AccentBtn>
                )}
                <PriceFoot>
                  Você pode começar no padrão e mudar depois: o app avisa quando
                  os {documentLimit} documentos acabarem.
                </PriceFoot>
              </PriceCard>
            </RevealBlock>
          </PriceLayout>

          <RevealBlock delay={140}>
            <TrialBlock>
              <SectionTitle as="h3" style={{ fontSize: '1.5rem' }}>
                Sem pegadinha no teste
              </SectionTitle>
              <PainList style={{ marginTop: 18 }}>
                <li>
                  <CheckCircleFilled />
                  <span>
                    <strong>Não pedimos cartão para começar.</strong> Você só
                    informa dados de pagamento se decidir assinar.
                  </span>
                </li>
                <li>
                  <CheckCircleFilled />
                  <span>
                    <strong>Nada é cobrado automaticamente</strong> ao fim dos{' '}
                    {trialDays} dias: o acesso pausa até você escolher
                    continuar.
                  </span>
                </li>
                <li>
                  <CheckCircleFilled />
                  <span>
                    <strong>Seus dados continuam seus.</strong> Se voltar
                    depois, tudo estará como você deixou.
                  </span>
                </li>
                <li>
                  <CheckCircleFilled />
                  <span>
                    <strong>Cancelamento em dois cliques,</strong> pelo portal
                    de cobrança, com acesso até o fim do período pago.
                  </span>
                </li>
              </PainList>
            </TrialBlock>
          </RevealBlock>
        </Section>
      </SectionShell>

      <SectionShell id="duvidas" aria-labelledby="faq-title">
        <Section>
          <RevealBlock>
            <SectionEyebrow>Dúvidas frequentes</SectionEyebrow>
            <SectionTitle id="faq-title" $wide>
              O que costumam perguntar antes de testar
            </SectionTitle>
          </RevealBlock>
          <FaqList>
            {FAQ.map((item, i) => (
              <RevealBlock key={item.q} delay={(i % 2) * 70}>
                <FaqItem>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </FaqItem>
              </RevealBlock>
            ))}
          </FaqList>
        </Section>
      </SectionShell>

      <SectionShell $tone="ink" aria-labelledby="cta-final-title">
        <BandInner>
          <RevealBlock>
            <SectionEyebrow $onDark>Comece agora</SectionEyebrow>
            <SectionTitle id="cta-final-title" $onDark $wide>
              Seus próximos {trialDays} dias são por nossa conta
            </SectionTitle>
            <SectionText $onDark>
              Crie a conta, traga os lançamentos do mês e veja se o painel
              resolve o seu dia a dia antes de pagar qualquer coisa. Depois,{' '}
              {price} por mês — cancele quando quiser.
            </SectionText>
          </RevealBlock>
          <RevealBlock delay={100}>
            <CtaRow>
              {loggedIn ? (
                <AccentBtn to="/dashboard">Ir ao painel</AccentBtn>
              ) : (
                <>
                  <AccentBtn to="/signup">Criar conta grátis</AccentBtn>
                  <OutlineBtn to="/login">Já tenho conta</OutlineBtn>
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
                <FooterLink href="#funcionalidades">Funcionalidades</FooterLink>
              </li>
              <li>
                <FooterLink href="#como-funciona">Como funciona</FooterLink>
              </li>
              <li>
                <FooterLink href="#precos">Preço</FooterLink>
              </li>
              <li>
                <FooterLink href="#duvidas">Dúvidas</FooterLink>
              </li>
              <li>
                <FooterLink as={Link} to="/signup">
                  Criar conta grátis
                </FooterLink>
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

      <StickyCta $visible={scrolled && !loggedIn}>
        <AccentBtn to="/signup">
          Criar conta grátis — {trialDays} dias
        </AccentBtn>
      </StickyCta>
    </Page>
  );
}

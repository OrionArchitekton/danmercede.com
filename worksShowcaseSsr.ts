import type { WorkShowcase } from './types';
import s0 from './data/failclosed';
import s1 from './data/orion-phone';
import s2 from './data/orion-skills';
import s3 from './data/orion-browser';
import s4 from './data/orion-pm';
import s5 from './data/orion-on-the-clock';
import s6 from './data/orion-handoff';
import s7 from './data/orion-results';
import s8 from './data/orion-worktree-report';
import s9 from './data/mcp-context-budget';
import s10 from './data/schemafit';
import s11 from './data/agent-demo-video';
import s12 from './data/localfiscal';
import s13 from './data/proctor';
import s14 from './data/fork-around-find-out';
import s15 from './data/codex-rule-ledger';
import s16 from './data/algorithm-reviews';
import s17 from './data/notary';
import s18 from './data/invisible-hand';
import s19 from './data/engram';
import s20 from './data/quorum';
import s21 from './data/reprise';
import s22 from './data/standing-questions';
import s23 from './data/plainspeak';
import s24 from './data/night-chopper';

export const WORKS_SHOWCASE_BY_SLUG: Record<string, WorkShowcase> = {
  'failclosed': s0,
  'orion-phone': s1,
  'orion-skills': s2,
  'orion-browser': s3,
  'orion-pm': s4,
  'orion-on-the-clock': s5,
  'orion-handoff': s6,
  'orion-results': s7,
  'orion-worktree-report': s8,
  'mcp-context-budget': s9,
  'schemafit': s10,
  'agent-demo-video': s11,
  'localfiscal': s12,
  'proctor': s13,
  'fork-around-find-out': s14,
  'codex-rule-ledger': s15,
  'algorithm-reviews': s16,
  'notary': s17,
  'invisible-hand': s18,
  'engram': s19,
  'quorum': s20,
  'reprise': s21,
  'standing-questions': s22,
  'plainspeak': s23,
  'night-chopper': s24,
};

export function getWorkShowcaseSsr(slug: string | undefined): WorkShowcase | undefined {
  const norm = (slug ?? '').replace(/^\/+|\/+$/g, '').toLowerCase();
  return WORKS_SHOWCASE_BY_SLUG[norm];
}

import { Fragment, useEffect, useId, useRef, useState } from 'react';
import {
  Trophy,
  Plus,
  Trash2,
  Lock,
  Unlock,
  MapPin,
  Calendar,
  Wallet,
  Flame,
  X,
  RefreshCw,
  Check,
  Edit3,
  Award,
  Swords,
  Quote,
  Share2,
  Users,
  Download,
  Search,
  ArrowLeftRight,
  MoreHorizontal
} from 'lucide-react';
import { GoogleLogin, googleLogout, type CredentialResponse } from '@react-oauth/google';
import { PartidasSkeleton, StatsSkeleton } from './components/LoadingSkeleton';
import { BarsSpinner } from './components/spell/BarsSpinner';
import { FallbackAvatar } from './components/spell/FallbackAvatar';
import { CopyButton } from './components/spell/CopyButton';
import { BlurReveal } from './components/spell/BlurReveal';
import { LogosMarquee } from './components/spell/LogosMarquee';
import { FlowButton } from './components/spell/FlowButton';
import { AnimatedTabs } from './components/animate-ui/AnimatedTabs';
import { ThemeSwitch } from './components/animate-ui/ThemeSwitch';
import { AnimatedCarousel } from './components/animate-ui/AnimatedCarousel';
import { CountingNumber } from './components/animate-ui/CountingNumber';
import { AnimatedTooltip } from './components/animate-ui/AnimatedTooltip';
import { AnimatedDialog } from './components/animate-ui/AnimatedDialog';
import { ScrollProgress } from './components/animate-ui/ScrollProgress';
import { SegmentedProgressBar } from './components/animate-ui/AnimatedProgress';
import { TiltCard } from './components/animate-ui/TiltCard';
import { MagicCard } from './components/magic/MagicCard';

interface GolDetalhe {
  jogador: string;
  minuto: string;
}

interface Partida {
  id: number;
  external_id?: string | null;
  data_jogo: string;
  competicao: string;
  adversario: string;
  adversario_logo?: string | null;
  mando: 'Casa' | 'Fora' | 'Neutro';
  estadio: string;
  gols_vasco: number;
  gols_adversario: number;
  valor_ingresso: number;
  valor_extras: number;
  observacoes?: string | null;
  fui: boolean;
  status_jogo: 'agendado' | 'ao_vivo' | 'finalizado';
  resultado: 'V' | 'E' | 'D' | '-';
  custo_total: number;
  gols_detalhes?: {
    vasco: GolDetalhe[];
    adversario: GolDetalhe[];
  } | null;
}

interface AdversarioStats {
  adversario: string;
  adversario_logo?: string | null;
  jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  gols_pro: number;
  gols_contra: number;
}

interface JogadorStat {
  jogador: string;
  posicao?: string;
  foto?: string | null;
  jogos?: number;
  titulares?: number;
  reservas?: number;
  gols?: number;
  assistencias?: number;
  total?: number;
  jogos_em_campo?: number;
  media_por_jogo?: number;
  aproveitamento?: number;
  partida_ids?: number[];
}

interface HeatmapItem {
  data_jogo: string;
  resultado: 'V' | 'E' | 'D';
  adversario: string;
  placar: string;
  estadio: string;
}

interface Estatisticas {
  total_jogos: number;
  vitorias: number;
  empates: number;
  derrotas: number;
  aproveitamento_percentual: number;
  gols_pro: number;
  gols_contra: number;
  saldo_gols: number;
  investimento_total: number;
  ticket_medio: number;
  sequencia_invicta_atual: number;
  sequencia_vitorias_atual: number;
  maior_sequencia_invicta: number;
  maior_sequencia_vitorias: number;
  maior_vitoria?: {
    adversario: string;
    placar: string;
    gols_vasco: number;
    data_jogo: string;
    adversario_logo?: string | null;
  } | null;
  maiores_vitorias?: Array<{
    adversario: string;
    placar: string;
    gols_vasco: number;
    data_jogo: string;
    adversario_logo?: string | null;
  }>;
  estadio_mais_visitado?: {
    nome: string;
    jogos: number;
  } | null;
  ultimo_resultado?: {
    resultado: 'V' | 'E' | 'D';
    placar: string;
    adversario: string;
  } | null;
  clean_sheets?: number;
  clean_sheets_pct?: number;
  jogos_sem_marcar?: number;
  jogos_sem_marcar_pct?: number;
  media_gols_pro?: number;
  media_gols_contra?: number;
  gols_apos_80?: number;
  custo_por_ponto?: number;
  custo_por_gol?: number;
  maior_fregues?: {
    adversario: string;
    adversario_logo?: string | null;
    jogos: number;
    vitorias: number;
    empates: number;
    derrotas: number;
    aproveitamento: number;
  } | null;
  opcoes_competicoes?: string[];
  opcoes_estadios?: string[];
  por_estadio: Record<string, { jogos: number; vitorias: number; empates: number; derrotas: number }>;
  por_competicao: Record<string, { jogos: number; vitorias: number; empates: number; derrotas: number }>;
  por_mando?: Record<string, { jogos: number; vitorias: number; empates: number; derrotas: number }>;
  ranking_adversarios: AdversarioStats[];
  jogadores_mais_vistos?: JogadorStat[];
  artilheiros_vasco?: JogadorStat[];
  assistencias_vasco?: JogadorStat[];
  participacoes_gols?: JogadorStat[];
  heatmap_presenca?: HeatmapItem[];
  total_sincronizados?: number;
  total_pendentes?: number;
}

type AbaAtiva = 'estatisticas' | 'checkins' | 'fazer-checkin';
type FiltroCheckin = 'pendentes' | 'todos' | 'fui';

const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000');

const ANO_ATUAL = new Date().getFullYear();
const ANOS_FILTRO: string[] = [
  ...Array.from({ length: Math.max(0, ANO_ATUAL - 2021) }, (_, idx) => String(ANO_ATUAL - idx)),
  '2020',
  '2019'
];

const VASCO_LOGO_URL =
  'https://imagecache.365scores.com/image/upload/f_png,w_256,h_256,c_limit,q_auto:eco,dpr_2/v7/Competitors/1227';

const COMPETICAO_LOGOS: Record<string, string> = {
  brasileirao: 'https://a.espncdn.com/i/leaguelogos/soccer/500/85.png',
  'copa do brasil': 'https://a.espncdn.com/i/leaguelogos/soccer/500/528.png',
  carioca: 'https://a.espncdn.com/i/leaguelogos/soccer/500/2265.png',
  'sul-americana': 'https://a.espncdn.com/i/leaguelogos/soccer/500/1208.png',
  libertadores: 'https://a.espncdn.com/i/leaguelogos/soccer/500/58.png'
};

function CompeticaoLogo({ nome, className = 'w-5 h-5' }: { nome: string; className?: string }) {
  const [erro, setErro] = useState(false);
  const norm = (nome || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  let url: string | undefined;
  if (norm.includes('brasileir') || norm.includes('serie a')) url = COMPETICAO_LOGOS.brasileirao;
  else if (norm.includes('copa do brasil')) url = COMPETICAO_LOGOS['copa do brasil'];
  else if (norm.includes('carioca')) url = COMPETICAO_LOGOS.carioca;
  else if (norm.includes('sul-americana') || norm.includes('sudamericana')) url = COMPETICAO_LOGOS['sul-americana'];
  else if (norm.includes('libertadores')) url = COMPETICAO_LOGOS.libertadores;

  if (!url || erro) {
    return <Trophy className={`${className} text-[#D4AF37] shrink-0`} />;
  }

  return (
    <img
      src={url}
      alt={nome}
      onError={() => setErro(true)}
      className={`${className} object-contain shrink-0`}
    />
  );
}

const SWR_CACHE_PREFIX = 'vascheckin_swr_v1:';

function lerCacheLocal(key: string): { partidas: Partida[]; stats: Estatisticas; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(`${SWR_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.partidas) && parsed.stats && typeof parsed.savedAt === 'number') {
      return parsed;
    }
  } catch {
    // Ignora cache corrompido ou indisponível
  }
  return null;
}

function salvarCacheLocal(key: string, data: { partidas: Partida[]; stats: Estatisticas }): void {
  try {
    localStorage.setItem(
      `${SWR_CACHE_PREFIX}${key}`,
      JSON.stringify({ ...data, savedAt: Date.now() })
    );
  } catch {
    // Ignora erro de quota do localStorage
  }
}

async function fetchComRetry(
  input: string,
  init?: RequestInit,
  tentativas = 2,
  timeoutMs = 10000
): Promise<Response> {
  let ultimoErro: unknown;
  for (let i = 0; i <= tentativas; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(input, { ...init, signal: controller.signal });
      if (res.status >= 500 && i < tentativas) {
        await new Promise((r) => setTimeout(r, 800 * (i + 1)));
        continue;
      }
      return res;
    } catch (err) {
      ultimoErro = err;
      if (i < tentativas) {
        await new Promise((r) => setTimeout(r, 800 * (i + 1)));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw ultimoErro;
}

function CruzDeMalta({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-label="Cruz de Malta - Vasco da Gama"
      className={`${className} shrink-0`}
    >
      <path
        d="M 12.5 6 L 51.5 6 Q 20.8 43.5 58 12.5 L 58 51.5 Q 20.8 20.5 51.5 58 L 12.5 58 Q 43.2 20.5 6 51.5 L 6 12.5 Q 43.2 43.5 12.5 6 Z"
        fill="#C8102E"
      />
    </svg>
  );
}

function VascoTicketIcon({ className = 'w-4 h-4' }: { className?: string }) {
  const clipId = useId();
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M 6 16 Q 6 12 10 12 L 54 12 Q 58 12 58 16 L 58 26 A 5.5 5.5 0 0 0 58 38 L 58 48 Q 58 52 54 52 L 10 52 Q 6 52 6 48 L 6 38 A 5.5 5.5 0 0 0 6 26 Z" />
        </clipPath>
      </defs>
      <path
        d="M 6 16 Q 6 12 10 12 L 54 12 Q 58 12 58 16 L 58 26 A 5.5 5.5 0 0 0 58 38 L 58 48 Q 58 52 54 52 L 10 52 Q 6 52 6 48 L 6 38 A 5.5 5.5 0 0 0 6 26 Z"
        fill="#141417"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="2"
      />
      <g clipPath={`url(#${clipId})`}>
        <polygon points="10,54 44,10 56,10 22,54" fill="#FFFFFF" />
      </g>
      <path
        d="M 24.2 21.5 L 39.8 21.5 Q 27.5 36.5 42.5 24.2 L 42.5 39.8 Q 27.5 27.5 39.8 42.5 L 24.2 42.5 Q 36.5 27.5 21.5 39.8 L 21.5 24.2 Q 36.5 36.5 24.2 21.5 Z"
        fill="#C8102E"
      />
    </svg>
  );
}

function BolaIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className}>
      <circle cx="12" cy="12" r="9.5" />
      <polygon points="12,7 15.8,9.8 14.3,14.2 9.7,14.2 8.2,9.8" fill="currentColor" fillOpacity="0.25" />
      <path d="M12 2.5V7M21 9.5l-5.2.3M17.5 19.5l-3.2-5.3M6.5 19.5l3.2-5.3M3 9.5l5.2.3" />
    </svg>
  );
}

function ChuteiraIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 16.5h17.2a1.3 1.3 0 0 0 1.2-1.8c-.4-1-1.3-1.8-2.6-2.1l-4.6-1.1L10.5 7 4 9.2v6a1.3 1.3 0 0 0 1.3 1.3z" />
      <path d="M6 16.5v2M10.5 16.5v2M15 16.5v2M19 16.5v2" />
    </svg>
  );
}

function JogadorAvatar({ nome, foto }: { nome: string; foto?: string | null }) {
  const [erro, setErro] = useState(false);

  return (
    <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700/80 shrink-0 flex items-center justify-center">
      {foto && !erro ? (
        <img
          src={foto}
          alt={nome}
          onError={() => setErro(true)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <FallbackAvatar name={nome} />
      )}
    </div>
  );
}

function parseMinutoTimeline(minStr: string): number | null {
  const m = minStr.trim().match(/^(\d+)/);
  if (!m) return null;
  const base = Number(m[1]);
  if (Number.isNaN(base)) return null;
  return Math.min(95, Math.max(1, base));
}

function GolsTimeline({
  golsVasco,
  golsAdversario
}: {
  golsVasco: GolDetalhe[];
  golsAdversario: GolDetalhe[];
}) {
  const pontos = [
    ...golsVasco.map((g) => ({ ...g, time: 'vasco' as const, minNum: parseMinutoTimeline(g.minuto) })),
    ...golsAdversario.map((g) => ({ ...g, time: 'adv' as const, minNum: parseMinutoTimeline(g.minuto) }))
  ].filter((x) => x.minNum !== null);

  if (pontos.length === 0) return null;

  return (
    <div className="mt-2 pt-2 border-t border-zinc-800/60">
      <div className="relative h-4 flex items-center">
        <div className="w-full h-[2px] bg-zinc-800 rounded-full relative">
          <div className="absolute left-1/2 -top-1 w-[1px] h-2.5 bg-zinc-600/80" />
          {pontos.map((pt, idx) => {
            const leftPct = Math.min(98, Math.max(2, ((pt.minNum || 1) / 95) * 100));
            return (
              <span
                key={`${pt.time}-${pt.jogador}-${idx}`}
                title={`${pt.jogador} (${pt.minuto})`}
                style={{ left: `${leftPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 top-1/2 w-2.5 h-2.5 rounded-full border border-black/60 shadow-sm ${
                  pt.time === 'vasco' ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
            );
          })}
        </div>
      </div>
      <div className="flex justify-between text-[9px] text-zinc-500 tabular-nums leading-none mt-0.5">
        <span>0&apos;</span>
        <span>45&apos;</span>
        <span>90&apos;</span>
      </div>
    </div>
  );
}

export default function App() {
  const [partidas, setPartidas] = useState<Partida[]>([]);
  const [stats, setStats] = useState<Estatisticas | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  // Autenticação Admin (Google OAuth 2.0 ID Token)
  const [adminKey, setAdminKey] = useState<string>(() => localStorage.getItem('vasco_google_token') || '');
  const [adminEmail, setAdminEmail] = useState<string>(() => localStorage.getItem('vasco_admin_email') || '');
  const [modalLoginAberto, setModalLoginAberto] = useState(false);
  const [loginErro, setLoginErro] = useState('');
  const [autenticando, setAutenticando] = useState(false);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  // Abas e Filtros
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>('estatisticas');
  const [filtroAno, setFiltroAno] = useState<string>('');
  const [filtroCompeticao, setFiltroCompeticao] = useState<string>('');
  const [filtroEstadio, setFiltroEstadio] = useState<string>('');
  const [filtroCheckin, setFiltroCheckin] = useState<FiltroCheckin>('pendentes');
  const [abaAdversario, setAbaAdversario] = useState<'enfrentados' | 'fregueses' | 'algozes'>('fregueses');
  const [buscaAdversario, setBuscaAdversario] = useState('');
  const [jogosModal, setJogosModal] = useState<{
    titulo: string;
    subtitulo?: string;
    logo?: string | null;
    destacarMinuto80?: boolean;
    destacarJogador?: string;
    ocultarFiltros?: boolean;
    jogos: Partida[];
  } | null>(null);
  const [modalFiltroResultado, setModalFiltroResultado] = useState<'todos' | 'V' | 'E' | 'D'>('todos');
  const [compararAnoA, setCompararAnoA] = useState<string>('');
  const [compararAnoB, setCompararAnoB] = useState<string>('');
  const [temaCamisa, setTemaCamisa] = useState<'negra' | 'branca'>(() =>
    typeof window !== 'undefined' && localStorage.getItem('vascheckin_tema_v2') === 'negra'
      ? 'negra'
      : 'branca'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-camisa', temaCamisa);
    localStorage.setItem('vascheckin_tema_v2', temaCamisa);
  }, [temaCamisa]);

  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = useState<number | null>(null);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const menuMobileRef = useRef<HTMLDivElement>(null);
  const menuHistoryPushedRef = useRef(false);

  useEffect(() => {
    if (!menuMobileAberto) return;

    if (!menuHistoryPushedRef.current) {
      window.history.pushState({ vascheckinMenu: true }, '');
      menuHistoryPushedRef.current = true;
    }

    const handlePointerDown = (e: PointerEvent) => {
      if (menuMobileRef.current && !menuMobileRef.current.contains(e.target as Node)) {
        setMenuMobileAberto(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuMobileAberto(false);
    };
    const handlePopState = () => {
      menuHistoryPushedRef.current = false;
      setMenuMobileAberto(false);
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopState);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopState);
      if (menuHistoryPushedRef.current) {
        menuHistoryPushedRef.current = false;
        window.history.back();
      }
    };
  }, [menuMobileAberto]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const updateHeight = () => {
      const height = Math.ceil(el.getBoundingClientRect().height);
      setHeaderHeight((prev) => (prev === height ? prev : height));
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (jogosModal) setModalFiltroResultado('todos');
  }, [jogosModal]);

  // Sincronização e Compartilhamento
  const [sincronizando, setSincronizando] = useState(false);
  const [modalShareAberto, setModalShareAberto] = useState(false);

  // Modal Check-in
  const [partidaCheckin, setPartidaCheckin] = useState<Partida | null>(null);
  const [checkinForm, setCheckinForm] = useState({
    valor_ingresso: 0,
    valor_extras: 0,
    observacoes: ''
  });
  const [salvandoCheckin, setSalvandoCheckin] = useState(false);

  // Modal Nova Partida (manual / histórico antigo)
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [form, setForm] = useState({
    data_jogo: new Date().toISOString().split('T')[0],
    competicao: 'Brasileirão',
    adversario: '',
    mando: 'Casa' as 'Casa' | 'Fora' | 'Neutro',
    estadio: 'São Januário',
    gols_vasco: 1,
    gols_adversario: 0,
    valor_ingresso: 0,
    valor_extras: 0,
    observacoes: ''
  });

  const cacheDadosRef = useRef<Map<string, { partidas: Partida[]; stats: Estatisticas }>>(new Map());
  const prefetchedAnosRef = useRef(false);

  async function carregarDados(opcoes?: { forcar?: boolean }) {
    const cacheKey = `${filtroAno}|${filtroCompeticao}|${filtroEstadio}|${abaAtiva}|${
      abaAtiva === 'fazer-checkin' && adminKey ? filtroCheckin : 'fui'
    }`;
    if (opcoes?.forcar) {
      cacheDadosRef.current.clear();
      prefetchedAnosRef.current = false;
    }
    const cached = !opcoes?.forcar
      ? (cacheDadosRef.current.get(cacheKey) ?? lerCacheLocal(cacheKey))
      : null;
    if (cached) {
      cacheDadosRef.current.set(cacheKey, { partidas: cached.partidas, stats: cached.stats });
      setPartidas(cached.partidas);
      setStats(cached.stats);
      setLoading(false);
      setErro('');
    } else {
      setLoading(true);
      setErro('');
    }
    try {
      const params = new URLSearchParams();
      if (filtroAno) params.append('ano', filtroAno);
      if (filtroCompeticao) params.append('competicao', filtroCompeticao);
      if (filtroEstadio) params.append('estadio', filtroEstadio);

      if (!adminKey || abaAtiva !== 'fazer-checkin') {
        params.append('fui', 'true');
      } else {
        if (filtroCheckin === 'fui') params.append('fui', 'true');
        if (filtroCheckin === 'pendentes') params.append('fui', 'false');
      }

      const statsParams = new URLSearchParams();
      if (filtroAno) statsParams.append('ano', filtroAno);
      if (filtroCompeticao) statsParams.append('competicao', filtroCompeticao);
      if (filtroEstadio) statsParams.append('estadio', filtroEstadio);

      const [resPartidas, resStats] = await Promise.all([
        fetchComRetry(`${API_URL}/partidas?${params.toString()}`),
        fetchComRetry(`${API_URL}/estatisticas?${statsParams.toString()}`)
      ]);

      if (!resPartidas.ok || !resStats.ok) {
        throw new Error('Falha ao conectar com a API.');
      }

      const dataPartidas = await resPartidas.json();
      const dataStats = await resStats.json();

      cacheDadosRef.current.set(cacheKey, { partidas: dataPartidas, stats: dataStats });
      salvarCacheLocal(cacheKey, { partidas: dataPartidas, stats: dataStats });
      setPartidas(dataPartidas);
      setStats(dataStats);

      // Pré-carrega em background os filtros por ano para troca instantânea
      if (
        !prefetchedAnosRef.current &&
        abaAtiva === 'estatisticas' &&
        !filtroAno &&
        !filtroCompeticao &&
        !filtroEstadio
      ) {
        prefetchedAnosRef.current = true;
        void Promise.allSettled(
          ANOS_FILTRO.map(async (ano) => {
            const key = `${ano}|||estatisticas|fui`;
            if (cacheDadosRef.current.has(key)) return;
            const [rp, rs] = await Promise.all([
              fetch(`${API_URL}/partidas?ano=${ano}&fui=true`),
              fetch(`${API_URL}/estatisticas?ano=${ano}`)
            ]);
            if (rp.ok && rs.ok) {
              const [dp, ds] = await Promise.all([rp.json(), rs.json()]);
              cacheDadosRef.current.set(key, { partidas: dp, stats: ds });
            }
          })
        );
      }
    } catch {
      if (!cached) {
        setErro('Não foi possível carregar os dados. Verifique se o backend está rodando.');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, [filtroAno, filtroCompeticao, filtroEstadio, abaAtiva, filtroCheckin, adminKey]);

  useEffect(() => {
    if (!adminKey) return;
    let cancelado = false;
    fetchComRetry(`${API_URL}/auth/verify`, {
      headers: { Authorization: `Bearer ${adminKey}` }
    }, 1, 8000)
      .then(async (res) => {
        if (cancelado) return;
        if (res.status === 401 || res.status === 403) {
          sairAdmin();
          return;
        }
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.email) {
            localStorage.setItem('vasco_admin_email', data.email);
            setAdminEmail(data.email);
          }
        }
      })
      .catch(() => {
        // Mantém estado local se servidor estiver indisponível momentaneamente
      });
    return () => {
      cancelado = true;
    };
  }, [adminKey]);

  async function handleGoogleSuccess(credentialResponse: CredentialResponse) {
    const credential = credentialResponse.credential;
    if (!credential) {
      setLoginErro('Não foi possível obter o token da conta Google.');
      return;
    }
    setLoginErro('');
    setAutenticando(true);
    try {
      const res = await fetch(`${API_URL}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      if (res.status === 403) {
        setLoginErro('Esta conta Google não tem permissão de administrador.');
        return;
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setLoginErro(errData?.detail || 'Falha ao validar sessão com o servidor.');
        return;
      }
      const data = await res.json();
      const sessionToken = data?.access_token;
      if (!sessionToken) {
        setLoginErro('Servidor não retornou o token de sessão.');
        return;
      }
      localStorage.setItem('vasco_google_token', sessionToken);
      localStorage.removeItem('vasco_admin_token');
      localStorage.removeItem('vasco_admin_key');
      if (data?.email) {
        localStorage.setItem('vasco_admin_email', data.email);
        setAdminEmail(data.email);
      }
      setAdminKey(sessionToken);
      setModalLoginAberto(false);
    } catch {
      setLoginErro('Não foi possível conectar ao servidor.');
    } finally {
      setAutenticando(false);
    }
  }

  function sairAdmin() {
    googleLogout();
    localStorage.removeItem('vasco_google_token');
    localStorage.removeItem('vasco_admin_email');
    localStorage.removeItem('vasco_admin_token');
    localStorage.removeItem('vasco_admin_key');
    setAdminKey('');
    setAdminEmail('');
    setPartidaCheckin(null);
    setModalNovoAberto(false);
    if (abaAtiva === 'fazer-checkin') {
      setAbaAtiva('estatisticas');
    }
  }

  async function handleBaixarBackup() {
    try {
      const res = await fetchComRetry(`${API_URL}/backup/json`, {
        headers: { Authorization: `Bearer ${adminKey}` }
      });
      if (res.status === 401 || res.status === 403) {
        alert('Sessão expirada ou sem permissão! Faça login novamente.');
        sairAdmin();
        return;
      }
      if (!res.ok) {
        alert('Erro ao gerar backup.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vascheckin-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Não foi possível baixar o backup agora.');
    }
  }

  async function handleSincronizar() {
    setSincronizando(true);
    setAviso('');
    setErro('');
    try {
      const res = await fetchComRetry(`${API_URL}/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminKey}` }
      });

      if (res.status === 401 || res.status === 403) {
        alert('Sessão expirada ou sem permissão! Faça login novamente.');
        sairAdmin();
        return;
      }

      if (!res.ok) {
        throw new Error('Erro ao sincronizar jogos.');
      }

      const data = await res.json();
      setAviso(
        `Jogos sincronizados: ${data.criados} novo(s), ${data.atualizados} atualizado(s).`
      );
      await carregarDados({ forcar: true });
    } catch {
      setErro('Não foi possível sincronizar os jogos agora. Tente novamente em instantes.');
    } finally {
      setSincronizando(false);
    }
  }

  function abrirModalCheckin(p: Partida) {
    setPartidaCheckin(p);
    setCheckinForm({
      valor_ingresso: p.valor_ingresso || 0,
      valor_extras: p.valor_extras || 0,
      observacoes: p.observacoes || ''
    });
  }

  async function salvarCheckin(fui: boolean) {
    if (!partidaCheckin) return;
    setSalvandoCheckin(true);
    try {
      const res = await fetchComRetry(`${API_URL}/partidas/${partidaCheckin.id}/checkin`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminKey}`
        },
        body: JSON.stringify({
          fui,
          valor_ingresso: fui ? Number(checkinForm.valor_ingresso) || 0 : 0,
          valor_extras: fui ? Number(checkinForm.valor_extras) || 0 : 0,
          observacoes: fui ? checkinForm.observacoes.trim() || null : null
        })
      });

      if (res.status === 401 || res.status === 403) {
        alert('Sessão expirada ou sem permissão! Faça login novamente.');
        sairAdmin();
        setPartidaCheckin(null);
        return;
      }

      if (!res.ok) {
        alert('Erro ao salvar check-in.');
        return;
      }

      setPartidaCheckin(null);
      await carregarDados({ forcar: true });
    } finally {
      setSalvandoCheckin(false);
    }
  }

  async function handleCriarPartida(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const res = await fetchComRetry(`${API_URL}/partidas`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminKey}`
        },
        body: JSON.stringify({
          ...form,
          fui: true,
          status_jogo: 'finalizado',
          gols_vasco: Number(form.gols_vasco),
          gols_adversario: Number(form.gols_adversario),
          valor_ingresso: Number(form.valor_ingresso),
          valor_extras: Number(form.valor_extras)
        })
      });

      if (res.status === 401 || res.status === 403) {
        alert('Sessão expirada ou sem permissão! Faça login novamente.');
        sairAdmin();
        return;
      }

      if (!res.ok) {
        alert('Erro ao salvar partida. Confira os campos preenchidos.');
        return;
      }

      setModalNovoAberto(false);
      setForm({
        ...form,
        adversario: '',
        gols_vasco: 1,
        gols_adversario: 0,
        valor_ingresso: 0,
        valor_extras: 0,
        observacoes: ''
      });
      await carregarDados({ forcar: true });
    } finally {
      setSalvando(false);
    }
  }

  async function handleDeletar(id: number, adversario: string) {
    if (!confirm(`Remover o jogo contra ${adversario}?`)) return;
    const res = await fetchComRetry(`${API_URL}/partidas/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminKey}` }
    });
    if (res.status === 401 || res.status === 403) {
      alert('Sessão expirada ou sem permissão!');
      sairAdmin();
      return;
    }
    if (res.ok) {
      await carregarDados({ forcar: true });
    }
  }

  const badgeStatus = (p: Partida) => {
    if (p.status_jogo === 'agendado') {
      return {
        label: 'AGENDADO',
        cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30'
      };
    }
    if (p.status_jogo === 'ao_vivo') {
      return {
        label: 'AO VIVO',
        cls: 'bg-rose-500/20 text-rose-400 border-rose-500/40 animate-pulse'
      };
    }
    if (p.resultado === 'V') {
      return { label: 'VITÓRIA', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
    }
    if (p.resultado === 'E') {
      return { label: 'EMPATE', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
    }
    return { label: 'DERROTA', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' };
  };

  const formatarMoeda = (valor: number) =>
    valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const formatarData = (iso: string) => {
    const [ano, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const pluralJogos = (n: number) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;

  const jogosFinalizados = partidas.filter((p) => p.status_jogo === 'finalizado');

  const abrirModalAdversario = (adv: AdversarioStats) => {
    const aprovAdv =
      adv.jogos > 0 ? Math.round(((adv.vitorias * 3 + adv.empates) / (adv.jogos * 3)) * 100) : 0;
    setJogosModal({
      titulo: `Vasco × ${adv.adversario}`,
      subtitulo: `${pluralJogos(adv.jogos)} • ${adv.vitorias}V • ${adv.empates}E • ${adv.derrotas}D • ${aprovAdv}%`,
      logo: adv.adversario_logo,
      jogos: jogosFinalizados.filter((p) => p.adversario.toLowerCase() === adv.adversario.toLowerCase())
    });
  };

  const abrirModalSequencia = (tipo: 'invicta' | 'vitorias') => {
    const cronologicos = [...jogosFinalizados].reverse();
    let melhor: Partida[] = [];
    let atual: Partida[] = [];
    for (const p of cronologicos) {
      const ok = tipo === 'invicta' ? p.gols_vasco >= p.gols_adversario : p.gols_vasco > p.gols_adversario;
      if (ok) {
        atual.push(p);
        if (atual.length >= melhor.length) melhor = [...atual];
      } else {
        atual = [];
      }
    }
    setJogosModal({
      titulo: tipo === 'invicta' ? 'Maior Sequência Invicta' : 'Maior Sequência de Vitórias',
      subtitulo: `${pluralJogos(melhor.length)} consecutivos`,
      ocultarFiltros: true,
      jogos: [...melhor].reverse()
    });
  };

  const parseMinutoSort = (minStr: string): number => {
    const m = /^(\d+)(?:\+(\d+))?/.exec((minStr || '').replace(/'/g, '').trim());
    if (!m) return 999;
    return Number(m[1]) + (m[2] ? Number(m[2]) * 0.01 : 0);
  };

  const ehMinuto80Mais = (minStr: string): boolean => {
    const m = /^(\d+)/.exec((minStr || '').trim());
    return m ? Number(m[1]) >= 80 : false;
  };

  const jogosApos80 = jogosFinalizados.filter((p) =>
    (p.gols_detalhes?.vasco || []).some((g) => ehMinuto80Mais(g.minuto))
  );

  const vitoriasDeVirada = jogosFinalizados.filter((p) => {
    if (p.gols_vasco <= p.gols_adversario || !p.gols_detalhes) return false;
    const eventos: { lado: 'V' | 'A'; ordem: number }[] = [
      ...(p.gols_detalhes.vasco || []).map((g) => ({ lado: 'V' as const, ordem: parseMinutoSort(g.minuto) })),
      ...(p.gols_detalhes.adversario || []).map((g) => ({ lado: 'A' as const, ordem: parseMinutoSort(g.minuto) }))
    ].sort((a, b) => a.ordem - b.ordem);

    let pv = 0;
    let pa = 0;
    for (const ev of eventos) {
      if (ev.lado === 'V') pv++;
      else pa++;
      if (pa > pv) return true;
    }
    return false;
  });

  const agruparGolsPorJogador = (gols: GolDetalhe[]) => {
    const mapa = new Map<string, string[]>();
    for (const g of gols) {
      const lista = mapa.get(g.jogador) || [];
      if (g.minuto) lista.push(g.minuto);
      mapa.set(g.jogador, lista);
    }
    return Array.from(mapa.entries()).map(([jogador, minutos]) => ({ jogador, minutos }));
  };

  return (
    <div className="min-h-screen bg-transparent text-zinc-100 pb-16 relative overflow-x-clip">
      <ScrollProgress />

      {/* Header tonal integrado ao background */}
      <header
        ref={headerRef}
        className="border-b border-white/[0.06] bg-[#0e0e10]/85 backdrop-blur-md sticky top-0 z-30 relative"
      >
        <div
          className={`max-w-6xl mx-auto px-3 sm:px-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 relative transition-all duration-200 ${
            scrolled ? 'py-2 sm:py-2.5 sm:min-h-[56px]' : 'py-2.5 sm:py-3 sm:min-h-[64px]'
          }`}
        >
          <div className="flex items-center gap-2.5 sm:gap-3 max-w-full">
            <CruzDeMalta className="w-8 h-8 sm:w-10 sm:h-10 text-zinc-900 dark:text-white" />
            <div className="min-w-0">
              <h1 className="font-sans tracking-tight flex items-baseline leading-none text-lg sm:text-[22px] whitespace-nowrap -ml-[1px]">
                <span className="font-normal text-zinc-500">Vas</span>
                <span className="font-bold text-white">Checkin</span>
                <span className="font-bold text-[#C8102E]">.</span>
              </h1>
              <p
                className={`text-[11px] sm:text-xs text-zinc-400 leading-snug mt-0.5 ${
                  scrolled ? 'hidden sm:block' : 'block'
                }`}
              >
                Diário de estatísticas e histórico de arquibancada •{' '}
                <a
                  href="https://github.com/gustavoocdp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-zinc-300 hover:text-[#D4AF37] transition-colors font-medium"
                >
                  @gustavocdp
                </a>
              </p>
            </div>
          </div>

          {/* Desktop actions */}
          <div className="hidden sm:flex items-center justify-end gap-2 h-10 shrink-0 ml-auto">
            <ThemeSwitch
              isDark={temaCamisa === 'negra'}
              onToggle={() => setTemaCamisa((t) => (t === 'negra' ? 'branca' : 'negra'))}
            />
            {abaAtiva === 'estatisticas' && stats && stats.total_jogos > 0 && (
              <FlowButton
                onClick={() => setModalShareAberto(true)}
                title="Gerar card para Stories"
              >
                <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden md:inline">Compartilhar</span>
              </FlowButton>
            )}
            {adminKey ? (
              <>
                <button
                  onClick={handleBaixarBackup}
                  title="Baixar backup completo em JSON"
                  className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium text-xs sm:text-sm px-3 py-2 rounded-xl transition cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#D4AF37]" />
                  <span className="hidden md:inline">Backup</span>
                </button>
                <button
                  onClick={handleSincronizar}
                  disabled={sincronizando}
                  title="Buscar jogos atualizados do Vasco"
                  className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-medium text-xs sm:text-sm px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
                >
                  {sincronizando ? (
                    <BarsSpinner size={16} className="text-[#D4AF37]" />
                  ) : (
                    <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
                  )}
                  <span className="hidden sm:inline">{sincronizando ? 'Sincronizando...' : 'Sincronizar'}</span>
                </button>
                <button
                  onClick={() => setModalNovoAberto(true)}
                  title="Adicionar partida manualmente"
                  className="flex items-center gap-1.5 bg-[#D4AF37] hover:bg-[#c5a028] text-black font-semibold text-xs sm:text-sm px-3 py-2 rounded-xl transition cursor-pointer shadow-lg shadow-[#D4AF37]/10"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Manual</span>
                </button>
                <button
                  onClick={sairAdmin}
                  title={adminEmail ? `Sair do modo Admin (${adminEmail})` : 'Sair do modo Admin'}
                  aria-label="Sair do modo Admin"
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-emerald-400 transition duration-150 cursor-pointer"
                >
                  <Unlock className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setModalLoginAberto(true)}
                className="flex items-center gap-1.5 bg-zinc-900/70 hover:bg-zinc-800 border border-zinc-800/90 text-zinc-400 hover:text-zinc-200 text-xs px-2.5 py-2 rounded-xl transition cursor-pointer"
                title="Acesso restrito ao administrador"
              >
                <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span className="hidden md:inline">Admin / Entrar com Google</span>
                <span className="md:hidden">Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* Navegação principal (no mobile fica na mesma faixa do ThemeSwitch e menu condensado) */}
        <div className="max-w-6xl mx-auto px-3 sm:px-4 pb-2.5 sm:pb-3 min-h-10 sm:h-12 flex items-center justify-between gap-2 relative">
          <AnimatedTabs
            layoutId="tabs-principal"
            value={abaAtiva}
            onChange={setAbaAtiva}
            className="!flex-nowrap overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            buttonClassName="!px-2.5 sm:!px-3.5 whitespace-nowrap shrink-0"
            items={[
              {
                value: 'estatisticas',
                label: 'Estatísticas',
                activeClassName: 'text-black',
                pillClassName: 'bg-white'
              },
              {
                value: 'checkins',
                label: (
                  <>
                    <span>Check-ins</span>
                    {stats && (
                      <span
                        className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold tabular-nums ${
                          abaAtiva === 'checkins' ? 'bg-black/15 text-black' : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        {stats.total_jogos}
                      </span>
                    )}
                  </>
                ),
                activeClassName: 'text-black',
                pillClassName: 'bg-white'
              },
              ...(adminKey
                ? [
                    {
                      value: 'fazer-checkin' as const,
                      label: (
                        <>
                          <VascoTicketIcon className="w-4 h-4" />
                          <span>Check-in</span>
                          {stats?.total_pendentes !== undefined && (
                            <span
                              className={`px-1.5 py-0.2 rounded-md text-[10px] font-bold tabular-nums ${
                                abaAtiva === 'fazer-checkin'
                                  ? 'bg-black/20 text-black'
                                  : 'bg-[#D4AF37]/15 text-[#D4AF37]'
                              }`}
                            >
                              {stats.total_pendentes}
                            </span>
                          )}
                        </>
                      ),
                      activeClassName: 'text-black',
                      pillClassName: 'bg-[#D4AF37]'
                    }
                  ]
                : [])
            ]}
          />

          {/* Mobile compact controls ao lado das abas */}
          <div ref={menuMobileRef} className="flex sm:hidden items-center gap-1.5 shrink-0">
            <ThemeSwitch
              isDark={temaCamisa === 'negra'}
              onToggle={() => setTemaCamisa((t) => (t === 'negra' ? 'branca' : 'negra'))}
            />
            {adminKey && (
              <button
                type="button"
                onClick={() => setModalNovoAberto(true)}
                aria-label="Adicionar partida"
                className="p-2 rounded-xl bg-[#D4AF37] text-black font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMenuMobileAberto((v) => !v)}
              aria-label="Mais ações"
              aria-expanded={menuMobileAberto}
              className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuMobileAberto && (
              <div className="absolute right-3 top-full mt-1 w-48 rounded-2xl card-elevated border p-1.5 shadow-xl z-40 space-y-1">
                {abaAtiva === 'estatisticas' && stats && stats.total_jogos > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuMobileAberto(false);
                      setModalShareAberto(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Compartilhar</span>
                  </button>
                )}
                {adminKey ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuMobileAberto(false);
                        handleBaixarBackup();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Baixar Backup</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuMobileAberto(false);
                        handleSincronizar();
                      }}
                      disabled={sincronizando}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${sincronizando ? 'animate-spin' : ''}`} />
                      <span>{sincronizando ? 'Sincronizando...' : 'Sincronizar jogos'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuMobileAberto(false);
                        sairAdmin();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Sair do Admin</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuMobileAberto(false);
                      setModalLoginAberto(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Admin / Entrar com Google</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {scrolled && stats && abaAtiva === 'estatisticas' && (
            <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[11px] text-zinc-300 tabular-nums animate-fade-slide">
              <span className="font-semibold text-white">{pluralJogos(stats.total_jogos)}</span>
              <span className="text-zinc-600">•</span>
              <span className="font-bold text-[#D4AF37]">{stats.aproveitamento_percentual}%</span>
              <span className="text-zinc-600">•</span>
              <span className="text-zinc-300">{formatarMoeda(stats.investimento_total)}</span>
            </div>
          )}
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-3 sm:px-4 pt-6 space-y-6 min-w-0">
        {erro && (
          <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-200 text-sm">
            {erro}
          </div>
        )}

        {aviso && (
          <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/70 text-emerald-200 text-sm flex items-center justify-between">
            <span>{aviso}</span>
            <button onClick={() => setAviso('')} aria-label="Fechar aviso" className="text-emerald-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Barra de filtros flutuante (sticky) na aba Estatísticas */}
        {abaAtiva === 'estatisticas' && (() => {
          const temFiltro = Boolean(filtroAno || filtroCompeticao || filtroEstadio);

          return (
            <div
              style={headerHeight !== null ? { top: `${headerHeight}px` } : undefined}
              className={`sticky top-[92px] sm:top-[110px] z-20 rounded-2xl px-3 py-2 border transition-[background-color,border-color,box-shadow] duration-200 ease-out ${
                scrolled
                  ? temaCamisa === 'branca'
                    ? 'bg-[#f4f2ee]/90 border-black/[0.07] backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(20,20,23,0.14)]'
                    : 'bg-[#121216]/90 border-white/[0.08] backdrop-blur-md shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)]'
                  : 'bg-transparent border-transparent shadow-none'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-3">
                <div className="flex items-center gap-2 flex-nowrap min-h-[30px] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <h2 className="canvas-heading text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
                    Minhas Estatísticas
                  </h2>
                  {stats && (
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400 tabular-nums whitespace-nowrap shrink-0">
                      Exibindo {pluralJogos(stats.total_jogos)}
                    </span>
                  )}
                  {temFiltro && (
                    <button
                      type="button"
                      onClick={() => {
                        setFiltroAno('');
                        setFiltroCompeticao('');
                        setFiltroEstadio('');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-[#D4AF37] transition cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <X className="w-3 h-3" />
                      <span>Limpar</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-nowrap overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5 lg:pb-0 shrink-0 max-w-full">
                  {/* Tabs animadas por Ano (Animate UI Tabs) */}
                  <AnimatedTabs
                    layoutId="tabs-ano"
                    value={filtroAno}
                    onChange={setFiltroAno}
                    className="!flex-nowrap shrink-0"
                    buttonClassName="!px-2.5 !py-1 text-[11px] tabular-nums whitespace-nowrap shrink-0"
                    items={[
                      { value: '', label: 'Todos' },
                      ...ANOS_FILTRO.map((ano) => ({ value: ano, label: ano }))
                    ]}
                  />

                  <select
                    value={filtroCompeticao}
                    onChange={(e) => setFiltroCompeticao(e.target.value)}
                    className="bg-[#141414] border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37] shrink-0"
                  >
                    <option value="">Todas competições</option>
                    {(stats?.opcoes_competicoes || []).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filtroEstadio}
                    onChange={(e) => setFiltroEstadio(e.target.value)}
                    className="bg-[#141414] border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37] max-w-[170px] sm:max-w-[200px] shrink-0"
                  >
                    <option value="">Todos estádios</option>
                    {(stats?.opcoes_estadios || []).map((est) => (
                      <option key={est} value={est}>
                        {est}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Últimos Check-ins (Carrossel horizontal com cards completos no topo da aba Estatísticas) */}
        {abaAtiva === 'estatisticas' && loading && !stats && <StatsSkeleton />}

        {abaAtiva === 'estatisticas' && stats && (
          <section className="relative overflow-hidden card-elevated border rounded-[20px] p-4 sm:p-5">
            <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                <VascoTicketIcon className="w-5 h-5" />
                Últimos check-ins
              </h2>
              <button
                onClick={() => setAbaAtiva('checkins')}
                className="text-xs font-medium text-zinc-400 hover:text-[#D4AF37] transition-colors cursor-pointer"
              >
                Ver todos →
              </button>
            </div>

            <div className="h-[310px] sm:h-[290px] flex items-center">
            {partidas.length > 0 ? (
            <div className="w-full">
            <AnimatedCarousel
              items={partidas}
              renderItem={(p, pIdx) => {
                const badge = badgeStatus(p);
                const borderLeftCls =
                  p.status_jogo === 'agendado'
                    ? 'border-l-zinc-500'
                    : p.resultado === 'V'
                    ? 'border-l-emerald-500'
                    : p.resultado === 'E'
                    ? 'border-l-[#D4AF37]'
                    : 'border-l-rose-500';

                const glowCls =
                  p.status_jogo === 'agendado' || p.resultado === 'E'
                    ? 'card-glow-E'
                    : p.resultado === 'V'
                    ? 'card-glow-V'
                    : 'card-glow-D';

                const ehHistorico = Number(p.data_jogo.slice(0, 4)) < 2023;
                const golsMandante = agruparGolsPorJogador(
                  p.mando === 'Fora' ? p.gols_detalhes?.adversario || [] : p.gols_detalhes?.vasco || []
                );
                const golsVisitante = agruparGolsPorJogador(
                  p.mando === 'Fora' ? p.gols_detalhes?.vasco || [] : p.gols_detalhes?.adversario || []
                );
                const temGolsDetalhes = golsMandante.length > 0 || golsVisitante.length > 0;

                return (
                  <button
                    key={`ultimo-${p.id}`}
                    type="button"
                    onClick={() => setAbaAtiva('checkins')}
                    className={`w-full h-[288px] sm:h-[268px] text-left bg-zinc-900/80 ${glowCls} ${
                      ehHistorico ? 'ticket-vintage' : ''
                    } ${
                      pIdx === 0 ? 'ring-1 ring-[#D4AF37]/30' : ''
                    } border border-zinc-800 border-l-4 ${borderLeftCls} rounded-2xl p-4 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 flex flex-col justify-between gap-2.5 cursor-pointer`}
                  >
                    <div className="w-full">
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs text-zinc-400 mb-2">
                        <span className="flex items-center gap-2 min-w-0 font-medium text-zinc-300">
                          <CompeticaoLogo nome={p.competicao} className="w-5 h-5" />
                          <span className="truncate">{p.competicao}</span>
                          {pIdx === 0 && (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/35 shrink-0">
                              Último
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                          <span className="tabular-nums">{formatarData(p.data_jogo)}</span>
                          <span className={`font-bold px-2 py-0.5 rounded border text-[11px] shrink-0 ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-3.5 sm:px-4 py-3 w-full">
                        {/* Mobile: Escudos + Placar no topo e nomes completos abaixo */}
                        <div className="sm:hidden space-y-1.5">
                          <div className="flex items-center justify-center gap-4">
                            {p.mando === 'Fora' ? (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-8 h-8 object-contain shrink-0" />
                              )
                            ) : (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-8 h-8 object-contain shrink-0" />
                            )}
                            <div className="font-display led-scoreboard flex items-center gap-2 text-2xl font-extrabold tracking-wider shrink-0 tabular-nums">
                              <span className={p.mando === 'Fora' ? 'text-zinc-400' : 'text-white'}>
                                {p.mando === 'Fora' ? p.gols_adversario : p.gols_vasco}
                              </span>
                              <span className="text-zinc-600 text-sm font-normal">×</span>
                              <span className={p.mando === 'Fora' ? 'text-white' : 'text-zinc-400'}>
                                {p.mando === 'Fora' ? p.gols_vasco : p.gols_adversario}
                              </span>
                            </div>
                            {p.mando === 'Fora' ? (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-8 h-8 object-contain shrink-0" />
                            ) : (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-8 h-8 object-contain shrink-0" />
                              )
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-zinc-200">
                            <span className="truncate text-left">
                              {p.mando === 'Fora' ? p.adversario : 'Vasco da Gama'}
                            </span>
                            <span className="truncate text-right">
                              {p.mando === 'Fora' ? 'Vasco da Gama' : p.adversario}
                            </span>
                          </div>
                        </div>

                        {/* Desktop: Horizontal clássico */}
                        <div className="hidden sm:flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 font-bold text-sm text-white">
                            {p.mando === 'Fora' ? (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-7 h-7 object-contain shrink-0" />
                              )
                            ) : (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-7 h-7 object-contain shrink-0" />
                            )}
                            <span className="truncate">
                              {p.mando === 'Fora' ? p.adversario : 'Vasco da Gama'}
                            </span>
                          </div>

                          <div className="font-display led-scoreboard flex items-center gap-2 text-2xl font-extrabold tracking-wider shrink-0 tabular-nums px-2">
                            <span className={p.mando === 'Fora' ? 'text-zinc-400' : 'text-white'}>
                              {p.mando === 'Fora' ? p.gols_adversario : p.gols_vasco}
                            </span>
                            <span className="text-zinc-600 text-sm font-normal">×</span>
                            <span className={p.mando === 'Fora' ? 'text-white' : 'text-zinc-400'}>
                              {p.mando === 'Fora' ? p.gols_vasco : p.gols_adversario}
                            </span>
                          </div>

                          <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1 font-bold text-sm text-zinc-200 text-right">
                            <span className="truncate">
                              {p.mando === 'Fora' ? 'Vasco da Gama' : p.adversario}
                            </span>
                            {p.mando === 'Fora' ? (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-7 h-7 object-contain shrink-0" />
                            ) : (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-7 h-7 object-contain shrink-0" />
                              )
                            )}
                          </div>
                        </div>

                        {temGolsDetalhes && (
                          <>
                            <div className="mt-3 pt-2.5 border-t border-zinc-800/80 grid grid-cols-2 gap-3 text-[11px] text-zinc-400">
                              <div className="space-y-1 text-left min-w-0">
                                {golsMandante.map((g, i) => (
                                  <div key={i} className="flex items-center gap-1.5 truncate">
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="space-y-1 text-right min-w-0">
                                {golsVisitante.map((g, i) => (
                                  <div key={i} className="flex items-center justify-end gap-1.5 truncate">
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <GolsTimeline
                              golsVasco={p.gols_detalhes?.vasco || []}
                              golsAdversario={p.gols_detalhes?.adversario || []}
                            />
                          </>
                        )}
                      </div>
                    </div>

                    <div className="ticket-divider flex items-center justify-between text-xs text-zinc-400 w-full pt-2.5 mt-0.5">
                      <span className="flex items-center gap-1.5 truncate pr-2">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span className="truncate">{p.estadio}</span>
                      </span>
                      {p.valor_ingresso ? (
                        <span className="flex items-center gap-1.5 font-semibold text-zinc-200 tabular-nums shrink-0">
                          <VascoTicketIcon className="w-4 h-4 shrink-0" />
                          {formatarMoeda(p.valor_ingresso)}
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              }}
            />
            </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-zinc-400">
                Nenhum check-in registrado neste recorte.
              </div>
            )}
            </div>
          </section>
        )}

        {/* KPIs Principais (Grid assimétrico, watermarks e barra segmentada) */}
        {abaAtiva === 'estatisticas' && stats && (() => {
          const totalFinalizados = stats.vitorias + stats.empates + stats.derrotas;
          const pctV = totalFinalizados > 0 ? (stats.vitorias / totalFinalizados) * 100 : 0;
          const pctE = totalFinalizados > 0 ? (stats.empates / totalFinalizados) * 100 : 0;
          const pctD = totalFinalizados > 0 ? (stats.derrotas / totalFinalizados) * 100 : 0;
          const formaRecente = [...jogosFinalizados]
            .sort((a, b) => new Date(b.data_jogo).getTime() - new Date(a.data_jogo).getTime())
            .slice(0, 5)
            .reverse();
          return (
            <section
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 sm:gap-4"
            >
              <MagicCard className="lg:col-span-3 card-elevated border rounded-[20px] p-5">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium mb-2.5 relative">
                  <span>Histórico in loco</span>
                  <VascoTicketIcon className="w-5 h-5" />
                </div>
                <div className="font-sans text-3xl sm:text-4xl font-semibold tracking-tight text-white tabular-nums flex items-baseline gap-1.5 leading-none">
                  <span>
                    <CountingNumber value={stats.total_jogos} />
                  </span>
                  <span className="text-sm font-medium text-zinc-400">
                    {stats.total_jogos === 1 ? 'jogo' : 'jogos'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 text-xs tabular-nums relative">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-semibold">{stats.vitorias}V</span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-amber-400 font-semibold">{stats.empates}E</span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-rose-400 font-semibold">{stats.derrotas}D</span>
                  </div>
                  {formaRecente.length > 0 && (
                    <div className="flex items-center gap-1" title="Forma recente (mais antigo → mais recente)">
                      {formaRecente.map((j) => {
                        const cls =
                          j.resultado === 'V'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : j.resultado === 'E'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40';
                        return (
                          <AnimatedTooltip
                            key={`forma-${j.id}`}
                            content={`${j.adversario} (${j.gols_vasco}×${j.gols_adversario})`}
                          >
                            <span
                              className={`w-4 h-4 rounded text-[9px] font-extrabold border flex items-center justify-center ${cls}`}
                            >
                              {j.resultado}
                            </span>
                          </AnimatedTooltip>
                        );
                      })}
                    </div>
                  )}
                </div>
              </MagicCard>

              <MagicCard className="lg:col-span-4 card-elevated card-hero-bento border rounded-[20px] p-5">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium mb-2.5 relative">
                  <span>Aproveitamento</span>
                  <Trophy className="w-4 h-4 text-[#D4AF37]" />
                </div>
                <div className="font-sans text-4xl sm:text-[42px] font-semibold tracking-tight text-[#D4AF37] tabular-nums relative leading-none">
                  <CountingNumber value={stats.aproveitamento_percentual} decimals={1} suffix="%" />
                </div>
                {/* Barra segmentada V/E/D animada */}
                <SegmentedProgressBar
                  className="mt-2.5 h-1.5 relative"
                  segments={[
                    { value: pctV, className: 'bg-emerald-500' },
                    { value: pctE, className: 'bg-amber-400' },
                    { value: pctD, className: 'bg-rose-500' }
                  ]}
                />
                {stats.sequencia_invicta_atual > 0 ? (
                  <div className="mt-2 text-xs text-zinc-400 flex items-center gap-1 relative">
                    <Flame className="w-3.5 h-3.5 text-orange-400" />
                    <span>Invicto há {pluralJogos(stats.sequencia_invicta_atual)}</span>
                  </div>
                ) : stats.ultimo_resultado ? (
                  <div className="mt-2 text-xs text-zinc-400 relative tabular-nums">
                    Último:{' '}
                    <span className="text-zinc-200 font-medium">
                      {stats.ultimo_resultado.resultado === 'V'
                        ? 'Vitória'
                        : stats.ultimo_resultado.resultado === 'E'
                        ? 'Empate'
                        : 'Derrota'}{' '}
                      ({stats.ultimo_resultado.placar})
                    </span>
                  </div>
                ) : null}
              </MagicCard>

              <MagicCard className="lg:col-span-2 card-elevated border rounded-[20px] p-5">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium mb-2.5">
                  <span>Saldo de gols</span>
                  <BolaIcon className="w-4 h-4 text-emerald-400" />
                </div>
                <div
                  className={`font-sans text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums leading-none ${
                    stats.saldo_gols > 0
                      ? 'text-emerald-400'
                      : stats.saldo_gols < 0
                      ? 'text-rose-400'
                      : 'text-white'
                  }`}
                >
                  <CountingNumber value={stats.saldo_gols} showPlus />
                </div>
                <div className="mt-2.5 text-xs text-zinc-400 tabular-nums">
                  {stats.gols_pro} pró • {stats.gols_contra} contra
                </div>
              </MagicCard>

              <MagicCard className="lg:col-span-3 card-elevated border rounded-[20px] p-5">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium mb-2.5 gap-2">
                  <span>Gasto com ingressos</span>
                  <VascoTicketIcon className="w-5 h-5" />
                </div>
                <div className="font-sans text-2xl sm:text-3xl font-semibold tracking-tight text-white truncate tabular-nums leading-none">
                  <CountingNumber
                    value={stats.investimento_total}
                    format={(v) => formatarMoeda(v)}
                  />
                </div>
                <div className="mt-2 text-xs text-zinc-400 tabular-nums">
                  {stats.investimento_total > 0
                    ? `Média de ${formatarMoeda(stats.ticket_medio)}/jogo`
                    : 'Nenhum gasto registrado'}
                </div>
              </MagicCard>
            </section>
          );
        })()}



        {/* Faixa de Micro-KPIs estilo transmissão de TV */}
        {abaAtiva === 'estatisticas' && stats && stats.total_jogos > 0 && (() => {
          const mediaPro = stats.media_gols_pro ?? 0;
          const mediaContra = stats.media_gols_contra ?? 0;
          const somaMedias = mediaPro + mediaContra;
          const pctPro = somaMedias > 0 ? (mediaPro / somaMedias) * 100 : 50;
          return (
            <section className="card-elevated border rounded-[20px] grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-zinc-800/50 overflow-hidden">
              <div className="px-4 py-4 flex flex-col justify-between">
                <div className="text-xs text-zinc-400 font-medium">
                  Média de gols / jogo
                </div>
                <div className="font-sans text-xl font-semibold tracking-tight text-white mt-1.5 tabular-nums leading-none">
                  <CountingNumber value={mediaPro} format={(v) => String(Number(v.toFixed(2)))} />{' '}
                  <span className="text-xs font-normal text-zinc-400">pró</span> •{' '}
                  <span className="text-zinc-300">
                    <CountingNumber value={mediaContra} format={(v) => String(Number(v.toFixed(2)))} />
                  </span>{' '}
                  <span className="text-xs font-normal text-zinc-500">contra</span>
                </div>
                <SegmentedProgressBar
                  className="mt-2.5 h-1"
                  segments={[
                    { value: pctPro, className: 'bg-emerald-500' },
                    { value: 100 - pctPro, className: 'bg-rose-500/80' }
                  ]}
                />
              </div>

              <div className="px-4 py-4 flex flex-col justify-between">
                <div className="text-xs text-zinc-400 font-medium">
                  Clean sheets
                </div>
                <div className="font-sans text-xl font-semibold tracking-tight text-emerald-400 mt-1.5 tabular-nums leading-none">
                  <CountingNumber value={stats.clean_sheets ?? 0} />{' '}
                  <span className="text-xs font-medium">
                    sem sofrer (<CountingNumber value={stats.clean_sheets_pct ?? 0} decimals={1} suffix="%" />)
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-1.5 tabular-nums">
                  <CountingNumber value={stats.jogos_sem_marcar ?? 0} /> sem marcar (
                  <CountingNumber value={stats.jogos_sem_marcar_pct ?? 0} decimals={1} suffix="%" />)
                </div>
              </div>

              <MagicCard className="h-full" spotlightColor="rgba(212, 175, 55, 0.10)">
              <button
                type="button"
                onClick={() =>
                  setJogosModal({
                    titulo: "Gols no Finalzinho (80'+)",
                    subtitulo: `${pluralJogos(jogosApos80.length)} com gol do Vasco após os 35' do 2ºT`,
                    destacarMinuto80: true,
                    ocultarFiltros: true,
                    jogos: jogosApos80
                  })
                }
                className="w-full h-full text-left px-4 py-4 bg-transparent hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 font-medium">
                    Gols no finalzinho
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#D4AF37]/12 text-[#D4AF37] tabular-nums">
                    80&apos;+
                  </span>
                </div>
                <div className="font-sans text-xl font-semibold tracking-tight text-[#D4AF37] mt-1.5 tabular-nums leading-none">
                  <CountingNumber value={stats.gols_apos_80 ?? 0} />{' '}
                  <span className="text-xs font-medium">
                    {(stats.gols_apos_80 ?? 0) === 1 ? 'gol' : 'gols'} após 35&apos; 2ºT
                  </span>
                </div>
                <div className="text-[11px] text-zinc-500 mt-1.5">Ver jogos →</div>
              </button>
              </MagicCard>

              <MagicCard className="h-full" spotlightColor="rgba(16, 185, 129, 0.10)">
              <button
                type="button"
                onClick={() =>
                  setJogosModal({
                    titulo: 'Vitórias de Virada',
                    subtitulo: `${pluralJogos(vitoriasDeVirada.length)} em que o Vasco saiu atrás e virou`,
                    ocultarFiltros: true,
                    jogos: vitoriasDeVirada
                  })
                }
                className="w-full h-full text-left px-4 py-4 bg-transparent hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition cursor-pointer flex flex-col justify-between"
              >
                <div className="text-xs text-zinc-400 font-medium">
                  Vitórias de virada
                </div>
                <div className="font-sans text-xl font-semibold tracking-tight text-emerald-400 mt-1.5 tabular-nums leading-none">
                  <CountingNumber value={vitoriasDeVirada.length} />{' '}
                  {vitoriasDeVirada.length === 1 ? 'jogo' : 'jogos'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1.5">Ver jogos →</div>
              </button>
              </MagicCard>

              <div className="col-span-2 md:col-span-1 px-4 py-4 flex flex-col justify-between">
                <div className="text-xs text-zinc-400 font-medium">
                  Eficiência financeira
                </div>
                {stats.investimento_total > 0 ? (
                  <>
                    <div className="font-sans text-xl font-semibold tracking-tight text-white mt-1.5 tabular-nums leading-none">
                      <CountingNumber value={stats.custo_por_ponto ?? 0} format={(v) => formatarMoeda(v)} />
                      <span className="text-xs font-normal text-zinc-400">/ponto</span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-1.5 tabular-nums">
                      <CountingNumber value={stats.custo_por_gol ?? 0} format={(v) => formatarMoeda(v)} /> por gol visto
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-zinc-500 mt-1">Sem gastos no recorte</div>
                )}
              </div>
            </section>
          );
        })()}



        {/* Desempenho por Estádio */}
        {abaAtiva === 'estatisticas' && stats && Object.keys(stats.por_estadio).length > 0 && (
          <section className="card-elevated border rounded-[20px] p-5">
            <h2 className="text-sm font-medium text-zinc-300 mb-3.5 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D4AF37]" />
              Retrospecto por estádio
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(stats.por_estadio).map(([estadio, dados]) => {
                const aprov = Math.round(((dados.vitorias * 3 + dados.empates) / (dados.jogos * 3)) * 100);
                const jogosEst = jogosFinalizados.filter((p) => p.estadio === estadio);
                const golsProEst = jogosEst.reduce((acc, p) => acc + p.gols_vasco, 0);
                const golsConEst = jogosEst.reduce((acc, p) => acc + p.gols_adversario, 0);
                const ehCasaPrincipal = stats.estadio_mais_visitado?.nome === estadio;
                const borderAprov =
                  aprov > 50
                    ? 'border-l-emerald-500'
                    : aprov === 50
                    ? 'border-l-[#D4AF37]'
                    : 'border-l-rose-500';
                const pctVEst = dados.jogos > 0 ? (dados.vitorias / dados.jogos) * 100 : 0;
                const pctEEst = dados.jogos > 0 ? (dados.empates / dados.jogos) * 100 : 0;
                const pctDEst = dados.jogos > 0 ? (dados.derrotas / dados.jogos) * 100 : 0;
                return (
                  <MagicCard
                    key={estadio}
                    className={`h-full rounded-xl bg-zinc-900/80 border border-zinc-800 border-l-4 ${borderAprov} transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40`}
                  >
                  <button
                    type="button"
                    onClick={() =>
                      setJogosModal({
                        titulo: estadio,
                        subtitulo: `${pluralJogos(dados.jogos)} • ${dados.vitorias}V • ${dados.empates}E • ${dados.derrotas}D • ${aprov}%`,
                        jogos: jogosEst
                      })
                    }
                    className="w-full h-full text-left p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-sm text-white truncate">{estadio}</span>
                          {ehCasaPrincipal && (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30 shrink-0">
                              Casa Principal
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                          {pluralJogos(dados.jogos)} • {dados.vitorias}V • {dados.empates}E • {dados.derrotas}D
                        </div>
                        <div className="text-[11px] text-zinc-500 mt-0.5 tabular-nums">
                          {golsProEst} pró • {golsConEst} contra
                        </div>
                      </div>
                      <span className="font-display text-base font-extrabold text-[#D4AF37] bg-[#D4AF37]/10 px-2.5 py-0.5 rounded-lg tabular-nums shrink-0">
                        <CountingNumber value={aprov} suffix="%" />
                      </span>
                    </div>
                    <div className="space-y-2">
                      {/* Forma recente V/E/D no estádio */}
                      {jogosEst.length > 0 && (
                        <div className="flex items-center gap-1" aria-label="Forma recente no estádio">
                          {[...jogosEst]
                            .sort((a, b) => new Date(a.data_jogo).getTime() - new Date(b.data_jogo).getTime())
                            .slice(-6)
                            .map((j) => {
                              const cls =
                                j.resultado === 'V'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : j.resultado === 'E'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40';
                              return (
                                <AnimatedTooltip
                                  key={`est-forma-${j.id}`}
                                  content={`${formatarData(j.data_jogo)}: vs ${j.adversario} (${j.gols_vasco}×${j.gols_adversario})`}
                                >
                                  <span
                                    className={`w-4 h-4 rounded text-[9px] font-extrabold border flex items-center justify-center ${cls}`}
                                  >
                                    {j.resultado}
                                  </span>
                                </AnimatedTooltip>
                              );
                            })}
                        </div>
                      )}
                      <SegmentedProgressBar
                        className="h-1.5"
                        segments={[
                          { value: pctVEst, className: 'bg-emerald-500' },
                          { value: pctEEst, className: 'bg-amber-400' },
                          { value: pctDEst, className: 'bg-rose-500' }
                        ]}
                      />
                    </div>
                  </button>
                  </MagicCard>
                );
              })}
            </div>
          </section>
        )}

        {/* Recordes Pessoais */}
        {abaAtiva === 'estatisticas' && stats && stats.total_jogos > 0 && (
          <section className="card-elevated border rounded-[20px] p-5">
            <h2 className="text-sm font-medium text-zinc-300 mb-3.5 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#D4AF37]" />
              Recordes pessoais
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <button
                type="button"
                onClick={() => abrirModalSequencia('invicta')}
                className="focus-gold text-left p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/40 transition cursor-pointer"
              >
                <div className="text-[11px] text-zinc-400 uppercase font-medium">Maior Sequência Invicta</div>
                <div className="font-display text-2xl font-extrabold text-white mt-1 tabular-nums leading-none">
                  <CountingNumber value={stats.maior_sequencia_invicta} />{' '}
                  {stats.maior_sequencia_invicta === 1 ? 'jogo' : 'jogos'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                  Atual: <CountingNumber value={stats.sequencia_invicta_atual} />{' '}
                  {stats.sequencia_invicta_atual === 1 ? 'jogo' : 'jogos'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => abrirModalSequencia('vitorias')}
                className="focus-gold text-left p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/40 transition cursor-pointer"
              >
                <div className="text-[11px] text-zinc-400 uppercase font-medium">Maior Sequência de Vitórias</div>
                <div className="font-display text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums leading-none">
                  <CountingNumber value={stats.maior_sequencia_vitorias} />{' '}
                  {stats.maior_sequencia_vitorias === 1 ? 'jogo' : 'jogos'}
                </div>
                <div className="text-[11px] text-zinc-500 mt-1 tabular-nums">
                  Atual: <CountingNumber value={stats.sequencia_vitorias_atual} />{' '}
                  {stats.sequencia_vitorias_atual === 1 ? 'jogo' : 'jogos'}
                </div>
              </button>

              {/* Bento Grid assimétrico em Recordes */}
              {(() => {
                const top10Vitorias = [...jogosFinalizados]
                  .filter((p) => p.gols_vasco > p.gols_adversario)
                  .sort(
                    (a, b) =>
                      b.gols_vasco -
                      b.gols_adversario -
                      (a.gols_vasco - a.gols_adversario) ||
                      b.gols_vasco - a.gols_vasco ||
                      new Date(b.data_jogo).getTime() - new Date(a.data_jogo).getTime()
                  )
                  .slice(0, 10);
                return (
              <button
                type="button"
                disabled={top10Vitorias.length === 0}
                onClick={() =>
                  top10Vitorias.length > 0 &&
                  setJogosModal({
                    titulo: 'Melhores Placares',
                    subtitulo: `Top ${top10Vitorias.length} vitórias mais expressivas`,
                    ocultarFiltros: true,
                    jogos: top10Vitorias
                  })
                }
                className="col-span-2 relative overflow-hidden card-foil card-maior-vitoria p-4 rounded-xl border border-[#D4AF37]/30 flex flex-col justify-between text-left hover:border-[#D4AF37]/60 transition cursor-pointer disabled:cursor-default"
              >
                <div className="w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] text-[#D4AF37] uppercase font-semibold tracking-wider">
                      Melhor placar
                    </div>
                    {top10Vitorias.length > 0 && (
                      <span className="text-[10px] text-zinc-400 font-medium">Top 10 →</span>
                    )}
                  </div>
                  {stats.maior_vitoria ? (() => {
                    const top3 = stats.maiores_vitorias && stats.maiores_vitorias.length > 0
                      ? stats.maiores_vitorias
                      : [stats.maior_vitoria];
                    const principal = top3[0];
                    const secundarias = top3.slice(1, 3);
                    const resolverLogo = (item: { adversario: string; adversario_logo?: string | null }) =>
                      item.adversario_logo ||
                      jogosFinalizados.find((p) => p.adversario === item.adversario && p.adversario_logo)?.adversario_logo;
                    const advLogoMaior = resolverLogo(principal);
                    const [placarV, placarA] = principal.placar
                      .split(/\s*[x×]\s*/i)
                      .map((n) => Number(n));
                    return (
                      <>
                        {advLogoMaior && (
                          <img
                            src={advLogoMaior}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-2 -bottom-2 w-24 h-24 object-contain opacity-[0.10]"
                          />
                        )}
                        <div className="flex items-center gap-2.5 mt-2 relative">
                          <img src={VASCO_LOGO_URL} alt="Vasco" className="w-7 h-7 object-contain shrink-0" />
                          <span className="font-display text-3xl font-semibold text-[#D4AF37] tabular-nums leading-none">
                            {Number.isFinite(placarV) && Number.isFinite(placarA) ? (
                              <>
                                <CountingNumber value={placarV} /> x <CountingNumber value={placarA} />
                              </>
                            ) : (
                              principal.placar
                            )}
                          </span>
                          {advLogoMaior && (
                            <img
                              src={advLogoMaior}
                              alt={principal.adversario}
                              className="w-7 h-7 object-contain shrink-0"
                            />
                          )}
                        </div>
                        <div className="text-xs font-medium text-zinc-300 mt-1.5 truncate relative">
                          vs {principal.adversario}{' '}
                          <span className="text-zinc-400 font-normal tabular-nums">
                            • {formatarData(principal.data_jogo)}
                          </span>
                        </div>

                        {secundarias.length > 0 && (
                          <div className="mt-2.5 pt-2 border-t border-zinc-800/70 grid grid-cols-2 gap-2 relative">
                            {secundarias.map((item, idx) => {
                              const logoSec = resolverLogo(item);
                              return (
                                <div
                                  key={`${item.data_jogo}-${item.adversario}-${idx}`}
                                  className="min-w-0"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {logoSec && (
                                      <img
                                        src={logoSec}
                                        alt={item.adversario}
                                        className="w-4 h-4 object-contain shrink-0"
                                      />
                                    )}
                                    <span className="font-display text-xs font-bold text-[#D4AF37] tabular-nums shrink-0">
                                      {item.placar}
                                    </span>
                                    <span className="text-[11px] text-zinc-300 truncate">
                                      {item.adversario}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-zinc-400 mt-0.5 tabular-nums">
                                    {formatarData(item.data_jogo)}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </>
                    );
                  })() : (
                    <div className="text-sm text-zinc-500 mt-1.5">Sem vitórias ainda</div>
                  )}
                </div>
              </button>
                );
              })()}

              <div className="col-span-2 lg:col-span-1 p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800">
                <div className="text-[11px] text-zinc-400 uppercase font-medium">Casa Mais Frequentada</div>
                {stats.estadio_mais_visitado ? (
                  <>
                    <div className="text-sm font-bold text-white mt-1.5 truncate">
                      {stats.estadio_mais_visitado.nome}
                    </div>
                    <div className="font-display text-lg font-extrabold text-[#D4AF37] mt-0.5 tabular-nums leading-none">
                      <CountingNumber value={stats.estadio_mais_visitado.jogos} />{' '}
                      {stats.estadio_mais_visitado.jogos === 1 ? 'jogo' : 'jogos'}
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-zinc-500 mt-1.5">-</div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Faixa de Adversários com Tooltip de Jogos (abaixo de Recordes Pessoais) */}
        {abaAtiva === 'estatisticas' && partidas.length > 0 && (() => {
          const mapa = new Map<
            string,
            {
              name: string;
              logo?: string | null;
              matches: {
                id: number;
                data: string;
                placar: string;
                resultado: 'V' | 'E' | 'D' | '-';
                estadio: string;
              }[];
            }
          >();
          for (const p of partidas) {
            const atual = mapa.get(p.adversario) ?? {
              name: p.adversario,
              logo: p.adversario_logo,
              matches: []
            };
            if (!atual.logo && p.adversario_logo) atual.logo = p.adversario_logo;
            atual.matches.push({
              id: p.id,
              data: formatarData(p.data_jogo),
              placar:
                p.status_jogo === 'agendado'
                  ? '×'
                  : `${p.gols_vasco}×${p.gols_adversario}`,
              resultado: p.resultado,
              estadio: p.estadio
            });
            mapa.set(p.adversario, atual);
          }
          return (
            <LogosMarquee
              items={Array.from(mapa.values())}
              onSelectItem={(nomeTime) => {
                const jogosTime = jogosFinalizados.filter(
                  (p) => p.adversario.toLowerCase() === nomeTime.toLowerCase()
                );
                const advStat = stats?.ranking_adversarios.find(
                  (a) => a.adversario.toLowerCase() === nomeTime.toLowerCase()
                );
                if (advStat) {
                  abrirModalAdversario(advStat);
                } else {
                  setJogosModal({
                    titulo: `Vasco × ${nomeTime}`,
                    subtitulo: pluralJogos(jogosTime.length),
                    logo: mapa.get(nomeTime)?.logo,
                    jogos: jogosTime
                  });
                }
              }}
            />
          );
        })()}

        {/* Retrospecto por Competição + Mando de Campo | Ranking de Adversários */}
        {abaAtiva === 'estatisticas' && stats && (Object.keys(stats.por_competicao || {}).length > 0 || (stats.ranking_adversarios || []).length > 0) && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <div className="space-y-4">
              {Object.keys(stats.por_competicao || {}).length > 0 && (
                <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                  <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 mb-3 flex items-center gap-2">
                    <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                    <Trophy className="w-4 h-4 text-[#D4AF37]" />
                    Retrospecto por Competição
                  </h2>
                  <div className="space-y-2.5">
                    {Object.entries(stats.por_competicao).map(([comp, dados]) => {
                      const aprov = Math.round(((dados.vitorias * 3 + dados.empates) / (dados.jogos * 3)) * 100);
                      const borderAprov =
                        aprov > 50
                          ? 'border-l-emerald-500'
                          : aprov === 50
                          ? 'border-l-[#D4AF37]'
                          : 'border-l-rose-500';
                      const compLower = comp.toLowerCase();
                      const borderTaca = compLower.includes('copa do brasil')
                        ? 'border-t-2 border-t-[#D4AF37]/80'
                        : compLower.includes('brasileir')
                        ? 'border-t-2 border-t-sky-400/70'
                        : compLower.includes('sul-americana') || compLower.includes('libertadores')
                        ? 'border-t-2 border-t-cyan-400/70'
                        : compLower.includes('carioca')
                        ? 'border-t-2 border-t-purple-400/70'
                        : '';
                      return (
                        <button
                          key={comp}
                          type="button"
                          onClick={() =>
                            setJogosModal({
                              titulo: comp,
                              subtitulo: `${pluralJogos(dados.jogos)} • ${dados.vitorias}V • ${dados.empates}E • ${dados.derrotas}D • ${aprov}%`,
                              jogos: jogosFinalizados.filter((p) => p.competicao === comp)
                            })
                          }
                          className={`relative overflow-hidden w-full text-left p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 border-l-4 ${borderAprov} ${borderTaca} flex items-center justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 cursor-pointer`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CompeticaoLogo nome={comp} className="w-7 h-7" />
                            <div>
                              <div className="font-semibold text-sm text-white">{comp}</div>
                              <div className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                                {pluralJogos(dados.jogos)} • {dados.vitorias}V • {dados.empates}E • {dados.derrotas}D
                              </div>
                            </div>
                          </div>
                          <span className="text-sm font-bold text-[#D4AF37] bg-[#D4AF37]/10 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                            <span className="text-[11px] font-medium text-[#D4AF37]/80 mr-1.5">Aproveitamento</span>
                            <CountingNumber value={aprov} suffix="%" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {stats.por_mando && Object.keys(stats.por_mando).length > 0 && (() => {
                const casa = stats.por_mando['Casa'];
                const fora = stats.por_mando['Fora'];
                const aproCasa = casa ? Math.round(((casa.vitorias * 3 + casa.empates) / (casa.jogos * 3)) * 100) : 0;
                const aproFora = fora ? Math.round(((fora.vitorias * 3 + fora.empates) / (fora.jogos * 3)) * 100) : 0;
                const somaApro = aproCasa + aproFora;
                const splitCasa = somaApro > 0 ? (aproCasa / somaApro) * 100 : 50;
                return (
                <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                  <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 mb-3 flex items-center gap-2">
                    <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                    <MapPin className="w-4 h-4 text-[#D4AF37]" />
                    Mando de Campo
                  </h2>
                  {casa && fora && (
                    <div className="mb-3 bg-zinc-950/60 border border-zinc-800/80 rounded-xl p-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5 tabular-nums">
                        <span className="text-emerald-400">
                          Casa <CountingNumber value={aproCasa} suffix="%" />
                        </span>
                        <span className="text-zinc-500 uppercase text-[9px] tracking-wider">Comparativo</span>
                        <span className="text-rose-400">
                          Fora <CountingNumber value={aproFora} suffix="%" />
                        </span>
                      </div>
                      <SegmentedProgressBar
                        className="h-1.5"
                        segments={[
                          { value: splitCasa, className: 'bg-emerald-500' },
                          { value: 100 - splitCasa, className: 'bg-rose-500/80' }
                        ]}
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {(['Casa', 'Fora', 'Neutro'] as const)
                      .filter((m) => stats.por_mando?.[m])
                      .map((mando) => {
                        const dados = stats.por_mando![mando];
                        const aprov = Math.round(
                          ((dados.vitorias * 3 + dados.empates) / (dados.jogos * 3)) * 100
                        );
                        const pV = dados.jogos > 0 ? (dados.vitorias / dados.jogos) * 100 : 0;
                        const pE = dados.jogos > 0 ? (dados.empates / dados.jogos) * 100 : 0;
                        const pD = dados.jogos > 0 ? (dados.derrotas / dados.jogos) * 100 : 0;
                        return (
                          <div
                            key={mando}
                            className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 flex flex-col justify-between gap-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-xs text-white">{mando}</span>
                              <span className="font-display text-lg font-extrabold text-[#D4AF37] tabular-nums leading-none">
                                <CountingNumber value={aprov} suffix="%" />
                              </span>
                            </div>
                            <div className="text-[11px] text-zinc-400 tabular-nums">
                              {dados.jogos}j • {dados.vitorias}V • {dados.empates}E • {dados.derrotas}D
                            </div>
                            <SegmentedProgressBar
                              className="h-1"
                              segments={[
                                { value: pV, className: 'bg-emerald-500' },
                                { value: pE, className: 'bg-amber-400' },
                                { value: pD, className: 'bg-rose-500' }
                              ]}
                            />
                          </div>
                        );
                      })}
                  </div>
                </div>
                );
              })()}
            </div>

            {(stats.ranking_adversarios || []).length > 0 && (() => {
              const calcAprov = (a: AdversarioStats) =>
                a.jogos > 0 ? Math.round(((a.vitorias * 3 + a.empates) / (a.jogos * 3)) * 100) : 0;

              const ehClassicoCarioca = (nome: string) => {
                const n = nome.toLowerCase();
                return n.includes('flamengo') || n.includes('fluminense') || n.includes('botafogo');
              };

              const classicos = stats.ranking_adversarios.filter((a) => ehClassicoCarioca(a.adversario));
              const classicosResumo = classicos.reduce(
                (acc, a) => ({
                  jogos: acc.jogos + a.jogos,
                  v: acc.v + a.vitorias,
                  e: acc.e + a.empates,
                  d: acc.d + a.derrotas
                }),
                { jogos: 0, v: 0, e: 0, d: 0 }
              );
              const aprovClassicos =
                classicosResumo.jogos > 0
                  ? Math.round(((classicosResumo.v * 3 + classicosResumo.e) / (classicosResumo.jogos * 3)) * 100)
                  : 0;

              const normalizarTexto = (s: string) =>
                s
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '');

              const termoBusca = normalizarTexto(buscaAdversario.trim());
              const listaBase = termoBusca
                ? stats.ranking_adversarios.filter((a) => normalizarTexto(a.adversario).includes(termoBusca))
                : [...stats.ranking_adversarios];
              const limite = termoBusca ? 50 : 15;
              let listaExibida: AdversarioStats[] = [];

              if (abaAdversario === 'enfrentados') {
                listaExibida = listaBase.slice(0, limite);
              } else if (abaAdversario === 'fregueses') {
                const elegiveis = termoBusca ? listaBase : listaBase.filter((a) => a.jogos >= 2);
                const pool = elegiveis.length > 0 ? elegiveis : listaBase;
                listaExibida = pool
                  .filter((a) => termoBusca || a.vitorias > 0)
                  .sort(
                    (a, b) =>
                      b.vitorias - b.derrotas - (a.vitorias - a.derrotas) ||
                      b.vitorias - a.vitorias ||
                      calcAprov(b) - calcAprov(a) ||
                      b.gols_pro - b.gols_contra - (a.gols_pro - a.gols_contra)
                  )
                  .slice(0, limite);
              } else {
                listaExibida = listaBase
                  .filter((a) => termoBusca || a.derrotas > 0)
                  .sort(
                    (a, b) =>
                      b.derrotas - a.derrotas ||
                      calcAprov(a) - calcAprov(b) ||
                      a.gols_pro - a.gols_contra - (b.gols_pro - b.gols_contra)
                  )
                  .slice(0, limite);
              }

              const maxJogos = Math.max(...stats.ranking_adversarios.map((a) => a.jogos), 1);

              const renderLinhaAdv = (adv: AdversarioStats, idx: number, mostrarPodio: boolean) => {
                const aprov = calcAprov(adv);
                const pctBar = Math.round((adv.jogos / maxJogos) * 100);
                const pctV = adv.jogos > 0 ? (adv.vitorias / adv.jogos) * 100 : 0;
                const pctE = adv.jogos > 0 ? (adv.empates / adv.jogos) * 100 : 0;
                const pctD = adv.jogos > 0 ? (adv.derrotas / adv.jogos) * 100 : 0;

                const cardCls = mostrarPodio
                  ? idx === 0
                    ? 'border-[#D4AF37]/50 bg-[#D4AF37]/[0.04]'
                    : idx === 1
                    ? 'border-zinc-500/40'
                    : idx === 2
                    ? 'border-amber-700/40'
                    : 'border-white/10'
                  : 'border-white/10';

                const rankBadge = mostrarPodio
                  ? idx === 0
                    ? 'bg-[#D4AF37] text-black'
                    : idx === 1
                    ? 'bg-zinc-300 text-black'
                    : idx === 2
                    ? 'bg-amber-700 text-white'
                    : 'bg-zinc-800 text-zinc-400'
                  : 'bg-zinc-800 text-zinc-400';

                const corAprovTexto =
                  aprov > 50
                    ? 'text-emerald-400'
                    : aprov === 50
                    ? 'text-amber-300/90'
                    : 'text-rose-400/80';

                return (
                  <button
                    key={adv.adversario}
                    type="button"
                    onClick={() => abrirModalAdversario(adv)}
                    title={`Ver jogos contra ${adv.adversario}`}
                    className={`w-full text-left relative overflow-hidden p-3 rounded-xl bg-zinc-900/80 border flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 cursor-pointer ${cardCls}`}
                  >
                    <div
                      aria-hidden="true"
                      style={{ width: `${pctBar}%` }}
                      className="absolute inset-y-0 left-0 bg-white/[0.03] pointer-events-none"
                    />
                    <div className="flex items-center gap-2.5 min-w-0 flex-1 relative">
                      <span
                        className={`text-[11px] font-extrabold w-5 h-5 rounded-md flex items-center justify-center shrink-0 tabular-nums ${rankBadge}`}
                      >
                        {idx + 1}
                      </span>
                      {adv.adversario_logo && (
                        <img
                          src={adv.adversario_logo}
                          alt={adv.adversario}
                          className="w-7 h-7 object-contain shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 max-w-[230px]">
                        <div className="font-semibold text-sm text-white truncate">{adv.adversario}</div>
                        <div className="text-xs text-zinc-400 tabular-nums">
                          {adv.vitorias}V • {adv.empates}E • {adv.derrotas}D • Gols: {adv.gols_pro}x{adv.gols_contra}
                        </div>
                        <SegmentedProgressBar
                          className="mt-1.5 h-1"
                          segments={[
                            { value: pctV, className: 'bg-emerald-500' },
                            { value: pctE, className: 'bg-amber-400' },
                            { value: pctD, className: 'bg-rose-500/80' }
                          ]}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-bold bg-zinc-800/90 border border-zinc-700/70 text-zinc-200 px-2.5 py-1 rounded-lg shrink-0 tabular-nums relative">
                      {pluralJogos(adv.jogos)} •{' '}
                      <span className={corAprovTexto}>
                        <CountingNumber value={aprov} suffix="%" />
                      </span>
                    </span>
                  </button>
                );
              };

              const classicosLista = listaExibida.filter((a) => ehClassicoCarioca(a.adversario));
              const outrosLista = listaExibida.filter((a) => !ehClassicoCarioca(a.adversario));

              return (
                <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
                      <Swords className="w-4 h-4 text-[#D4AF37]" />
                      Retrospecto por Adversário
                    </h2>
                    {stats.maior_fregues && (
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 tabular-nums">
                        Maior Freguês: {stats.maior_fregues.adversario} ({stats.maior_fregues.vitorias}V •{' '}
                        {stats.maior_fregues.aproveitamento}%)
                      </span>
                    )}
                  </div>

                  {/* Seletor segmentado de ordenação + Busca por time */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <AnimatedTabs
                      layoutId="tabs-adversario"
                      value={abaAdversario}
                      onChange={setAbaAdversario}
                      buttonClassName="!px-2.5 !py-1 text-[11px]"
                      items={[
                        {
                          value: 'fregueses',
                          label: 'Maiores Fregueses',
                          activeClassName: temaCamisa === 'branca' ? 'text-[#141417]' : 'text-emerald-300',
                          pillClassName: 'bg-emerald-500/20 border border-emerald-500/30'
                        },
                        {
                          value: 'enfrentados',
                          label: 'Mais Enfrentados',
                          activeClassName: 'text-black',
                          pillClassName: 'bg-[#D4AF37]'
                        },
                        {
                          value: 'algozes',
                          label: 'Algozes',
                          activeClassName: temaCamisa === 'branca' ? 'text-[#141417]' : 'text-rose-300',
                          pillClassName: 'bg-rose-500/20 border border-rose-500/30'
                        }
                      ]}
                    />

                    <div className="relative flex-1 min-w-[140px] max-w-[200px]">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Buscar time..."
                        value={buscaAdversario}
                        onChange={(e) => setBuscaAdversario(e.target.value)}
                        className="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl pl-8 pr-7 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
                      />
                      {buscaAdversario && (
                        <button
                          type="button"
                          onClick={() => setBuscaAdversario('')}
                          aria-label="Limpar busca"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
                    {abaAdversario === 'enfrentados' ? (
                      <>
                        {classicosLista.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-zinc-400 px-1 pt-0.5">
                              <span className="font-semibold uppercase tracking-wider text-zinc-500">
                                Clássicos Cariocas
                              </span>
                              <span className="tabular-nums font-medium text-zinc-300">
                                {pluralJogos(classicosResumo.jogos)} • {classicosResumo.v}V {classicosResumo.e}E{' '}
                                {classicosResumo.d}D •{' '}
                                <span className="text-[#D4AF37] font-bold">{aprovClassicos}%</span>
                              </span>
                            </div>
                            {classicosLista.map((adv, idx) => renderLinhaAdv(adv, idx, false))}
                          </div>
                        )}

                        {outrosLista.length > 0 && (
                          <div className="space-y-2 pt-1">
                            {classicosLista.length > 0 && (
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 px-1 pt-1">
                                Interestaduais / Outros
                              </div>
                            )}
                            {outrosLista.map((adv, idx) => renderLinhaAdv(adv, idx, false))}
                          </div>
                        )}
                      </>
                    ) : listaExibida.length > 0 ? (
                      listaExibida.map((adv, idx) =>
                        renderLinhaAdv(adv, idx, abaAdversario === 'fregueses')
                      )
                    ) : (
                      <p className="text-xs text-zinc-500 py-4 text-center">
                        Nenhum adversário encontrado neste critério.
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}
          </section>
        )}

        {/* Elenco em Campo (Grid 2x2, Top 5 com Ver todos, barra sutil e média/jogo) */}
        {abaAtiva === 'estatisticas' &&
          stats &&
          ((stats.jogadores_mais_vistos || []).length > 0 ||
            (stats.artilheiros_vasco || []).length > 0 ||
            (stats.assistencias_vasco || []).length > 0 ||
            (stats.participacoes_gols || []).length > 0) && (() => {
            const configs = [
              {
                key: 'vistos',
                titulo: 'Jogadores Mais Vistos',
                icone: <Users className="w-4 h-4 text-[#D4AF37]" />,
                lista: stats.jogadores_mais_vistos || [],
                valorFn: (i: JogadorStat) => i.jogos || 0,
                badgeFn: (i: JogadorStat) => `${i.jogos || 0}j`,
                subFn: (i: JogadorStat) => {
                  const tit = i.titulares || 0;
                  const res = i.reservas || 0;
                  if (tit === 0 && res === 0) return '';
                  return `${tit} tit • ${res} res`;
                },
                destaqueCls: 'border-[#D4AF37]/40 bg-[#D4AF37]/[0.04]',
                corNum: 'text-[#D4AF37]',
                corBadge: 'text-zinc-200 bg-zinc-800',
                vazio: 'Nenhum jogador registrado.'
              },
              {
                key: 'artilheiros',
                titulo: 'Artilheiros',
                icone: <BolaIcon className="w-4 h-4 text-[#D4AF37]" />,
                lista: stats.artilheiros_vasco || [],
                valorFn: (i: JogadorStat) => i.gols || 0,
                badgeFn: (i: JogadorStat) => `${i.gols || 0} ${(i.gols || 0) === 1 ? 'gol' : 'gols'}`,
                subFn: (i: JogadorStat) =>
                  i.media_por_jogo ? `${i.media_por_jogo.toFixed(2)}/jogo` : '',
                destaqueCls: 'border-emerald-500/40 bg-emerald-500/[0.04]',
                corNum: 'text-emerald-400',
                corBadge: 'text-emerald-400 bg-emerald-500/10',
                vazio: 'Nenhum gol do Vasco registrado nos jogos presentes.'
              },
              {
                key: 'assistentes',
                titulo: 'Assistentes',
                icone: <ChuteiraIcon className="w-4 h-4 text-[#D4AF37]" />,
                lista: stats.assistencias_vasco || [],
                valorFn: (i: JogadorStat) => i.assistencias || 0,
                badgeFn: (i: JogadorStat) =>
                  `${i.assistencias || 0} ${(i.assistencias || 0) === 1 ? 'ast' : 'asts'}`,
                subFn: (i: JogadorStat) =>
                  i.media_por_jogo ? `${i.media_por_jogo.toFixed(2)}/jogo` : '',
                destaqueCls: 'border-[#D4AF37]/40 bg-[#D4AF37]/[0.04]',
                corNum: 'text-[#D4AF37]',
                corBadge: 'text-[#D4AF37] bg-[#D4AF37]/10',
                vazio: 'Nenhuma assistência informada pela fonte nos jogos presentes.'
              },
              {
                key: 'ga',
                titulo: 'Maior G+A',
                icone: <Flame className="w-4 h-4 text-[#D4AF37]" />,
                lista: stats.participacoes_gols || [],
                valorFn: (i: JogadorStat) => i.total || 0,
                badgeFn: (i: JogadorStat) => `${i.total || 0} G+A`,
                subFn: (i: JogadorStat) =>
                  `${i.gols || 0}G+${i.assistencias || 0}A${
                    i.media_por_jogo ? ` • ${i.media_por_jogo.toFixed(2)}/j` : ''
                  }`,
                destaqueCls: 'border-[#D4AF37]/40 bg-[#D4AF37]/[0.04]',
                corNum: 'text-[#D4AF37]',
                corBadge: 'text-white bg-zinc-800',
                vazio: 'Nenhuma participação em gols registrada.'
              }
            ];

            return (
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {configs.map((cfg) => {
                  const visiveis = cfg.lista.slice(0, 15);
                  const maxVal = Math.max(...cfg.lista.map(cfg.valorFn), 1);

                  return (
                    <div
                      key={cfg.key}
                      className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                            <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                            {cfg.icone}
                            {cfg.titulo}
                          </h2>
                        </div>

                        {visiveis.length > 0 ? (
                          <div className="space-y-2 max-h-[316px] overflow-y-auto pr-1">
                            {visiveis.map((item, idx) => {
                              const pct = Math.round((cfg.valorFn(item) / maxVal) * 100);
                              const sub = cfg.subFn(item);
                              const ehArtilheiro = cfg.key === 'artilheiros';
                              const idsSet = item.partida_ids ? new Set(item.partida_ids) : null;
                              const jogosJogador = idsSet
                                ? jogosFinalizados.filter((p) => idsSet.has(p.id))
                                : ehArtilheiro
                                ? jogosFinalizados.filter((p) =>
                                    (p.gols_detalhes?.vasco || []).some(
                                      (g) =>
                                        !g.jogador.includes('(GC)') &&
                                        g.jogador.replace(' (P)', '').trim() === item.jogador
                                    )
                                  )
                                : [];
                              const podeClicar = jogosJogador.length > 0;
                              const abrirJogador = () => {
                                if (!podeClicar) return;
                                const subtituloModal =
                                  cfg.key === 'artilheiros'
                                    ? `${item.gols || 0} ${(item.gols || 0) === 1 ? 'gol' : 'gols'} em ${pluralJogos(jogosJogador.length)}`
                                    : cfg.key === 'assistentes'
                                    ? `${item.assistencias || 0} ${(item.assistencias || 0) === 1 ? 'assistência' : 'assistências'} em ${pluralJogos(jogosJogador.length)}`
                                    : cfg.key === 'ga'
                                    ? `${item.total || 0} G+A em ${pluralJogos(jogosJogador.length)}`
                                    : `${pluralJogos(jogosJogador.length)}${item.aproveitamento !== undefined ? ` • ${item.aproveitamento}% aprov.` : ''}`;
                                setJogosModal({
                                  titulo: ehArtilheiro ? `Gols de ${item.jogador}` : item.jogador,
                                  subtitulo: subtituloModal,
                                  logo: item.foto,
                                  destacarJogador: ehArtilheiro ? item.jogador : undefined,
                                  jogos: jogosJogador
                                });
                              };
                              const rankCls =
                                idx === 0
                                  ? 'text-[#D4AF37]'
                                  : idx === 1
                                  ? 'text-zinc-200'
                                  : idx === 2
                                  ? 'text-amber-600'
                                  : 'text-zinc-500';
                              const aprovJ = item.aproveitamento;
                              const aprovJCls =
                                aprovJ === undefined
                                  ? ''
                                  : aprovJ > 50
                                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
                                  : aprovJ === 50
                                  ? 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/30'
                                  : 'text-rose-400 bg-rose-500/10 border-rose-500/30';

                              return (
                                <div
                                  key={item.jogador}
                                  onClick={podeClicar ? abrirJogador : undefined}
                                  role={podeClicar ? 'button' : undefined}
                                  tabIndex={podeClicar ? 0 : undefined}
                                  onKeyDown={
                                    podeClicar
                                      ? (e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            abrirJogador();
                                          }
                                        }
                                      : undefined
                                  }
                                  title={podeClicar ? `Ver jogos de ${item.jogador}` : undefined}
                                  className={`relative overflow-hidden px-3 py-2 rounded-xl bg-zinc-900/80 border flex items-center justify-between gap-2 text-xs ${
                                    idx === 0
                                      ? `card-foil ${cfg.destaqueCls} border-l-4 ${
                                          cfg.key === 'artilheiros' ? 'border-l-emerald-500' : 'border-l-[#D4AF37]'
                                        }`
                                      : 'border-zinc-800'
                                  } ${
                                    podeClicar
                                      ? 'hover:border-amber-500/40 transition cursor-pointer'
                                      : ''
                                  }`}
                                >
                                  <div
                                    aria-hidden="true"
                                    style={{ width: `${pct}%` }}
                                    className="absolute inset-y-0 left-0 bg-white/[0.03] pointer-events-none"
                                  />
                                  <div className="flex items-center gap-2 min-w-0 relative">
                                    <span
                                      className={`font-display text-base font-extrabold w-4 text-center shrink-0 tabular-nums ${rankCls}`}
                                    >
                                      {idx + 1}
                                    </span>
                                    <JogadorAvatar nome={item.jogador} foto={item.foto} />
                                    <div className="min-w-0">
                                      <div className="text-white font-medium truncate">{item.jogador}</div>
                                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                        {item.posicao && (
                                          <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded bg-zinc-800 text-zinc-400 border border-zinc-700/70">
                                            {item.posicao}
                                          </span>
                                        )}
                                        {sub && (
                                          <span className="text-[10px] text-zinc-400 tabular-nums truncate">
                                            {sub}
                                          </span>
                                        )}
                                        {cfg.key === 'vistos' && aprovJ !== undefined && (
                                          <span
                                            title="Aproveitamento do Vasco com este jogador em campo"
                                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded border tabular-nums ${aprovJCls}`}
                                          >
                                            {aprovJ}% aprov.
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`font-display text-sm font-extrabold px-2 py-0.5 rounded-md tabular-nums shrink-0 relative ${cfg.corBadge}`}
                                  >
                                    {cfg.badgeFn(item)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-zinc-500">{cfg.vazio}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            );
          })()}

        {/* Retrospecto Mensal (Heatmap Anual) */}
        {abaAtiva === 'estatisticas' && stats && (stats.heatmap_presenca || []).length > 0 && (() => {
          const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
          const porMes: Record<number, HeatmapItem[]> = {};
          for (const item of stats.heatmap_presenca || []) {
            const mesIdx = Number(item.data_jogo.split('-')[1]) - 1;
            if (!porMes[mesIdx]) porMes[mesIdx] = [];
            porMes[mesIdx].push(item);
          }

          return (
            <section className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                  <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                  <Calendar className="w-4 h-4 text-[#D4AF37]" />
                  Retrospecto Mensal {filtroAno ? `(${filtroAno})` : ''}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-zinc-800 border border-zinc-700 inline-block" /> 0 jogos
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Vitória
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> Empate
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Derrota
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
                {meses.map((nomeMes, idx) => {
                  const jogosMes = porMes[idx] || [];
                  const temJogos = jogosMes.length > 0;
                  const abrirMes = () => {
                    if (!temJogos) return;
                    setJogosModal({
                      titulo: `Jogos em ${nomeMes}${filtroAno ? `/${filtroAno}` : ''}`,
                      subtitulo: pluralJogos(jogosMes.length),
                      jogos: jogosFinalizados.filter(
                        (p) => Number(p.data_jogo.split('-')[1]) - 1 === idx
                      )
                    });
                  };

                  const qtdV = jogosMes.filter((j) => j.resultado === 'V').length;
                  const qtdE = jogosMes.filter((j) => j.resultado === 'E').length;
                  const qtdD = jogosMes.filter((j) => j.resultado === 'D').length;
                  const pMesV = jogosMes.length > 0 ? (qtdV / jogosMes.length) * 100 : 0;
                  const pMesE = jogosMes.length > 0 ? (qtdE / jogosMes.length) * 100 : 0;
                  const pMesD = jogosMes.length > 0 ? (qtdD / jogosMes.length) * 100 : 0;

                  return (
                    <button
                      key={nomeMes}
                      type="button"
                      disabled={!temJogos}
                      onClick={abrirMes}
                      title={temJogos ? `Ver ${pluralJogos(jogosMes.length)} em ${nomeMes}` : `${nomeMes}: 0 jogos`}
                      className={`bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-2 flex flex-col items-center justify-between gap-2 min-h-[74px] transition ${
                        temJogos
                          ? 'hover:border-amber-500/50 hover:bg-zinc-900 cursor-pointer'
                          : 'opacity-70 cursor-default'
                      }`}
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        {nomeMes}
                      </span>
                      <div className="flex flex-wrap justify-center gap-1">
                        {jogosMes.length === 0 ? (
                          <span className="w-3 h-3 rounded-sm bg-zinc-800/50 border border-zinc-800" />
                        ) : (
                          jogosMes.map((j, jIdx) => {
                            const cor =
                              j.resultado === 'V'
                                ? 'bg-emerald-500 border-emerald-400/60'
                                : j.resultado === 'E'
                                ? 'bg-amber-400 border-amber-300/60'
                                : 'bg-rose-500 border-rose-400/60';
                            return (
                              <span
                                key={`${j.data_jogo}-${jIdx}`}
                                className="relative group/sq inline-flex"
                              >
                                <span className={`w-3.5 h-3.5 rounded-sm border ${cor}`} />
                                <span className="pointer-events-none opacity-0 group-hover/sq:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 w-44 bg-zinc-950 border border-zinc-700 rounded-xl p-2 shadow-2xl text-left">
                                  <span className="block text-[10px] text-zinc-400 tabular-nums">
                                    {formatarData(j.data_jogo)}
                                  </span>
                                  <span className="block text-[11px] font-bold text-white truncate mt-0.5">
                                    Vasco {j.placar} {j.adversario}
                                  </span>
                                  <span className="block text-[10px] text-zinc-500 truncate">
                                    {j.estadio}
                                  </span>
                                </span>
                              </span>
                            );
                          })
                        )}
                      </div>
                      {temJogos && (
                        <SegmentedProgressBar
                          className="h-1"
                          segments={[
                            { value: pMesV, className: 'bg-emerald-500' },
                            { value: pMesE, className: 'bg-amber-400' },
                            { value: pMesD, className: 'bg-rose-500' }
                          ]}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Placar Mais Comum (#15) + Ingresso Mais Caro & Barato (#17) */}
        {abaAtiva === 'estatisticas' && jogosFinalizados.length > 0 && (() => {
          const mapaPlacares = new Map<string, Partida[]>();
          for (const p of jogosFinalizados) {
            const chave = `${p.gols_vasco}×${p.gols_adversario}`;
            const lista = mapaPlacares.get(chave) || [];
            lista.push(p);
            mapaPlacares.set(chave, lista);
          }
          const topPlacares = Array.from(mapaPlacares.entries())
            .sort((a, b) => b[1].length - a[1].length)
            .slice(0, 6);

          const jogosPagos = jogosFinalizados.filter((p) => p.valor_ingresso > 0);
          const maisCaro = jogosPagos.length > 0
            ? [...jogosPagos].sort((a, b) => b.valor_ingresso - a.valor_ingresso)[0]
            : null;
          const maisBarato = jogosPagos.length > 0
            ? [...jogosPagos].sort((a, b) => a.valor_ingresso - b.valor_ingresso)[0]
            : null;

          return (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 mb-3 flex items-center gap-2">
                  <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                  <Trophy className="w-4 h-4 text-[#D4AF37]" />
                  Placar Mais Comum
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {topPlacares.map(([placar, lista]) => {
                    const [gv, ga] = placar.split('×').map(Number);
                    const cor =
                      gv > ga
                        ? 'border-l-emerald-500 text-emerald-400'
                        : gv === ga
                        ? 'border-l-[#D4AF37] text-[#D4AF37]'
                        : 'border-l-rose-500 text-rose-400';
                    return (
                      <button
                        key={placar}
                        type="button"
                        onClick={() =>
                          setJogosModal({
                            titulo: `Placar ${placar} (Vasco)`,
                            subtitulo: `${pluralJogos(lista.length)} com este placar`,
                            ocultarFiltros: true,
                            jogos: lista
                          })
                        }
                        className={`text-left p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 border-l-4 ${cor.split(' ')[0]} hover:border-amber-500/40 transition cursor-pointer flex items-center justify-between gap-2`}
                      >
                        <span className={`font-display text-2xl font-extrabold tabular-nums leading-none ${cor.split(' ')[1]}`}>
                          {placar}
                        </span>
                        <span className="text-[11px] font-semibold text-zinc-400 tabular-nums">
                          {lista.length}×
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="card-elevated border rounded-[20px] p-5">
                <h2 className="text-sm font-medium text-zinc-300 mb-3.5 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#D4AF37]" />
                  Valores de ingresso
                </h2>
                {jogosPagos.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {maisCaro && (
                      <button
                        type="button"
                        onClick={() => {
                          const top10Caros = [...jogosPagos]
                            .sort((a, b) => b.valor_ingresso - a.valor_ingresso)
                            .slice(0, 10);
                          setJogosModal({
                            titulo: 'Ingressos Mais Caros',
                            subtitulo: `Top ${top10Caros.length} jogos por valor de ingresso`,
                            ocultarFiltros: true,
                            jogos: top10Caros
                          });
                        }}
                        className="text-left p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 border-l-4 border-l-rose-500 hover:border-amber-500/40 transition cursor-pointer"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                          Mais Caro
                        </div>
                        <div className="font-display text-2xl font-extrabold text-rose-400 mt-1 tabular-nums leading-none">
                          <CountingNumber value={maisCaro.valor_ingresso} format={(v) => formatarMoeda(v)} />
                        </div>
                        <div className="text-xs text-zinc-300 mt-1.5 truncate">
                          vs {maisCaro.adversario} ({maisCaro.gols_vasco}×{maisCaro.gols_adversario})
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">
                          {formatarData(maisCaro.data_jogo)} • {maisCaro.estadio}
                        </div>
                      </button>
                    )}
                    {maisBarato && (
                      <button
                        type="button"
                        onClick={() => {
                          const top10Baratos = [...jogosPagos]
                            .sort((a, b) => a.valor_ingresso - b.valor_ingresso)
                            .slice(0, 10);
                          setJogosModal({
                            titulo: 'Ingressos Mais Baratos',
                            subtitulo: `Top ${top10Baratos.length} jogos mais acessíveis`,
                            ocultarFiltros: true,
                            jogos: top10Baratos
                          });
                        }}
                        className="text-left p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 border-l-4 border-l-emerald-500 hover:border-amber-500/40 transition cursor-pointer"
                      >
                        <div className="text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
                          Mais Barato
                        </div>
                        <div className="font-display text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums leading-none">
                          <CountingNumber value={maisBarato.valor_ingresso} format={(v) => formatarMoeda(v)} />
                        </div>
                        <div className="text-xs text-zinc-300 mt-1.5 truncate">
                          vs {maisBarato.adversario} ({maisBarato.gols_vasco}×{maisBarato.gols_adversario})
                        </div>
                        <div className="text-[11px] text-zinc-500 truncate">
                          {formatarData(maisBarato.data_jogo)} • {maisBarato.estadio}
                        </div>
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500">Nenhum ingresso pago registrado neste recorte.</p>
                )}
              </div>
            </section>
          );
        })()}

        {/* Evolução por Temporada (#12) + Comparar 2 Anos (#20) */}
        {abaAtiva === 'estatisticas' && jogosFinalizados.length > 0 && (() => {
          const porAnoMap = new Map<string, Partida[]>();
          for (const p of jogosFinalizados) {
            const ano = p.data_jogo.slice(0, 4);
            const lista = porAnoMap.get(ano) || [];
            lista.push(p);
            porAnoMap.set(ano, lista);
          }
          const anosDisp = Array.from(porAnoMap.keys()).sort();
          if (anosDisp.length === 0) return null;

          const resumoAno = (ano: string) => {
            const lista = porAnoMap.get(ano) || [];
            const v = lista.filter((p) => p.resultado === 'V').length;
            const e = lista.filter((p) => p.resultado === 'E').length;
            const d = lista.filter((p) => p.resultado === 'D').length;
            const aprov = lista.length > 0 ? Math.round(((v * 3 + e) / (lista.length * 3)) * 100) : 0;
            const gasto = lista.reduce((acc, p) => acc + (p.custo_total || 0), 0);
            const gp = lista.reduce((acc, p) => acc + p.gols_vasco, 0);
            const gc = lista.reduce((acc, p) => acc + p.gols_adversario, 0);
            const saldo = gp - gc;
            const mediaGp = lista.length > 0 ? gp / lista.length : 0;
            const ticketMedio = lista.length > 0 ? gasto / lista.length : 0;
            const custoPorVitoria = v > 0 ? gasto / v : 0;
            const cleanSheets = lista.filter((p) => p.gols_adversario === 0).length;
            const cleanSheetsPct =
              lista.length > 0 ? Math.round((cleanSheets / lista.length) * 100) : 0;

            const ordenados = [...lista].sort(
              (a, b) => new Date(a.data_jogo).getTime() - new Date(b.data_jogo).getTime()
            );
            let maiorInvicta = 0;
            let seqAtual = 0;
            for (const item of ordenados) {
              if (item.resultado !== 'D') {
                seqAtual += 1;
                if (seqAtual > maiorInvicta) maiorInvicta = seqAtual;
              } else {
                seqAtual = 0;
              }
            }

            const vitoriasLista = lista.filter((p) => p.resultado === 'V');
            const maiorVitoria =
              vitoriasLista.length > 0
                ? vitoriasLista.reduce((best, cur) => {
                    const diffBest = best.gols_vasco - best.gols_adversario;
                    const diffCur = cur.gols_vasco - cur.gols_adversario;
                    if (diffCur !== diffBest) return diffCur > diffBest ? cur : best;
                    return cur.gols_vasco > best.gols_vasco ? cur : best;
                  })
                : null;

            const derrotasLista = lista.filter((p) => p.resultado === 'D');
            const piorDerrota =
              derrotasLista.length > 0
                ? derrotasLista.reduce((worst, cur) => {
                    const diffWorst = worst.gols_adversario - worst.gols_vasco;
                    const diffCur = cur.gols_adversario - cur.gols_vasco;
                    if (diffCur !== diffWorst) return diffCur > diffWorst ? cur : worst;
                    return cur.gols_adversario > worst.gols_adversario ? cur : worst;
                  })
                : null;

            return {
              ano,
              jogos: lista.length,
              v,
              e,
              d,
              aprov,
              gasto,
              gp,
              gc,
              saldo,
              mediaGp,
              ticketMedio,
              custoPorVitoria,
              cleanSheets,
              cleanSheetsPct,
              maiorInvicta,
              maiorVitoria,
              piorDerrota,
              lista
            };
          };

          const selA = anosDisp.includes(compararAnoA) ? compararAnoA : anosDisp[0];
          const selB = anosDisp.includes(compararAnoB)
            ? compararAnoB
            : anosDisp[anosDisp.length - 1];
          const dadosA = resumoAno(selA);
          const dadosB = resumoAno(selB);

          return (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 mb-3 flex items-center gap-2">
                  <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                  <Calendar className="w-4 h-4 text-[#D4AF37]" />
                  Evolução por Temporada
                </h2>
                <div className="space-y-2.5">
                  {anosDisp.map((ano) => {
                    const r = resumoAno(ano);
                    const barCor =
                      r.aprov > 50 ? 'bg-emerald-500' : r.aprov === 50 ? 'bg-[#D4AF37]' : 'bg-rose-500';
                    return (
                      <button
                        key={ano}
                        type="button"
                        onClick={() =>
                          setJogosModal({
                            titulo: `Temporada ${ano}`,
                            subtitulo: `${pluralJogos(r.jogos)} • ${r.v}V • ${r.e}E • ${r.d}D • ${r.aprov}%`,
                            jogos: r.lista
                          })
                        }
                        className="w-full text-left p-3 rounded-xl bg-zinc-900/80 border border-zinc-800 hover:border-amber-500/40 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span className="font-display text-base font-extrabold text-white tabular-nums">
                            {ano}
                          </span>
                          <span className="text-zinc-400 tabular-nums">
                            {pluralJogos(r.jogos)} • {r.v}V {r.e}E {r.d}D
                          </span>
                          <span className="font-display text-base font-extrabold text-[#D4AF37] tabular-nums">
                            {r.aprov}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                          <div style={{ width: `${r.aprov}%` }} className={`h-full ${barCor}`} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {anosDisp.length >= 2 && (
                <div className="card-elevated border border-zinc-800/90 rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                      <span className="w-0.5 h-4 bg-[#D4AF37] rounded-full shrink-0" />
                      <Swords className="w-4 h-4 text-[#D4AF37]" />
                      Comparar Temporadas
                    </h2>
                    <div className="flex items-center gap-1.5 text-xs">
                      <select
                        value={selA}
                        onChange={(e) => setCompararAnoA(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-white"
                      >
                        {anosDisp.map((a) => (
                          <option key={`ca-${a}`} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        title="Inverter temporadas"
                        aria-label="Inverter temporadas"
                        onClick={() => {
                          setCompararAnoA(selB);
                          setCompararAnoB(selA);
                        }}
                        className="focus-gold p-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-[#D4AF37]/50 text-zinc-400 hover:text-[#D4AF37] transition cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                      <select
                        value={selB}
                        onChange={(e) => setCompararAnoB(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-white"
                      >
                        {anosDisp.map((a) => (
                          <option key={`cb-${a}`} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[dadosA, dadosB].map((d, idx) => {
                      const outro = idx === 0 ? dadosB : dadosA;
                      const ehVencedor = d.aprov > outro.aprov;
                      const diffAprov = d.aprov - outro.aprov;
                      return (
                        <div
                          key={`cmp-${d.ano}-${idx}`}
                          className={`relative overflow-hidden p-3.5 rounded-xl bg-zinc-900/80 border space-y-2 ${
                            ehVencedor ? 'border-[#D4AF37]/40' : 'border-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-display text-xl font-extrabold text-white tabular-nums">
                                {d.ano}
                              </span>
                              {ehVencedor && (
                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30 shrink-0">
                                  Melhor
                                </span>
                              )}
                            </div>
                            <div className="flex items-baseline gap-1.5 shrink-0">
                              {diffAprov !== 0 && (
                                <span
                                  className={`text-[10px] font-bold tabular-nums ${
                                    diffAprov > 0 ? 'text-emerald-400' : 'text-rose-400'
                                  }`}
                                >
                                  {diffAprov > 0 ? `+${diffAprov}%` : `${diffAprov}%`}
                                </span>
                              )}
                              <span className="font-display text-xl font-extrabold text-[#D4AF37] tabular-nums">
                                {d.aprov}%
                              </span>
                            </div>
                          </div>

                          <div className="text-xs text-zinc-400 tabular-nums">
                            {pluralJogos(d.jogos)} ({d.v}V • {d.e}E • {d.d}D)
                          </div>

                          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] tabular-nums pt-1 border-t border-zinc-800/70">
                            <div className="text-zinc-300">
                              Gols: <span className="font-semibold text-white">{d.gp}</span>:{d.gc}{' '}
                              <span
                                className={`font-bold ${
                                  d.saldo > 0
                                    ? 'text-emerald-400'
                                    : d.saldo < 0
                                    ? 'text-rose-400'
                                    : 'text-zinc-400'
                                }`}
                              >
                                ({d.saldo > 0 ? `+${d.saldo}` : d.saldo})
                              </span>
                            </div>
                            <div className="text-zinc-400 text-right">
                              Média: <span className="font-semibold text-zinc-200">{d.mediaGp.toFixed(1)}/j</span>
                            </div>
                            <div className="text-zinc-400">
                              Invicta: <span className="font-semibold text-white">{d.maiorInvicta}j</span>
                            </div>
                            <div className="text-zinc-400 text-right">
                              Clean: <span className="font-semibold text-emerald-400">{d.cleanSheets} ({d.cleanSheetsPct}%)</span>
                            </div>
                            <div className="text-zinc-400">
                              Ticket: <span className="font-semibold text-zinc-200">{formatarMoeda(d.ticketMedio)}</span>
                            </div>
                            <div className="text-zinc-400 text-right">
                              Custo/V:{' '}
                              <span className="font-semibold text-zinc-200">
                                {d.v > 0 && d.gasto > 0 ? formatarMoeda(d.custoPorVitoria) : '—'}
                              </span>
                            </div>
                          </div>

                          <div className="pt-1.5 border-t border-zinc-800/70 space-y-0.5 text-[11px] leading-snug">
                            <div className="flex items-center justify-between gap-2 text-zinc-400">
                              <span className="shrink-0">Maior vit.:</span>
                              <span className="font-semibold text-emerald-400 truncate tabular-nums">
                                {d.maiorVitoria
                                  ? `${d.maiorVitoria.gols_vasco}×${d.maiorVitoria.gols_adversario} ${d.maiorVitoria.adversario}`
                                  : '—'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-zinc-400">
                              <span className="shrink-0">Pior der.:</span>
                              <span className="font-semibold text-rose-400 truncate tabular-nums">
                                {d.piorDerrota
                                  ? `${d.piorDerrota.gols_vasco}×${d.piorDerrota.gols_adversario} ${d.piorDerrota.adversario}`
                                  : '—'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Barras Frente a Frente (Face-off Bars) */}
                  <div className="mt-3 pt-3 border-t border-zinc-800/80 space-y-2.5">
                    {[
                      {
                        label: 'Aproveitamento',
                        valA: `${dadosA.aprov}%`,
                        valB: `${dadosB.aprov}%`,
                        rawA: dadosA.aprov,
                        rawB: dadosB.aprov
                      },
                      {
                        label: 'Média de Gols Pró',
                        valA: `${dadosA.mediaGp.toFixed(2)}/j`,
                        valB: `${dadosB.mediaGp.toFixed(2)}/j`,
                        rawA: dadosA.mediaGp,
                        rawB: dadosB.mediaGp
                      },
                      {
                        label: 'Ticket Médio',
                        valA: formatarMoeda(dadosA.ticketMedio),
                        valB: formatarMoeda(dadosB.ticketMedio),
                        rawA: dadosA.ticketMedio,
                        rawB: dadosB.ticketMedio
                      }
                    ].map((row) => {
                      const total = row.rawA + row.rawB;
                      const pctA = total > 0 ? (row.rawA / total) * 100 : 50;
                      const pctB = total > 0 ? 100 - pctA : 50;
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] tabular-nums">
                            <span className="font-semibold text-white">
                              {dadosA.ano}: <span className="text-[#D4AF37]">{row.valA}</span>
                            </span>
                            <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                              {row.label}
                            </span>
                            <span className="font-semibold text-white">
                              <span className="text-sky-400">{row.valB}</span> :{dadosB.ano}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden flex gap-0.5">
                            <div
                              style={{ width: `${pctA}%` }}
                              className="h-full bg-[#D4AF37] transition-all duration-300"
                            />
                            <div
                              style={{ width: `${pctB}%` }}
                              className="h-full bg-sky-400/85 transition-all duration-300"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          );
        })()}

        {/* Barra de Filtros + Lista de Jogos (Check-ins públicos ou Fazer Check-in Admin) */}
        {(abaAtiva === 'checkins' || (adminKey && abaAtiva === 'fazer-checkin')) && (
        <section className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {adminKey && abaAtiva === 'fazer-checkin' ? (
              <AnimatedTabs
                layoutId="tabs-checkin"
                value={filtroCheckin}
                onChange={setFiltroCheckin}
                items={[
                  {
                    value: 'pendentes',
                    label: `Pendentes${stats?.total_pendentes !== undefined ? ` (${stats.total_pendentes})` : ''}`,
                    activeClassName: 'text-black',
                    pillClassName: 'bg-[#D4AF37]'
                  },
                  {
                    value: 'fui',
                    label: `Já fiz check-in${stats ? ` (${stats.total_jogos})` : ''}`,
                    activeClassName: 'text-emerald-200',
                    pillClassName: 'bg-emerald-500/25 border border-emerald-500/40'
                  },
                  {
                    value: 'todos',
                    label: `Todos${stats?.total_sincronizados ? ` (${stats.total_sincronizados})` : ''}`,
                    activeClassName: 'text-white',
                    pillClassName: 'bg-zinc-700'
                  }
                ]}
              />
            ) : (
              <h2 className="canvas-heading text-base font-bold text-white">Histórico de Partidas</h2>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filtroAno}
                onChange={(e) => setFiltroAno(e.target.value)}
                className="bg-[#141414] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="">Todos os anos</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>

              <input
                type="text"
                placeholder="Filtrar estádio..."
                value={filtroEstadio}
                onChange={(e) => setFiltroEstadio(e.target.value)}
                className="bg-[#141414] border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {loading ? (
            <PartidasSkeleton />
          ) : partidas.length === 0 ? (
            <div className="card-elevated border border-zinc-800/90 rounded-2xl py-12 px-4 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[#D4AF37]">
                <Search className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="text-sm font-semibold text-white">
                  Nenhuma partida encontrada
                </div>
                <p className="text-xs text-zinc-400 max-w-sm">
                  Não há registros para a combinação de filtros selecionada.
                </p>
              </div>
              {(filtroAno || filtroCompeticao || filtroEstadio) && (
                <button
                  type="button"
                  onClick={() => {
                    setFiltroAno('');
                    setFiltroCompeticao('');
                    setFiltroEstadio('');
                  }}
                  className="focus-gold inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#D4AF37] hover:bg-[#c5a028] text-black transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpar filtros</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {partidas.map((p, idx) => {
                const anoAtual = p.data_jogo.slice(0, 4);
                const mostrarDivisorAno =
                  idx === 0 || anoAtual !== partidas[idx - 1].data_jogo.slice(0, 4);
                const qtdAno = mostrarDivisorAno
                  ? partidas.filter((item) => item.data_jogo.slice(0, 4) === anoAtual).length
                  : 0;
                const badge = badgeStatus(p);
                const borderLeftCls =
                  p.status_jogo === 'agendado'
                    ? 'border-l-zinc-500'
                    : p.resultado === 'V'
                    ? 'border-l-emerald-500'
                    : p.resultado === 'E'
                    ? 'border-l-[#D4AF37]'
                    : 'border-l-rose-500';

                const glowCls =
                  p.status_jogo === 'agendado' || p.resultado === 'E'
                    ? 'card-glow-E'
                    : p.resultado === 'V'
                    ? 'card-glow-V'
                    : 'card-glow-D';

                const ehHistorico = Number(p.data_jogo.slice(0, 4)) < 2023;
                const golsMandante = agruparGolsPorJogador(
                  p.mando === 'Fora' ? p.gols_detalhes?.adversario || [] : p.gols_detalhes?.vasco || []
                );
                const golsVisitante = agruparGolsPorJogador(
                  p.mando === 'Fora' ? p.gols_detalhes?.vasco || [] : p.gols_detalhes?.adversario || []
                );
                const temGolsDetalhes = golsMandante.length > 0 || golsVisitante.length > 0;

                return (
                  <Fragment key={p.id}>
                    {mostrarDivisorAno && (
                      <div className="md:col-span-2 flex items-center gap-3 pt-2 first:pt-0">
                        <div className="h-px flex-1 bg-zinc-800/80" />
                        <span className="font-display text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                          <span className="text-[#D4AF37]">{anoAtual}</span>
                          <span className="font-sans text-[11px] font-medium text-zinc-500 lowercase">
                            ({pluralJogos(qtdAno)})
                          </span>
                        </span>
                        <div className="h-px flex-1 bg-zinc-800/80" />
                      </div>
                    )}
                    <article
                      className={`card-elevated ${glowCls} ${
                        ehHistorico ? 'ticket-vintage' : ''
                      } overflow-hidden border border-zinc-800/90 border-l-4 ${borderLeftCls} rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-500/40 flex flex-col justify-between gap-3`}
                    >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-xs text-zinc-400 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CompeticaoLogo nome={p.competicao} className="w-5 h-5" />
                          <span className="font-medium text-zinc-300 truncate">{p.competicao}</span>
                          {p.fui && abaAtiva === 'fazer-checkin' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold shrink-0">
                              <Check className="w-3 h-3" />
                              FUI
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-auto">
                          <span className="tabular-nums">{formatarData(p.data_jogo)}</span>
                          <span className={`font-bold px-2 py-0.5 rounded border text-[11px] ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      {/* Placar */}
                      <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-4 py-3 my-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-sm sm:text-base text-white flex items-center gap-2.5 min-w-0 flex-1">
                            {p.mando === 'Fora' ? (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0" />
                              )
                            ) : (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0" />
                            )}
                            <span className="truncate">{p.mando === 'Fora' ? p.adversario : 'Vasco da Gama'}</span>
                          </div>

                          {p.status_jogo === 'agendado' ? (
                            <div className="text-xs font-bold uppercase tracking-widest text-zinc-500 px-3 shrink-0">
                              VS
                            </div>
                          ) : (
                            <div className="font-display led-scoreboard flex items-center gap-2.5 text-3xl font-extrabold tracking-wider shrink-0 tabular-nums px-2">
                              <span className={p.mando === 'Fora' ? 'text-zinc-400' : 'text-white'}>
                                {p.mando === 'Fora' ? p.gols_adversario : p.gols_vasco}
                              </span>
                              <span className="text-zinc-600 text-sm font-normal">×</span>
                              <span className={p.mando === 'Fora' ? 'text-white' : 'text-zinc-400'}>
                                {p.mando === 'Fora' ? p.gols_vasco : p.gols_adversario}
                              </span>
                            </div>
                          )}

                          <div className="font-bold text-sm sm:text-base text-zinc-200 text-right flex items-center justify-end gap-2.5 min-w-0 flex-1">
                            <span className="truncate">{p.mando === 'Fora' ? 'Vasco da Gama' : p.adversario}</span>
                            {p.mando === 'Fora' ? (
                              <img src={VASCO_LOGO_URL} alt="Vasco da Gama" className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0" />
                            ) : (
                              p.adversario_logo && (
                                <img src={p.adversario_logo} alt={p.adversario} className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0" />
                              )
                            )}
                          </div>
                        </div>

                        {/* Autores dos gols agrupados */}
                        {temGolsDetalhes && (
                          <>
                            <div className="mt-3 pt-2.5 border-t border-zinc-800/80 grid grid-cols-2 gap-3 text-[11px] text-zinc-400">
                              <div className="space-y-1 text-left min-w-0">
                                {golsMandante.map((g, i) => (
                                  <div key={i} className="flex items-center gap-1.5 truncate">
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="space-y-1 text-right min-w-0">
                                {golsVisitante.map((g, i) => (
                                  <div key={i} className="flex items-center justify-end gap-1.5 truncate">
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <GolsTimeline
                              golsVasco={p.gols_detalhes?.vasco || []}
                              golsAdversario={p.gols_detalhes?.adversario || []}
                            />
                          </>
                        )}
                      </div>

                      {p.observacoes && (
                        <div className="mt-2.5 flex items-start gap-2 bg-zinc-900/60 border border-zinc-800/70 rounded-xl px-3 py-2 text-xs text-zinc-300 italic">
                          <Quote className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                          <span>{p.observacoes}</span>
                        </div>
                      )}
                    </div>

                    <div className="ticket-divider pt-2.5 flex items-center justify-between gap-2 text-xs text-zinc-400">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                        <span className="flex items-center gap-1.5 text-zinc-300 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span className="truncate">{p.estadio}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {p.fui && (
                          <span className="flex items-center gap-1.5 font-semibold text-zinc-200 tabular-nums">
                            <VascoTicketIcon className="w-4 h-4" />
                            {formatarMoeda(p.custo_total)}
                          </span>
                        )}

                        {adminKey && (
                          <>
                            <button
                              onClick={() => abrirModalCheckin(p)}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-[11px] transition cursor-pointer ${
                                p.fui
                                  ? 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                                  : 'bg-[#D4AF37] hover:bg-[#c5a028] text-black'
                              }`}
                            >
                              {p.fui ? (
                                <>
                                  <Edit3 className="w-3 h-3" />
                                  <span>Editar</span>
                                </>
                              ) : (
                                <>
                                  <VascoTicketIcon className="w-4 h-4" />
                                  <span>Check-in</span>
                                </>
                              )}
                            </button>

                            {!p.external_id && (
                              <button
                                onClick={() => handleDeletar(p.id, p.adversario)}
                                title="Excluir partida manual"
                                className="text-zinc-500 hover:text-rose-400 transition cursor-pointer p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    </article>
                  </Fragment>
                );
              })}
            </div>
          )}
        </section>
        )}
      </main>

      {/* Modal Login Admin (Google OAuth 2.0) */}
      <AnimatedDialog
        open={modalLoginAberto}
        onClose={() => {
          setModalLoginAberto(false);
          setLoginErro('');
        }}
        contentClassName="max-w-sm w-full"
      >
        <div className="bg-[#161616] border border-zinc-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#D4AF37]" />
              Acesso Administrador
            </h3>
            <button
              type="button"
              onClick={() => {
                setModalLoginAberto(false);
                setLoginErro('');
              }}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-zinc-400">
            Entre com sua conta Google autorizada para liberar o check-in, criação, edição e sincronização de jogos.
          </p>

          <div className="flex flex-col items-center justify-center py-2">
            {!googleClientId ? (
              <div className="w-full text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2.5 text-center">
                Variável <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> não configurada.
              </div>
            ) : autenticando ? (
              <div className="flex items-center gap-2 text-xs text-zinc-300 py-2">
                <BarsSpinner size={16} className="text-[#D4AF37]" />
                <span>Validando conta Google...</span>
              </div>
            ) : (
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setLoginErro('Falha ao autenticar com o Google.')}
                theme="filled_black"
                shape="pill"
                text="signin_with"
                useOneTap={false}
              />
            )}
          </div>

          {loginErro && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
              {loginErro}
            </div>
          )}
        </div>
      </AnimatedDialog>

      {/* Modal Check-in Rápido (somente Admin) */}
      <AnimatedDialog
        open={Boolean(adminKey && partidaCheckin)}
        onClose={() => setPartidaCheckin(null)}
        contentClassName="max-w-md w-full my-8"
      >
        {adminKey && partidaCheckin && (
          <div className="bg-[#161616] border border-zinc-800 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-white flex items-center gap-2">
                <VascoTicketIcon className="w-5 h-5" />
                Check-in na Arquibancada
              </h3>
              <button
                type="button"
                onClick={() => setPartidaCheckin(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Resumo já preenchido do jogo */}
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>{partidaCheckin.competicao}</span>
                <span>{formatarData(partidaCheckin.data_jogo)}</span>
              </div>
              <div className="font-bold text-white text-sm">
                {partidaCheckin.mando === 'Fora'
                  ? `${partidaCheckin.adversario} ${
                      partidaCheckin.status_jogo === 'agendado'
                        ? 'x'
                        : `${partidaCheckin.gols_adversario} x ${partidaCheckin.gols_vasco}`
                    } Vasco`
                  : `Vasco ${
                      partidaCheckin.status_jogo === 'agendado'
                        ? 'x'
                        : `${partidaCheckin.gols_vasco} x ${partidaCheckin.gols_adversario}`
                    } ${partidaCheckin.adversario}`}
              </div>
              <div className="text-xs text-zinc-400 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{partidaCheckin.estadio}</span>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                salvarCheckin(true);
              }}
              className="space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Ingresso (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={checkinForm.valor_ingresso}
                    onChange={(e) =>
                      setCheckinForm({ ...checkinForm, valor_ingresso: Number(e.target.value) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Extras (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={checkinForm.valor_extras}
                    onChange={(e) =>
                      setCheckinForm({ ...checkinForm, valor_extras: Number(e.target.value) })
                    }
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Comentário / Memórias (opcional)</label>
                <textarea
                  rows={2}
                  placeholder="Ex: Gol no apagar das luzes, chuva na Colina..."
                  value={checkinForm.observacoes}
                  onChange={(e) => setCheckinForm({ ...checkinForm, observacoes: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={salvandoCheckin}
                  className="w-full bg-[#D4AF37] hover:bg-[#c5a028] disabled:opacity-50 text-black font-bold py-2.5 rounded-xl text-sm transition cursor-pointer"
                >
                  {salvandoCheckin ? 'Salvando...' : 'Confirmar Check-in'}
                </button>

                {partidaCheckin.fui && (
                  <button
                    type="button"
                    disabled={salvandoCheckin}
                    onClick={() => salvarCheckin(false)}
                    className="w-full bg-zinc-900 hover:bg-rose-950/60 border border-zinc-800 hover:border-rose-800/60 text-zinc-300 hover:text-rose-200 font-medium py-2 rounded-xl text-xs transition cursor-pointer"
                  >
                    Desmarcar Presença (Não fui)
                  </button>
                )}
              </div>
            </form>
          </div>
        )}
      </AnimatedDialog>

      {/* Modal Nova Partida (Manual - somente Admin) */}
      <AnimatedDialog
        open={Boolean(adminKey && modalNovoAberto)}
        onClose={() => setModalNovoAberto(false)}
        contentClassName="max-w-lg w-full my-8"
      >
          <form
            onSubmit={handleCriarPartida}
            className="bg-[#161616] border border-zinc-800 rounded-2xl max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-white flex items-center gap-2">
                <CruzDeMalta className="w-5 h-5" />
                Adicionar Partida Manualmente
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoAberto(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Data do Jogo</label>
                <input
                  type="date"
                  required
                  value={form.data_jogo}
                  onChange={(e) => setForm({ ...form, data_jogo: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Competição</label>
                <select
                  value={form.competicao}
                  onChange={(e) => setForm({ ...form, competicao: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option>Brasileirão</option>
                  <option>Copa do Brasil</option>
                  <option>Carioca</option>
                  <option>Sul-Americana</option>
                  <option>Libertadores</option>
                  <option>Amistoso</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-zinc-400 mb-1">Adversário</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Flamengo, Botafogo..."
                  value={form.adversario}
                  onChange={(e) => setForm({ ...form, adversario: e.target.value })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Mando</label>
                <select
                  value={form.mando}
                  onChange={(e) =>
                    setForm({ ...form, mando: e.target.value as 'Casa' | 'Fora' | 'Neutro' })
                  }
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                >
                  <option value="Casa">Casa</option>
                  <option value="Fora">Fora</option>
                  <option value="Neutro">Neutro</option>
                </select>
              </div>
            </div>

            {/* Placar */}
            <div className="grid grid-cols-2 gap-3 bg-zinc-900/80 p-3 rounded-xl border border-zinc-800">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Gols do Vasco</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.gols_vasco}
                  onChange={(e) => setForm({ ...form, gols_vasco: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-base font-bold text-white text-center"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Gols do Adversário</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.gols_adversario}
                  onChange={(e) => setForm({ ...form, gols_adversario: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3 py-2 text-base font-bold text-white text-center"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Estádio</label>
              <input
                type="text"
                required
                value={form.estadio}
                onChange={(e) => setForm({ ...form, estadio: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Ingresso (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.valor_ingresso}
                  onChange={(e) => setForm({ ...form, valor_ingresso: Number(e.target.value) })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Extras (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.valor_extras}
                  onChange={(e) => setForm({ ...form, valor_extras: Number(e.target.value) })}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Comentário / Memórias</label>
              <input
                type="text"
                placeholder="Ex: Gol no apagar das luzes, chuva na Colina..."
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={salvando}
              className="w-full bg-[#D4AF37] hover:bg-[#c5a028] disabled:opacity-50 text-black font-bold py-3 rounded-xl text-sm transition cursor-pointer"
            >
              {salvando ? 'Salvando...' : 'Salvar Partida'}
            </button>
          </form>
      </AnimatedDialog>

      {/* Modal Compartilhar Card (Stories 9:16) */}
      <AnimatedDialog
        open={Boolean(modalShareAberto && stats)}
        onClose={() => setModalShareAberto(false)}
        overlayClassName="bg-black/85 backdrop-blur-sm p-4"
        contentClassName="max-w-xs w-full my-4"
      >
        {stats && (
          <div className="max-w-xs w-full space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Resumo de Arquibancada (Stories 9:16)</span>
              <button
                type="button"
                onClick={() => setModalShareAberto(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <TiltCard>
            <BlurReveal>
            <div className="relative overflow-hidden bg-gradient-to-b from-[#121212] via-[#0B0B0B] to-[#15120A] border border-[#D4AF37]/40 rounded-3xl p-6 aspect-[9/16] flex flex-col justify-between shadow-2xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 top-16 w-[380px] h-24 bg-white opacity-[0.04] -rotate-45"
              />
              <div className="flex items-center justify-between relative">
                <div className="flex items-center gap-2.5">
                  <CruzDeMalta className="w-8 h-8" />
                  <div>
                    <div className="text-base font-extrabold text-white leading-tight">VasCheckin</div>
                    <div className="text-[10px] uppercase tracking-widest text-[#D4AF37]">
                      {filtroAno ? `Temporada ${filtroAno}` : 'Histórico Geral'}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/30">
                  1898
                </span>
              </div>

              <div className="space-y-4 relative">
                <div className="text-center py-4 bg-zinc-900/70 border border-zinc-800/80 rounded-2xl">
                  <div className="text-[11px] uppercase tracking-widest text-zinc-400">Aproveitamento</div>
                  <div className="text-5xl font-black text-[#D4AF37] tabular-nums mt-1">
                    {stats.aproveitamento_percentual}%
                  </div>
                  <div className="text-xs text-zinc-300 mt-2 tabular-nums">
                    {stats.vitorias}V • {stats.empates}E • {stats.derrotas}D
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 text-center">
                    <div className="text-[10px] uppercase text-zinc-400">Jogos Presente</div>
                    <div className="text-2xl font-extrabold text-white tabular-nums mt-0.5">
                      {stats.total_jogos}
                    </div>
                  </div>
                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 text-center">
                    <div className="text-[10px] uppercase text-zinc-400">Maior Invencibilidade</div>
                    <div className="text-2xl font-extrabold text-emerald-400 tabular-nums mt-0.5">
                      {stats.maior_sequencia_invicta}
                    </div>
                  </div>
                </div>

                {stats.estadio_mais_visitado && (
                  <div className="bg-zinc-900/70 border border-zinc-800/80 rounded-2xl p-3 flex items-center justify-between text-xs">
                    <span className="text-zinc-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                      Casa Principal
                    </span>
                    <span className="font-bold text-white truncate max-w-[150px]">
                      {stats.estadio_mais_visitado.nome}
                    </span>
                  </div>
                )}
              </div>

              <div className="text-center text-[10px] text-zinc-500 relative">
                VasCheckin • @gustavocdp
              </div>
            </div>
            </BlurReveal>
            </TiltCard>

            <div className="flex justify-center pt-1">
              <CopyButton
                text={`VasCheckin (${filtroAno ? `Temporada ${filtroAno}` : 'Histórico Geral'})\nAproveitamento: ${stats.aproveitamento_percentual}% (${stats.vitorias}V • ${stats.empates}E • ${stats.derrotas}D)\nJogos Presente: ${stats.total_jogos}\nMaior Invencibilidade: ${stats.maior_sequencia_invicta}${stats.estadio_mais_visitado ? `\nCasa Principal: ${stats.estadio_mais_visitado.nome}` : ''}`}
                className="w-full"
              />
            </div>
          </div>
        )}
      </AnimatedDialog>

      {/* Modal Unificado de Lista de Jogos */}
      <AnimatedDialog
        open={Boolean(jogosModal)}
        onClose={() => setJogosModal(null)}
        alignTop
        contentClassName="max-w-6xl w-full"
      >
        {jogosModal && (
          <div
            className={`rounded-2xl max-w-6xl w-full max-h-[82vh] flex flex-col overflow-hidden shadow-2xl border ${
              temaCamisa === 'branca'
                ? 'bg-[#f4f2ee] border-black/10 text-[#141417]'
                : 'bg-[#141418] border-white/10 text-zinc-100'
            }`}
          >
            <div
              className={`p-4 sm:p-5 border-b flex flex-wrap items-center justify-between gap-3 shrink-0 ${
                temaCamisa === 'branca' ? 'border-black/[0.08]' : 'border-zinc-800'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {jogosModal.logo && (
                  <img
                    src={jogosModal.logo}
                    alt={jogosModal.titulo}
                    className="w-8 h-8 object-contain shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h3 className="font-bold text-white text-base truncate">{jogosModal.titulo}</h3>
                  {jogosModal.subtitulo && (
                    <p className="text-xs text-zinc-400 tabular-nums">{jogosModal.subtitulo}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 ml-auto">
                {!jogosModal.ocultarFiltros && (
                  <AnimatedTabs
                    layoutId="tabs-modal-resultado"
                    value={modalFiltroResultado}
                    onChange={setModalFiltroResultado}
                    buttonClassName="!px-2 !py-1 text-[11px]"
                    items={[
                      { value: 'todos', label: 'Todos', activeClassName: 'text-black', pillClassName: 'bg-[#D4AF37]' },
                      {
                        value: 'V',
                        label: 'Vitórias',
                        activeClassName: temaCamisa === 'branca' ? 'text-[#141417]' : 'text-emerald-200',
                        pillClassName: 'bg-emerald-500/25 border border-emerald-500/30'
                      },
                      {
                        value: 'E',
                        label: 'Empates',
                        activeClassName: temaCamisa === 'branca' ? 'text-[#141417]' : 'text-amber-200',
                        pillClassName: 'bg-amber-500/25 border border-amber-500/30'
                      },
                      {
                        value: 'D',
                        label: 'Derrotas',
                        activeClassName: temaCamisa === 'branca' ? 'text-[#141417]' : 'text-rose-200',
                        pillClassName: 'bg-rose-500/25 border border-rose-500/30'
                      }
                    ]}
                  />
                )}
                <button
                  type="button"
                  onClick={() => setJogosModal(null)}
                  className="text-zinc-400 hover:text-white cursor-pointer p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto scrollbar-thin">
              {(() => {
                const jogosModalFiltrados =
                  modalFiltroResultado === 'todos'
                    ? jogosModal.jogos
                    : jogosModal.jogos.filter((p) => p.resultado === modalFiltroResultado);
                return jogosModalFiltrados.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {jogosModalFiltrados.map((p) => {
                  const badge = badgeStatus(p);
                  const borderLeftCls =
                    p.resultado === 'V'
                      ? 'border-l-emerald-500'
                      : p.resultado === 'E'
                      ? 'border-l-[#D4AF37]'
                      : 'border-l-rose-500';
                  const golsMandante = agruparGolsPorJogador(
                    p.mando === 'Fora' ? p.gols_detalhes?.adversario || [] : p.gols_detalhes?.vasco || []
                  );
                  const golsVisitante = agruparGolsPorJogador(
                    p.mando === 'Fora' ? p.gols_detalhes?.vasco || [] : p.gols_detalhes?.adversario || []
                  );
                  const temGols = golsMandante.length > 0 || golsVisitante.length > 0;

                  return (
                    <div
                      key={`modal-jogo-${p.id}`}
                      className={`bg-zinc-900/80 border border-zinc-800/90 border-l-4 ${borderLeftCls} rounded-2xl p-3.5 flex flex-col justify-between gap-2.5`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span className="flex items-center gap-1.5 font-medium text-zinc-300 min-w-0">
                          <CompeticaoLogo nome={p.competicao} className="w-5 h-5" />
                          <span className="truncate">{p.competicao}</span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="tabular-nums">{formatarData(p.data_jogo)}</span>
                          <span className={`font-bold px-2 py-0.5 rounded border text-[10px] ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2 text-sm font-bold">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {p.mando === 'Fora' ? (
                              p.adversario_logo && (
                                <img
                                  src={p.adversario_logo}
                                  alt={p.adversario}
                                  className="w-7 h-7 object-contain shrink-0"
                                />
                              )
                            ) : (
                              <img src={VASCO_LOGO_URL} alt="Vasco" className="w-7 h-7 object-contain shrink-0" />
                            )}
                            <span className="text-white truncate">
                              {p.mando === 'Fora' ? p.adversario : 'Vasco da Gama'}
                            </span>
                          </div>

                          <div className="font-display text-2xl font-extrabold tabular-nums px-2 shrink-0">
                            <span className={p.mando === 'Fora' ? 'text-zinc-400' : 'text-white'}>
                              {p.mando === 'Fora' ? p.gols_adversario : p.gols_vasco}
                            </span>
                            <span className="text-zinc-600 text-sm font-normal mx-1.5">×</span>
                            <span className={p.mando === 'Fora' ? 'text-white' : 'text-zinc-400'}>
                              {p.mando === 'Fora' ? p.gols_vasco : p.gols_adversario}
                            </span>
                          </div>

                          <div className="flex items-center justify-end gap-2 min-w-0 flex-1">
                            <span className="text-zinc-200 truncate text-right">
                              {p.mando === 'Fora' ? 'Vasco da Gama' : p.adversario}
                            </span>
                            {p.mando === 'Fora' ? (
                              <img src={VASCO_LOGO_URL} alt="Vasco" className="w-7 h-7 object-contain shrink-0" />
                            ) : (
                              p.adversario_logo && (
                                <img
                                  src={p.adversario_logo}
                                  alt={p.adversario}
                                  className="w-7 h-7 object-contain shrink-0"
                                />
                              )
                            )}
                          </div>
                        </div>

                        {temGols && (
                          <div className="mt-2.5 pt-2 border-t border-zinc-800/80 grid grid-cols-2 gap-3 text-[11px]">
                            <div className="space-y-1 text-left min-w-0">
                              {golsMandante.map((g, i) => {
                                const ehVasco = p.mando !== 'Fora';
                                const tem80 =
                                  jogosModal.destacarMinuto80 &&
                                  ehVasco &&
                                  g.minutos.some((m) => ehMinuto80Mais(m));
                                const temJog =
                                  Boolean(jogosModal.destacarJogador) &&
                                  ehVasco &&
                                  !g.jogador.includes('(GC)') &&
                                  g.jogador.replace(' (P)', '').trim() === jogosModal.destacarJogador;
                                const destacar = tem80 || temJog;
                                return (
                                  <div
                                    key={i}
                                    className={`flex items-center gap-1.5 truncate ${
                                      destacar ? 'text-[#D4AF37] font-semibold' : 'text-zinc-400'
                                    }`}
                                  >
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            <div className="space-y-1 text-right min-w-0">
                              {golsVisitante.map((g, i) => {
                                const ehVasco = p.mando === 'Fora';
                                const tem80 =
                                  jogosModal.destacarMinuto80 &&
                                  ehVasco &&
                                  g.minutos.some((m) => ehMinuto80Mais(m));
                                const temJog =
                                  Boolean(jogosModal.destacarJogador) &&
                                  ehVasco &&
                                  !g.jogador.includes('(GC)') &&
                                  g.jogador.replace(' (P)', '').trim() === jogosModal.destacarJogador;
                                const destacar = tem80 || temJog;
                                return (
                                  <div
                                    key={i}
                                    className={`flex items-center justify-end gap-1.5 truncate ${
                                      destacar ? 'text-[#D4AF37] font-semibold' : 'text-zinc-400'
                                    }`}
                                  >
                                    <BolaIcon className="w-3 h-3 shrink-0 opacity-75" />
                                    <span className="truncate">
                                      {g.jogador}
                                      {g.minutos.length > 0 ? ` (${g.minutos.join(', ')})` : ''}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {temGols && (
                          <GolsTimeline
                            golsVasco={p.gols_detalhes?.vasco || []}
                            golsAdversario={p.gols_detalhes?.adversario || []}
                          />
                        )}
                      </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-zinc-400 pt-0.5">
                        <span className="flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                          <span className="truncate">{p.estadio}</span>
                        </span>
                        <span className="flex items-center gap-1.5 tabular-nums font-medium text-zinc-300 shrink-0">
                          <VascoTicketIcon className="w-4 h-4" />
                          {formatarMoeda(p.custo_total)}
                        </span>
                      </div>
                    </div>
                  );
                })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 text-center py-6">
                  Nenhum jogo encontrado para este recorte.
                </p>
              );
              })()}
            </div>
          </div>
        )}
      </AnimatedDialog>
    </div>
  );
}

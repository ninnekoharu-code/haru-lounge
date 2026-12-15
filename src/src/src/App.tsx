'use client';
/**
 * 닌네코 하루 • 모로시 라운지
 * React 18, lucide-react, Firebase SDK 11, Tailwind CSS 3.
 * Include this file in the Tailwind content paths. Without __firebase_config
 * the interface uses the built-in sample data for this session only.
 * The sample PIN only toggles the panel. Enforce writes in Firestore rules.
 */
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  onSnapshot,
  collection,
  increment,
} from 'firebase/firestore';
import {
  Home,
  CalendarDays,
  PawPrint,
  Megaphone,
  ArrowUpRight,
  Calendar,
  Pin,
  Vote,
  Sparkles,
  Volume2,
  VolumeX,
  Share2,
  KeyRound,
  Heart,
  Clock,
  Download,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Music,
  BookOpen,
  Search,
  X,
  Plus,
  Trash2,
  Check,
  ShieldCheck,
  Disc,
  Edit3,
  UserCheck,
  ChevronRight,
  Lock,
  Unlock,
  CalendarPlus,
  Cloud,
  Sun,
  Moon,
} from 'lucide-react';

// ============================================================================
// 1. Firebase Initialization
// ============================================================================
declare const __firebase_config: string, __app_id: string, __initial_auth_token: string;
const preview = typeof __firebase_config === 'undefined';
const firebaseConfig =
  typeof __firebase_config !== 'undefined'
    ? JSON.parse(__firebase_config)
    : {
 apiKey: "AIzaSyAV0tR7ufFUZR8NS9dqADQFfrybT6y7ZNA",
  authDomain: "haru-lounge.firebaseapp.com",
  projectId: "haru-lounge",
  storageBucket: "haru-lounge.firebasestorage.app",
  messagingSenderId: "109378511052",
  appId: "1:109378511052:web:86692cb334fceaf0766269",
  measurementId: "G-1YEGLSK44P"
      };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'ninneko-haru-app';

// ============================================================================
// 2. Web Audio API Engine (Cute Click/Stamp SFX & Pastel Music Box BGM)
// ============================================================================
class HaruAudioEngine {
  ctx: AudioContext | null;
  sfxEnabled: boolean;
  bgmTimer: ReturnType<typeof setInterval> | null;
  isPlayingBgm: boolean;
  stepIndex: number;
  constructor() {
    this.ctx = null;
    this.sfxEnabled = false;
    this.bgmTimer = null;
    this.isPlayingBgm = false;
    this.stepIndex = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playSfx(type = 'bloop') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'bloop') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (type === 'chime') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      osc.frequency.setValueAtTime(1046.5, now + 0.16);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.36);
    } else if (type === 'stamp') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'heart') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(1240, now + 0.11);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  }

  startMelody(melodyType = 'skybox') {
    this.stopMelody();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const melodies: Record<string, number[]> = {
      skybox: [
        523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 880.0, 783.99,
        659.25, 587.33, 523.25,
      ],
      cloudwalk: [
        587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 659.25, 587.33, 659.25, 739.99, 880.0, 739.99,
        659.25, 587.33, 440.0,
      ],
      starlight: [
        440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25,
        587.33, 659.25, 523.25,
      ],
    };

    const notes = melodies[melodyType] || melodies.skybox;
    this.isPlayingBgm = true;
    this.stepIndex = 0;

    const playNextNote = () => {
      if (!this.isPlayingBgm) return;
      const freq = notes[this.stepIndex % notes.length];
      this.stepIndex += 1;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.58);
      harmonic.stop(now + 0.58);
    };

    playNextNote();
    this.bgmTimer = setInterval(playNextNote, 470);
  }

  stopMelody() {
    this.isPlayingBgm = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

const audioEngine = new HaruAudioEngine();

// ============================================================================
// 3. Sky Pastel Theme Moods, Constants & Seed Data (닌네코 하루 & 모로시)
// ============================================================================
const SKY_MOODS = {
  day: {
    id: 'day',
    name: '맑은 낮',
    icon: Sun,
  },
  cloud: {
    id: 'cloud',
    name: '파스텔 구름',
    icon: Cloud,
  },
  night: {
    id: 'night',
    name: '별빛 밤',
    icon: Moon,
  },
};

const LIVE_STATUS_STYLES = {
  LIVE: {
    label: 'LIVE 방송중',
  },
  '방송 예정': {
    label: '방송 예정',
  },
  휴방: {
    label: '오늘은 휴방',
  },
};

const FORTUNES = [
  {
    grade: '하늘 대길 ☁️',
    msg: '모로시에게 맑은 행운이 찾아오는 날! 좋아하는 음료 한 잔으로 기분 전환해 보세요.',
  },
  {
    grade: '솜사탕 중길 🐾',
    msg: '포근하고 잔잔한 하루예요. 오늘 방송에서 반가운 이야기가 기다리고 있을지도?',
  },
  { grade: '산들바람 소길 🩵', msg: '작은 여유가 큰 기쁨이 되는 날! 잠깐 하늘을 올려다보며 쉬어가도 좋아요.' },
  { grade: '반짝 별빛길 ✨', msg: '좋은 아이디어가 떠오르는 하루! 미뤄뒀던 취미를 즐겨보면 어떨까요?' },
  { grade: '포근 구름길 🐱', msg: '하루와 함께 힐링하기 딱 좋은 날이에요. 오늘도 고생 많았어요, 모로시!' },
];

const DAYS_KR = ['월', '화', '수', '목', '금', '토', '일'];

const DEFAULT_CHANNEL_CONFIG = {
  channelName: '닌네코 하루',
  fandomName: '모로시',
  liveStatus: '방송 예정',
  speechBubble: '모로시들 오늘도 좋은 하루! 저녁 방송에서 다 같이 도란도란 놀자 🐾',
  mood: 'day',
  nextBroadcastCustom: '',
  cheerHearts: 248,
  links: [
    {
      id: 'chzzk',
      label: '치지직',
      url: 'https://chzzk.naver.com/206e0a915c0162fafa0faed3ce8a4ee2',
      badge: 'LIVE',
    },
    { id: 'youtube', label: '유튜브', url: 'https://www.youtube.com/@necoharu', badge: 'VOD' },
    {
      id: 'cafe',
      label: '네이버 카페',
      url: 'https://cafe.naver.com/f-e/cafes/31828032/menus/21',
      badge: '모로시',
    },
    { id: 'twitter', label: '트위터(X)', url: 'https://x.com/Ninneko_Haru', badge: '소식' },
  ],
};

const DEFAULT_SCHEDULES = [
  {
    id: 'mon',
    dayIndex: 0,
    dayLabel: '월',
    time: '20:00',
    title: '모로시들과 월요병 퇴치 저스트채팅',
    status: '예정',
    note: '이번 주 일정 브리핑 & 잡담',
  },
  {
    id: 'tue',
    dayIndex: 1,
    dayLabel: '화',
    time: '20:30',
    title: '동물의 숲풍 힐링 마을 꾸미기',
    status: '예정',
    note: '모로시 섬 놀러가기 예정!',
  },
  {
    id: 'wed',
    dayIndex: 2,
    dayLabel: '수',
    time: '-',
    title: '목 관리 & 재충전 휴방',
    status: '휴방',
    note: '창작실에 새 글이 올라올지도?',
  },
  {
    id: 'thu',
    dayIndex: 3,
    dayLabel: '목',
    time: '21:00',
    title: '잔잔한 스토리 어드벤처 게임',
    status: 'LIVE',
    note: '스포일러 주의! 함께 추리해요',
  },
  {
    id: 'fri',
    dayIndex: 4,
    dayLabel: '금',
    time: '20:00',
    title: '불금 노래방 & 오르골 자작곡 공개',
    status: '예정',
    note: '모로시 신청곡 받습니다 🎵',
  },
  {
    id: 'sat',
    dayIndex: 5,
    dayLabel: '토',
    time: '16:00',
    title: '오후의 느긋한 게릴라 그림 방송',
    status: '게릴라',
    note: '시간 변동 시 공지 게시판 확인',
  },
  {
    id: 'sun',
    dayIndex: 6,
    dayLabel: '일',
    time: '20:00',
    title: '주말 마무리 라디오 & 사연 읽기',
    status: '예정',
    note: '포근한 밤 인사 나눠요 ☁️',
  },
];

const DEFAULT_NOTICES = [
  {
    id: 'n1',
    title: '🩵 닌네코 하루 공식 홈페이지 오픈 안내',
    category: '이벤트',
    pinned: true,
    content:
      '안녕하세요 모로시 여러분! 닌네코 하루입니다.\n\n드디어 스케줄표와 공지, 안건 투표, 그리고 창작실까지 한곳에 모은 공식 홈페이지가 문을 열었어요!\n로그인 없이 링크만으로 편하게 들어올 수 있고, 제가 일정을 수정하면 모로시 화면에도 실시간으로 반영됩니다.\n\n앞으로 이곳에서 자주 만나요 🐾',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'n2',
    title: '🎵 이번 주 금요일 신청곡 & 콘텐츠 안내',
    category: '콘텐츠',
    pinned: false,
    content:
      '금요일 저녁 8시에는 어쿠스틱 & 잔잔한 게임 OST 노래방을 진행합니다.\n모로시들이 듣고 싶은 곡이 있다면 방송 시작 전 채팅창에 살짝 남겨주세요!',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'n3',
    title: '🔒 모로시 개인정보 보호 및 비로그인 안내',
    category: '일반',
    pinned: false,
    content:
      '이 홈페이지는 모로시 여러분의 개인정보를 보호하기 위해 회원가입과 로그인을 받지 않습니다.\n투표와 출석부 역시 개인식별정보 없이 안전하게 동작하니 안심하고 이용해 주세요!',
    createdAt: Date.now() - 3600000 * 6,
  },
];

const DEFAULT_POLLS = [
  {
    id: 'p1',
    question: '모로시들! 이번 주말 방송에서 함께할 게임은?',
    isOpen: true,
    options: [
      { id: 'o1', text: '☁️ 힐링 마을 꾸미기 시뮬레이션', votes: 54 },
      { id: 'o2', text: '🐾 아기자기 협동 퍼즐 게임', votes: 38 },
      { id: 'o3', text: '📖 감성 비주얼 노벨 스토리', votes: 21 },
    ],
    createdAt: Date.now() - 3600000 * 12,
  },
  {
    id: 'p2',
    question: '다음 창작실 오르골 신곡 분위기는 어떤 게 좋을까요?',
    isOpen: true,
    options: [
      { id: 'o1', text: '🌧️ 비 오는 창가 잔잔한 오르골', votes: 33 },
      { id: 'o2', text: '☀️ 맑은 하늘 산책 일렉트릭 피아노', votes: 29 },
    ],
    createdAt: Date.now() - 3600000 * 4,
  },
];

const DEFAULT_WRITINGS = [
  {
    id: 'w1',
    title: '구름 위 작은 다락방에서 모로시에게',
    category: '에세이',
    summary: '방송을 마치고 조용한 밤에 적어 내려간 하루의 감사 일기',
    content:
      '오늘도 방송에 찾아와 준 모로시들 정말 고마워요.\n화면을 끄고 나면 방 안이 조용해지지만, 채팅창에서 나눈 다정한 인사들 덕분에 마음이 참 따뜻합니다.\n\n하늘색 구름처럼 포근한 공간이 될 수 있도록 앞으로도 천천히, 오래오래 함께 걸어가요.',
    createdAt: Date.now() - 86400000 * 3,
  },
  {
    id: 'w2',
    title: '닌네코 하루의 하늘색 리본 비하인드',
    category: '비하인드',
    summary: '왜 하늘색과 하양, 회색 조합을 가장 좋아하게 되었을까?',
    content:
      '맑은 날 구름이 살짝 떠 있는 하늘을 볼 때 가장 마음이 편해지더라고요.\n그래서 우리 공간도 눈이 편안한 하양과 부드러운 회색, 그리고 포인트가 되는 파스텔 하늘색으로 채워 보았답니다.',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'w3',
    title: '모로시 마을 설정 노트 #01',
    category: '세계관',
    summary: '바쁜 하루 끝에 잠시 쉬어가는 하늘빛 아지트 이야기',
    content:
      '이곳은 누구나 초대장 링크 하나만 있으면 들를 수 있는 작은 마을입니다.\n일정을 확인하고, 투표함에 도장을 찍고, 오르골 음악을 들으며 편하게 쉬다 가세요.',
    createdAt: Date.now() - 3600000 * 8,
  },
];

const DEFAULT_TRACKS = [
  {
    id: 't1',
    title: '하늘빛 오르골 (Sky Music Box)',
    subtitle: '오리지널 데모 · 01:48',
    melodyType: 'skybox',
    audioUrl: '',
    note: '방송 대기 화면과 라디오 엔딩에 쓰려고 만든 맑은 오르골 테마입니다.',
    lyrics: '(연주곡)\n하얀 구름 사이로 스며드는 하늘빛 멜로디,\n오늘 하루도 수고한 모로시에게.',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 't2',
    title: '구름 산책길 (Cloud Walk)',
    subtitle: '일렉트릭 피아노 · 02:05',
    melodyType: 'cloudwalk',
    audioUrl: '',
    note: '주말 오후 게릴라 방송에서 틀어두기 좋은 산뜻한 멜로디예요.',
    lyrics: '(연주곡)\n살랑이는 바람을 따라 걷는 가벼운 발걸음.',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 't3',
    title: '별빛이 머무는 밤 (Starlight Lullaby)',
    subtitle: '자장가 오르골 · 01:55',
    melodyType: 'starlight',
    audioUrl: '',
    note: '밤늦게 홈페이지에 들른 모로시들을 위한 잔잔한 자장가입니다.',
    lyrics: '(연주곡)\n조용한 밤, 창가에 내려앉은 작은 별빛.',
    createdAt: Date.now() - 3600000 * 5,
  },
];

// ============================================================================
// 4. Date, Countdown, Anonymized Token & Calendar Helpers
// ============================================================================
function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayKoreanDayIndex() {
  return (new Date().getDay() + 6) % 7;
}

function getShortAnonToken(uid?: string) {
  if (!uid) return '#GUEST';
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return `#${hash.toString(16).toUpperCase().slice(0, 6).padStart(6, '0')}`;
}

function getNextOccurrenceDate(dayIndex: number, timeStr: string) {
  const match = String(timeStr || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;

  const now = new Date();
  const todayIdx = getTodayKoreanDayIndex();
  const diffDays = (Number(dayIndex) - todayIdx + 7) % 7;

  const target = new Date(now);
  target.setDate(now.getDate() + diffDays);
  target.setHours(hours, minutes, 0, 0);

  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 7);
  }
  return target;
}

function getNextBroadcastCountdown(schedules: typeof DEFAULT_SCHEDULES) {
  if (!Array.isArray(schedules) || schedules.length === 0) return null;
  const now = Date.now();
  let best = null;

  for (const item of schedules) {
    if (item.status === '휴방') continue;
    const target = getNextOccurrenceDate(item.dayIndex, item.time);
    if (!target) continue;
    const diff = target.getTime() - now;
    if (diff > 0 && (!best || diff < best.diff)) {
      best = { item, diff };
    }
  }

  if (!best) return null;
  const totalSec = Math.floor(best.diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted =
    days > 0 ? `${days}일 ${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;

  return {
    dayLabel: best.item.dayLabel,
    title: best.item.title,
    formatted,
  };
}

function formatIcsDateUTC(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function downloadIcsFile(item: (typeof DEFAULT_SCHEDULES)[number], channelName = '닌네코 하루') {
  const start = getNextOccurrenceDate(item.dayIndex, item.time) || new Date(Date.now() + 3600000);
  const end = new Date(start.getTime() + 2 * 3600000);
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NinnekoHaru//Schedule//KR',
    'BEGIN:VEVENT',
    `DTSTART:${formatIcsDateUTC(start)}`,
    `DTEND:${formatIcsDateUTC(end)}`,
    `SUMMARY:[${channelName}] ${item.title}`,
    `DESCRIPTION:${(item.note || '닌네코 하루 방송 일정').replace(/\n/g, '\\n')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ninneko-haru-${item.dayLabel || 'schedule'}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getGoogleCalendarUrl(item: (typeof DEFAULT_SCHEDULES)[number], channelName = '닌네코 하루') {
  const start = getNextOccurrenceDate(item.dayIndex, item.time) || new Date(Date.now() + 3600000);
  const end = new Date(start.getTime() + 2 * 3600000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[${channelName}] ${item.title}`,
    dates: `${formatIcsDateUTC(start)}/${formatIcsDateUTC(end)}`,
    details: item.note || '닌네코 하루 방송 일정',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Inline artwork keeps the mascot sharp at every size.
function StarPin({ x, y, r = 1, turn = 0 }: { x: number; y: number; r?: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r})`} strokeLinejoin="round">
      <path
        d="M-4-16 Q0-24 4-16 L9-8 18-6 Q26-5 20 2 L13 9 14 18 Q15 26 7 22 L0 18 -9 22 Q-17 25-15 16 L-13 8 -21 0 Q-26-6-17-7 L-8-8Z"
        fill="#ffda67"
        stroke="#65517a"
        strokeWidth="3.2"
      />
      <path d="M-12 16L0 10 11 16 11 20 0 14-12 20Z" fill="#ffb451" />
      <path d="M-10-3L-5-4 -1-11" fill="none" stroke="#fff9c2" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}
function CatFace() {
  return (
    <g stroke="#344266" strokeLinejoin="round" strokeLinecap="round" strokeWidth="4.6">
      <path
        d="M-98-28 Q-102-74-86-106 Q-79-121-63-111 Q-40-98-24-80 Q0-85 27-79 Q62-112 81-112 Q95-109 96-48 L99-21 Q119 1 102 32 L111 33 Q111 44 86 55 Q63 77 0 76 Q-60 78-88 54 Q-107 49-112 35 L-103 33 Q-118 4-98-28Z"
        fill="#fffefd"
      />
      <path
        d="M-106 37 Q-62 73 6 62 Q80 65 104 26 L100 34 107 35 Q103 44 85 52 Q61 75-1 73 Q-64 74-86 52 Q-101 47-106 37"
        fill="#e1eaff"
        stroke="none"
      />
      <path
        d="M-84-48 Q-85-81-76-94 Q-71-99-43-73 Q-67-66-84-48M46-72 Q69-95 79-94 Q85-85 84-48 Q66-68 46-72"
        fill="#ffccdb"
        stroke="#db95b0"
        strokeWidth="3"
      />
      <path
        d="M-80-49L-84-63 -75-60 -74-70 -65-63 M80-49L85-63 75-60 75-71 65-63"
        fill="white"
        stroke="#fffefd"
        strokeWidth="3"
      />
      <path
        d="M-30-77 Q-36-70-36-56 Q-29-58-17-65 Q-18-52-28-42 Q-3-45 3-61 Q8-49 26-48 L17-65 36-57 29-76 Q0-84-30-77"
        fill="#dae6fb"
        stroke="none"
      />
      <g stroke="none" fill="#ffbbc9">
        <ellipse cx="-66" cy="26" rx="19" ry="10" />
        <ellipse cx="63" cy="26" rx="19" ry="10" />
      </g>
      <path
        d="M-73 24l-3 5m12-5-3 5m12-5-3 5M55 24l-3 5m12-5-3 5m12-5-3 5"
        stroke="#f285a3"
        strokeWidth="2.7"
      />
      <path d="M-52-25q6-5 13-3 M31-29q9-2 14 3" fill="none" strokeWidth="3.6" />
      <g className="haru-eye-blink">
        <ellipse cx="-43" cy="4" rx="15" ry="21" fill="#2c395f" />
        <path d="M-54 9Q-44 17-32 6Q-35 22-44 22Q-52 22-54 9" fill="#65c8ff" stroke="none" />
        <circle cx="-48" cy="-5" r="6.2" fill="white" stroke="none" />
        <circle cx="-37" cy="4" r="2.8" fill="white" stroke="none" />
      </g>
      <path d="M27 10 Q37-7 55 1 Q41 1 29 10L50 11" strokeWidth="6" fill="#344266" />
      <path d="M-15 19 Q-14 44-2 44 Q10 44 12 19" fill="#ff93a9" />
      <path d="M-22 15Q-15 26-2 15 Q8 28 18 15" fill="white" />
      <path d="M-5 9h5" strokeWidth="5" />
      <path d="M-88 13l-22-6m23 17-27 3M86 11l23-8M87 22l25 2" strokeWidth="3.2" />
      <StarPin x={-74} y={-46} r={0.83} turn={-18} />
      <path d="M-53-49l7-6m0 12 6-6" stroke="#7ba9f6" strokeWidth="4" />
    </g>
  );
}
function HaruSky() {
  return (
    <svg aria-hidden="true" className="sky-scene" viewBox="0 0 620 330" fill="none">
      <defs>
        <linearGradient id="h-cloud" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#e3f3ff" />
        </linearGradient>
        <linearGradient id="h-blue" x1="0" y1="0" x2="0.5" y2="1">
          <stop stopColor="#84deff" />
          <stop offset="1" stopColor="#5084f7" />
        </linearGradient>
        <path id="h-glint" d="M0-13 Q2-2 11 0 Q2 2 0 13 Q-2 2-11 0 Q-2-2 0-13" />
      </defs>
      <g fill="white">
        <path
          className="far-cloud"
          d="M-5 199q5-21 34-21c3-44 61-52 79-21q34-10 46 19q22-1 26 23z"
          opacity=".42"
        />
        <path d="M465 93q7-22 36-20q8-36 53-26q32-65 109-27v73" opacity=".5" />
        <path d="M82 66h79q-2-12-17-12c-7-23-41-23-43 0q-16-1-19 12" opacity=".69" />
        {[
          [52, 105, 1.1],
          [171, 160, 0.65],
          [488, 134, 1.45],
          [534, 24, 0.7],
          [569, 206, 0.73],
          [202, 47, 1],
          [122, 219, 0.7],
          [435, 38, 0.8],
          [456, 195, 0.6],
          [81, 245, 1],
        ].map(([x, y, s]) => (
          <use key={x} href="#h-glint" transform={`translate(${x} ${y}) scale(${s})`} />
        ))}
        {[
          [166, 98],
          [32, 215],
          [449, 89],
          [591, 138],
          [80, 28],
          [198, 203],
          [392, 14],
          [519, 192],
          [132, 124],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r="3" />
        ))}
      </g>
      <path
        d="M22 280Q69 191 167 229Q209 170 293 222L461 235Q482 213 517 225Q546 162 650 193V351H-4Z"
        fill="#d7edff"
      />
      <g stroke="#344266" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M407 240Q475 270 508 202C522 166 569 187 549 223Q520 290 416 282" fill="white" />
        <path d="M529 230l13 7M520 244l11 5" stroke="#d3def6" strokeWidth="8" />
        <path
          d="M388 226C436 209 514 295 552 241L548 267L567 274Q518 303 463 275L408 259"
          fill="url(#h-blue)"
        />
        <path d="M393 211C456 221 488 169 512 169L501 191L521 203C477 206 446 261 391 247Z" fill="#70c6ff" />
        <path d="M475 187l15 24M465 194l14 23" stroke="white" strokeWidth="4" />
        <path d="M252 308Q252 213 331 193Q414 209 428 310" fill="#fffefd" />
        <path d="M261 208Q317 181 405 207L420 223 Q383 259 312 248 Q267 248 249 226Z" fill="url(#h-blue)" />
        <path d="M262 226Q329 251 400 226" stroke="#b9eeff" strokeWidth="5" />
        <circle cx="321" cy="250" r="16" fill="#ffd66c" strokeWidth="3.8" />
        <path d="M307 250h28M322 257v8" strokeWidth="3.2" />
        <circle cx="322" cy="256" r="3.6" stroke="none" fill="#344266" />
        <g transform="translate(326 150) rotate(-7)">
          <path d="M-108 5Q-121-99 0-103Q113-103 111 6" strokeWidth="20" />
          <path d="M-108 5Q-121-99 0-103Q113-103 111 6" strokeWidth="12" stroke="#719dff" />
          <CatFace />
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side},1) rotate(-6 109 0)`}>
              <rect x="96" y="-31" width="28" height="70" rx="14" fill="#647ee0" />
              <rect x="103" y="-25" width="30" height="58" rx="15" fill="#92d9ff" />
              <path d="M119-16q7 1 7 10" stroke="white" strokeWidth="4" />
              <circle cx="119" cy="9" r="7" fill="#5088f4" stroke="none" />
            </g>
          ))}
          <path d="M-117 24Q-113 63-66 56" />
          <rect x="-72" y="49" width="29" height="14" rx="7" fill="#7086d3" />
        </g>
        <g transform="translate(218 208) rotate(-29)">
          <path
            d="M-28 51Q-39 13-33-10Q-30-31-15-27Q-3-48 12-28Q34-34 34-10Q46-4 39 12Q36 38 20 56"
            fill="#fffefd"
          />
          <g fill="#ffafc0" stroke="none">
            <ellipse cx="-18" cy="-7" rx="7" ry="9" />
            <ellipse cx="1" cy="-14" rx="7" ry="10" />
            <ellipse cx="19" cy="-6" rx="7" ry="9" />
            <path d="M-15 14Q1-10 16 15Q28 33 2 28Q-29 35-15 14" />
          </g>
        </g>
        <path d="M158 181l-14-3m20-8-14-12" stroke="#fff" strokeWidth="5" />
      </g>
      <path
        d="M-104 352Q-87 291-5 295Q7 252 66 264Q98 204 168 241Q196 225 226 248Q267 238 295 277Q322 260 352 277Q401 239 443 260Q500 217 542 248Q558 213 603 216L689 224V374Z"
        fill="url(#h-cloud)"
        stroke="white"
        strokeWidth="6"
      />
      <path
        d="M345 281Q337 255 367 246Q406 237 416 265Q425 288 399 289Q389 295 379 290Q351 296 345 281Z"
        fill="white"
        stroke="#344266"
        strokeWidth="4.6"
      />
      <path d="M379 290l-1-12M399 289l-3-12" stroke="#344266" strokeWidth="3.4" strokeLinecap="round" />
      <path
        d="M52 337q32-31 73-24q39-60 101-23q38-15 66 11q28-5 50 36M407 337q29-37 60-28q23-42 68-26q42-48 114-7v61"
        fill="white"
        opacity=".94"
      />
      <StarPin x={121} y={120} turn={17} r={0.82} />
      <StarPin x={559} y={167} turn={-16} r={0.56} />
      <g stroke="#4881d7" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.2">
        <path d="M530 89C549 139 606 127 593 91C579 53 475 30 468-10" stroke="white" strokeDasharray="5 9" />
        <g transform="translate(531 76) rotate(-17)">
          <path d="M-35-4L34-22L10 22L-4 9L-14 16L-15 4Z" fill="white" />
          <path d="M-14 16L-15 4L34-22L-4 9Z" fill="#a3ceff" />
        </g>
      </g>
    </svg>
  );
}
function ChannelIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      {id === 'chzzk' ? (
        <path fill="#05e9a1" d="M6 2h15l-7 8h7L7 23l3-10H3l6-7H4Z" />
      ) : id === 'youtube' ? (
        <>
          <rect x="0" y="4" width="24" height="16" rx="5" fill="#f32740" />
          <path fill="white" d="M10 8l6 4-6 4Z" />
        </>
      ) : id === 'cafe' ? (
        <path
          fill="#00b963"
          fillRule="evenodd"
          d="M1 8H18C26 7 26 18 17 18Q15 22 10 22Q1 22 1 11ZM18 11v4Q23 13 20 11ZM9 6Q7 0 14 1Q14 6 9 6M8 6Q4 7 4 3Q8 2 8 6"
        />
      ) : id === 'twitter' ? (
        <path
          fill="#17233e"
          fillRule="evenodd"
          d="M2 2h6.4l5 6.9L19.5 2H22l-7.5 8.5L22.5 22H16L10.5 14.3L3.8 22H1.3l8-9.2ZM5.5 4l11.6 16h2L7.3 4Z"
        />
      ) : (
        <path stroke="currentColor" strokeWidth="2" fill="none" d="M6 18L18 6M6 6H18V18" />
      )}
    </svg>
  );
}

const tidy = (title: string) => title.replace(/^(?:🩵|🔒|🎵)\s*/u, '');
const shortDate = (value: number) => {
  const d = new Date(value);
  return Number.isNaN(+d)
    ? ''
    : [d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('.');
};
type Viewer = {
  fortuneDate: string;
  fortune: (typeof FORTUNES)[number] | null;
  stamps: string[];
  votedPolls: Record<string, string>;
};
export default function App() {
  // Firebase Auth User
  const [user, setUser] = useState<import('firebase/auth').User | null>(null);
  const seededRef = useRef(false);

  // Navigation & UI
  const [activeTab, setActiveTab] = useState('home'); // home | schedule | notices | polls | studio
  const [studioSubTab, setStudioSubTab] = useState('writing'); // writing | music
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [floatingHearts, setFloatingHearts] = useState<number[]>([]);

  // Shared Firestore State
  const [channelConfig, setChannelConfig] = useState(DEFAULT_CHANNEL_CONFIG);
  const [schedules, setSchedules] = useState(DEFAULT_SCHEDULES);
  const [notices, setNotices] = useState(DEFAULT_NOTICES);
  const [polls, setPolls] = useState(DEFAULT_POLLS);
  const [writings, setWritings] = useState(DEFAULT_WRITINGS);
  const [tracks, setTracks] = useState(DEFAULT_TRACKS);

  // Anonymous Viewer State (Privacy-Safe, Stored in Private Anonymous Firestore Doc)
  const [viewerState, setViewerState] = useState<Viewer>({
    fortuneDate: '',
    fortune: null,
    stamps: [],
    votedPolls: {},
  });

  // Modals & Filters
  const [selectedNotice, setSelectedNotice] = useState<(typeof DEFAULT_NOTICES)[number] | null>(null);
  const [noticeFilter, setNoticeFilter] = useState('전체');
  const [noticeSearch, setNoticeSearch] = useState('');
  const [selectedWriting, setSelectedWriting] = useState<(typeof DEFAULT_WRITINGS)[number] | null>(null);
  const [readerFontSize, setReaderFontSize] = useState('M'); // S | M | L
  const [writingFilter, setWritingFilter] = useState('전체');
  const [writingSearch, setWritingSearch] = useState('');
  const [pollHumanChecked, setPollHumanChecked] = useState<Record<string, boolean>>({});
  const [recentStampedPoll, setRecentStampedPoll] = useState<string | null>(null);

  // Audio Player State
  const [currentTrack, setCurrentTrack] = useState<(typeof DEFAULT_TRACKS)[number] | null>(null);
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [expandedLyricsId, setExpandedLyricsId] = useState<string | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement>(null);

  // Countdown Tick
  const [nowTick, setNowTick] = useState(Date.now());

  // Admin Modals & Forms
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [adminSection, setAdminSection] = useState('basic'); // basic | schedule | notices | polls | studio

  const [editBubble, setEditBubble] = useState('');
  const [editNextCustom, setEditNextCustom] = useState('');
  const [editLinks, setEditLinks] = useState(DEFAULT_CHANNEL_CONFIG.links);
  const [newSched, setNewSched] = useState({ dayIndex: 0, time: '20:00', title: '', status: '예정', note: '' });
  const [newNotice, setNewNotice] = useState({ title: '', category: '이벤트', content: '', pinned: false });
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollOptions, setNewPollOptions] = useState(['', '']);
  const [newWriting, setNewWriting] = useState({ title: '', category: '에세이', summary: '', content: '' });
  const [newTrack, setNewTrack] = useState({
    title: '',
    subtitle: '',
    melodyType: 'skybox',
    audioUrl: '',
    note: '',
    lyrics: '',
  });

  // Toast helper
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 2500);
  };

  const playSfx = (type = 'bloop') => {
    audioEngine.playSfx(type);
  };

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // ============================================================================
  // Firebase Auth Effect
  // ============================================================================
  useEffect(() => {
    if (preview) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Auth error:', err);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  // ============================================================================
  // Firestore Real-Time Listeners
  // ============================================================================
  useEffect(() => {
    if (!user) return;
    const basePublic = ['artifacts', appId, 'public', 'data'] as const;
    const unsubs: Array<() => void> = [];

    // 1. Config
    const configRef = doc(db, ...basePublic, 'config', 'channel');
    unsubs.push(
      onSnapshot(
        configRef,
        async (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            // Migrate away from legacy discord link if present in existing Firestore doc
            const hasLegacyDiscord =
              Array.isArray(data.links) &&
              data.links.some((l) => l.id === 'discord' || (l.url && l.url.includes('discord.com')));
            const resolvedLinks =
              hasLegacyDiscord || !Array.isArray(data.links) || data.links.length === 0
                ? DEFAULT_CHANNEL_CONFIG.links
                : data.links;
            setChannelConfig((prev) => ({ ...prev, ...data, links: resolvedLinks }));
            setEditBubble(data.speechBubble || '');
            setEditNextCustom(data.nextBroadcastCustom || '');
            setEditLinks(resolvedLinks);
          } else if (!seededRef.current) {
            seededRef.current = true;
            try {
              await setDoc(configRef, DEFAULT_CHANNEL_CONFIG);
              for (const s of DEFAULT_SCHEDULES) await setDoc(doc(db, ...basePublic, 'schedules', s.id), s);
              for (const n of DEFAULT_NOTICES) await setDoc(doc(db, ...basePublic, 'notices', n.id), n);
              for (const p of DEFAULT_POLLS) await setDoc(doc(db, ...basePublic, 'polls', p.id), p);
              for (const w of DEFAULT_WRITINGS) await setDoc(doc(db, ...basePublic, 'writings', w.id), w);
              for (const t of DEFAULT_TRACKS) await setDoc(doc(db, ...basePublic, 'tracks', t.id), t);
            } catch (e) {
              console.error('Seed error:', e);
            }
          }
        },
        (err) => console.error('Config snapshot error:', err),
      ),
    );

    // 2. Schedules
    unsubs.push(
      onSnapshot(
        collection(db, ...basePublic, 'schedules'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as typeof DEFAULT_SCHEDULES;
            list.sort((a, b) => (a.dayIndex ?? 0) - (b.dayIndex ?? 0));
            setSchedules(list);
          }
        },
        (err) => console.error('Schedules error:', err),
      ),
    );

    // 3. Notices
    unsubs.push(
      onSnapshot(
        collection(db, ...basePublic, 'notices'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as typeof DEFAULT_NOTICES;
            list.sort((a, b) => {
              if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
              return (b.createdAt || 0) - (a.createdAt || 0);
            });
            setNotices(list);
          }
        },
        (err) => console.error('Notices error:', err),
      ),
    );

    // 4. Polls
    unsubs.push(
      onSnapshot(
        collection(db, ...basePublic, 'polls'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as typeof DEFAULT_POLLS;
            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            setPolls(list);
          }
        },
        (err) => console.error('Polls error:', err),
      ),
    );

    // 5. Writings
    unsubs.push(
      onSnapshot(
        collection(db, ...basePublic, 'writings'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as typeof DEFAULT_WRITINGS;
            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            setWritings(list);
          }
        },
        (err) => console.error('Writings error:', err),
      ),
    );

    // 6. Tracks
    unsubs.push(
      onSnapshot(
        collection(db, ...basePublic, 'tracks'),
        (snap) => {
          if (!snap.empty) {
            const list = snap.docs.map((d) => ({ ...d.data(), id: d.id })) as typeof DEFAULT_TRACKS;
            list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
            setTracks(list);
          }
        },
        (err) => console.error('Tracks error:', err),
      ),
    );

    // 7. Anonymous Viewer Private State (No personal info)
    const viewerRef = doc(db, 'artifacts', appId, 'users', user.uid, 'moroshiState', 'main');
    unsubs.push(
      onSnapshot(
        viewerRef,
        (snap) => {
          if (snap.exists()) {
            setViewerState((prev) => ({ ...prev, ...snap.data() }));
          }
        },
        (err) => console.error('Viewer state error:', err),
      ),
    );

    return () => unsubs.forEach((u) => u());
  }, [user]);

  const saveViewerState = async (updated: Viewer) => {
    setViewerState(updated);
    if (!user) return;
    try {
      const viewerRef = doc(db, 'artifacts', appId, 'users', user.uid, 'moroshiState', 'main');
      await setDoc(viewerRef, updated, { merge: true });
    } catch (err) {
      console.error('Save viewer state error:', err);
    }
  };

  // ============================================================================
  // Audio Playback
  // ============================================================================
  const playTrack = (track: (typeof DEFAULT_TRACKS)[number]) => {
    if (currentTrack?.id === track.id && isPlayingTrack) {
      stopTrack();
      return;
    }
    audioEngine.stopMelody();
    if (htmlAudioRef.current) htmlAudioRef.current.pause();

    setCurrentTrack(track);
    setIsPlayingTrack(true);

    if (track.audioUrl && track.audioUrl.trim() !== '') {
      if (htmlAudioRef.current) {
        htmlAudioRef.current.src = track.audioUrl;
        htmlAudioRef.current.play().catch(() => {
          triggerToast('외부 음원 재생이 어려워 오르골 모드로 재생해요 🎵');
          audioEngine.startMelody('skybox');
        });
      }
    } else {
      audioEngine.startMelody(track.melodyType || 'skybox');
    }
  };

  const stopTrack = () => {
    audioEngine.stopMelody();
    if (htmlAudioRef.current) htmlAudioRef.current.pause();
    setIsPlayingTrack(false);
  };

  const cycleTrack = (dir = 1) => {
    if (!tracks.length) return;
    const idx = tracks.findIndex((t) => t.id === currentTrack?.id);
    const nextIdx = idx === -1 ? 0 : (idx + dir + tracks.length) % tracks.length;
    playTrack(tracks[nextIdx]);
  };

  useEffect(() => () => audioEngine.stopMelody(), []);

  // ============================================================================
  // Viewer Interactions
  // ============================================================================
  const toggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    audioEngine.sfxEnabled = next;
    if (next) {
      audioEngine.playSfx('chime');
      triggerToast('효과음이 켜졌어요 🔊');
    } else {
      triggerToast('효과음이 꺼졌어요 🔇');
    }
  };

  const handleShareLink = async () => {
    playSfx('bloop');
    if (location.protocol === 'file:') return triggerToast('미리보기는 HTML 파일로 공유해 주세요.');
    try {
      await navigator.clipboard.writeText(window.location.href);
      triggerToast('닌네코 하루 홈페이지 링크가 복사되었어요! 🔗');
    } catch {
      triggerToast('주소창의 링크를 복사해 공유해 주세요!');
    }
  };

  const handleDrawFortune = () => {
    playSfx('chime');
    const today = getTodayDateString();
    if (viewerState.fortuneDate === today && viewerState.fortune) {
      triggerToast('오늘의 모로시 운세는 이미 뽑았어요! 내일 또 만나요 ☁️');
      return;
    }
    const picked = FORTUNES[Math.floor(Math.random() * FORTUNES.length)];
    saveViewerState({ ...viewerState, fortuneDate: today, fortune: picked });
    triggerToast(`오늘의 운세: ${picked.grade}`);
  };

  const handleStampAttendance = () => {
    playSfx('stamp');
    const today = getTodayDateString();
    const list = viewerState.stamps || [];
    if (list.includes(today)) {
      triggerToast('오늘 모로시 출석 도장은 이미 찍었어요! 🐾');
      return;
    }
    const nextStamps = list.length >= 7 ? [today] : [...list, today];
    saveViewerState({ ...viewerState, stamps: nextStamps });
    triggerToast(`모로시 출석 도장 꾹! (${nextStamps.length}/7) 🐾`);
  };

  const handleCheerHeart = async () => {
    playSfx('heart');
    const id = Date.now() + Math.random();
    setFloatingHearts((prev) => [...prev, id]);
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h !== id));
    }, 850);

    setChannelConfig((prev) => ({ ...prev, cheerHearts: (prev.cheerHearts || 0) + 1 }));
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'channel'), {
        cheerHearts: increment(1),
      });
    } catch (err) {
      console.error('Heart update error:', err);
    }
  };

  const handleVote = async (poll: (typeof DEFAULT_POLLS)[number], optionId: string) => {
    if (!poll.isOpen) {
      triggerToast('마감된 투표예요.');
      return;
    }
    if (viewerState.votedPolls?.[poll.id]) {
      triggerToast('이미 소중한 한 표를 행사했어요! 🐾');
      return;
    }
    if (!pollHumanChecked[poll.id]) {
      playSfx('bloop');
      triggerToast('먼저 "투표할 준비가 됐어요"를 체크해 주세요!');
      return;
    }

    playSfx('stamp');
    setRecentStampedPoll(poll.id);
    setTimeout(() => setRecentStampedPoll(null), 1100);

    const updatedOptions = poll.options.map((opt) =>
      opt.id === optionId ? { ...opt, votes: (opt.votes || 0) + 1 } : opt,
    );

    saveViewerState({
      ...viewerState,
      votedPolls: { ...(viewerState.votedPolls || {}), [poll.id]: optionId },
    });

    if (preview) {
      setPolls((list) => list.map((p) => (p.id === poll.id ? { ...p, options: updatedOptions } : p)));
      return;
    }
    if (!user) return;
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'polls', poll.id), {
        options: updatedOptions,
      });
      triggerToast('모로시 투표함에 도장을 꾹 찍었어요! 🩵');
    } catch (err) {
      console.error('Vote error:', err);
    }
  };

  // ============================================================================
  // UI gate only. Production access must be verified by the backend.
  // Admin Actions
  // ============================================================================
  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === '1234') {
      playSfx('chime');
      setShowPinModal(false);
      setPinInput('');
      setPinError('');
      setEditBubble(channelConfig.speechBubble || '');
      setEditNextCustom(channelConfig.nextBroadcastCustom || '');
      setShowAdminPanel(true);
    } else {
      playSfx('stamp');
      setPinError('PIN이 일치하지 않아요.');
    }
  };

  const adminUpdateConfig = async (patch: Partial<typeof DEFAULT_CHANNEL_CONFIG>) => {
    playSfx('bloop');
    const merged = { ...channelConfig, ...patch };
    setChannelConfig(merged);
    if (!user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'config', 'channel'), merged, { merge: true });
      triggerToast('실시간으로 반영되었어요! ✨');
    } catch (err) {
      console.error('Admin config error:', err);
    }
  };

  const adminAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSched.title.trim()) return;
    playSfx('chime');
    const item = {
      dayIndex: Number(newSched.dayIndex),
      dayLabel: DAYS_KR[Number(newSched.dayIndex)] || '월',
      time: newSched.time || '-',
      title: newSched.title.trim(),
      status: newSched.status,
      note: newSched.note.trim(),
    };
    if (user) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'schedules'), item);
    } else if (preview) {
      setSchedules((v) => [{ id: String(Date.now()), ...item }, ...v].sort((a, b) => a.dayIndex - b.dayIndex));
    }
    setNewSched({ dayIndex: 0, time: '20:00', title: '', status: '예정', note: '' });
    triggerToast('새 일정이 등록되었어요!');
  };

  const adminCycleScheduleStatus = async (s: (typeof DEFAULT_SCHEDULES)[number]) => {
    const order = ['예정', 'LIVE', '게릴라', '휴방'];
    const next = order[(order.indexOf(s.status) + 1) % order.length];
    playSfx('bloop');
    if (preview) return setSchedules((v) => v.map((it) => (it.id === s.id ? { ...it, status: next } : it)));
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'schedules', s.id), { status: next });
  };

  const adminDeleteDoc = async (colName: string, id: string) => {
    playSfx('stamp');
    if (preview) {
      const keep = (entry: { id: string }) => entry.id !== id;
      if (colName === 'schedules') setSchedules((v) => v.filter(keep));
      if (colName === 'notices') setNotices((v) => v.filter(keep));
      if (colName === 'polls') setPolls((v) => v.filter(keep));
      if (colName === 'writings') setWritings((v) => v.filter(keep));
      if (colName === 'tracks') setTracks((v) => v.filter(keep));
      return;
    }
    if (!user) return;
    await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', colName, id));
    triggerToast('삭제되었어요.');
  };

  const adminAddNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNotice.title.trim() || !newNotice.content.trim()) return;
    playSfx('chime');
    if (user) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'notices'), {
        ...newNotice,
        createdAt: Date.now(),
      });
    } else if (preview) {
      setNotices((v) =>
        [
          {
            id: String(Date.now()),
            ...{
              ...newNotice,
              createdAt: Date.now(),
            },
          },
          ...v,
        ].sort((a, b) => Number(b.pinned) - Number(a.pinned)),
      );
    }
    setNewNotice({ title: '', category: '이벤트', content: '', pinned: false });
    triggerToast('공지가 등록되었어요!');
  };

  const adminTogglePinNotice = async (notice: (typeof DEFAULT_NOTICES)[number]) => {
    playSfx('bloop');
    if (preview)
      return setNotices((v) =>
        v
          .map((it) => (it.id === notice.id ? { ...it, pinned: !it.pinned } : it))
          .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt),
      );
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'notices', notice.id), {
      pinned: !notice.pinned,
    });
  };

  const adminAddPoll = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOpts = newPollOptions.map((o) => o.trim()).filter(Boolean);
    if (!newPollQuestion.trim() || validOpts.length < 2) {
      triggerToast('질문과 선택지를 2개 이상 입력해 주세요.');
      return;
    }
    playSfx('chime');
    const options = validOpts.map((text, idx) => ({ id: `o${idx + 1}`, text, votes: 0 }));
    if (user) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'polls'), {
        question: newPollQuestion.trim(),
        isOpen: true,
        options,
        createdAt: Date.now(),
      });
    } else if (preview) {
      setPolls((v) => [
        {
          id: String(Date.now()),
          ...{
            question: newPollQuestion.trim(),
            isOpen: true,
            options,
            createdAt: Date.now(),
          },
        },
        ...v,
      ]);
    }
    setNewPollQuestion('');
    setNewPollOptions(['', '']);
    triggerToast('새 모로시 투표가 열렸어요!');
  };

  const adminTogglePollOpen = async (poll: (typeof DEFAULT_POLLS)[number]) => {
    playSfx('bloop');
    if (preview)
      return setPolls((v) => v.map((it) => (it.id === poll.id ? { ...it, isOpen: !it.isOpen } : it)));
    if (!user) return;
    await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'polls', poll.id), {
      isOpen: !poll.isOpen,
    });
  };

  const adminAddWriting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWriting.title.trim() || !newWriting.content.trim()) return;
    playSfx('chime');
    if (user) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'writings'), {
        ...newWriting,
        createdAt: Date.now(),
      });
    } else if (preview) {
      setWritings((v) => [
        {
          id: String(Date.now()),
          ...{
            ...newWriting,
            createdAt: Date.now(),
          },
        },
        ...v,
      ]);
    }
    setNewWriting({ title: '', category: '에세이', summary: '', content: '' });
    triggerToast('창작실 서재에 새 글이 올라갔어요!');
  };

  const adminAddTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrack.title.trim()) return;
    playSfx('chime');
    if (user) {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'tracks'), {
        ...newTrack,
        subtitle: newTrack.subtitle.trim() || (newTrack.audioUrl ? '외부 음원' : '오르골 멜로디'),
        createdAt: Date.now(),
      });
    } else if (preview) {
      setTracks((v) => [
        {
          id: String(Date.now()),
          ...{
            ...newTrack,
            subtitle: newTrack.subtitle.trim() || (newTrack.audioUrl ? '외부 음원' : '오르골 멜로디'),
            createdAt: Date.now(),
          },
        },
        ...v,
      ]);
    }
    setNewTrack({ title: '', subtitle: '', melodyType: 'skybox', audioUrl: '', note: '', lyrics: '' });
    triggerToast('오르골 음악룸에 새 곡이 추가되었어요!');
  };

  // ============================================================================
  // Computed Values
  // ============================================================================

  const statusInfo =
    LIVE_STATUS_STYLES[channelConfig.liveStatus as keyof typeof LIVE_STATUS_STYLES] ||
    LIVE_STATUS_STYLES['방송 예정'];
  const todayIdx = getTodayKoreanDayIndex();
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul';
  const anonToken = getShortAnonToken(user?.uid);

  const countdown = useMemo(
    () => getNextBroadcastCountdown(schedules),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [schedules, nowTick],
  );

  const upcomingTwo = useMemo(
    () =>
      schedules
        .filter((item) => item.status !== '휴방')
        .map((item) => ({ item, date: getNextOccurrenceDate(item.dayIndex, item.time) }))
        .filter(
          (entry): entry is { item: (typeof DEFAULT_SCHEDULES)[number]; date: Date } => entry.date !== null,
        )
        .sort((a, b) => +a.date - +b.date)
        .slice(0, 2),
    [schedules, nowTick],
  );
  const activePollPreview = polls.find((p) => p.isOpen);
  const stamps = viewerState.stamps || [];
  const checkedIn = stamps.includes(getTodayDateString());
  const fortune = viewerState.fortuneDate === getTodayDateString() ? viewerState.fortune : null;
  const filteredNotices = useMemo(() => {
    const q = noticeSearch.trim().toLowerCase();
    return notices.filter((n) => {
      const catOk = noticeFilter === '전체' || n.category === noticeFilter;
      const qOk = !q || n.title.toLowerCase().includes(q) || (n.content || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [notices, noticeFilter, noticeSearch]);

  const filteredWritings = useMemo(() => {
    const q = writingSearch.trim().toLowerCase();
    return writings.filter((w) => {
      const catOk = writingFilter === '전체' || w.category === writingFilter;
      const qOk =
        !q ||
        w.title.toLowerCase().includes(q) ||
        (w.summary || '').toLowerCase().includes(q) ||
        (w.content || '').toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [writings, writingFilter, writingSearch]);

  const navItems = [
    { id: 'home', label: '홈', icon: Home },
    { id: 'schedule', label: '방송 일정', icon: Calendar },
    { id: 'notices', label: '공지', icon: Megaphone },
    { id: 'polls', label: '투표', icon: Vote },
    { id: 'studio', label: '창작실', icon: Sparkles },
  ];

  function go(id: string) {
    playSfx();
    setToastMsg('');
    setActiveTab(id);
    window.scrollTo(0, 0);
  }
  const navigation = navItems.map(({ id, icon: Icon, label }) => (
    <button key={id} aria-current={activeTab === id ? 'page' : undefined} onClick={() => go(id)}>
      <Icon aria-hidden="true" />
      {label}
    </button>
  ));
  const dialogOpen = Boolean(showAdminPanel || showPinModal || selectedWriting || selectedNotice);
  useEffect(() => {
    if (!dialogOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>('.haru [role=dialog]');
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:enabled,input:enabled,select:enabled,textarea:enabled,a[href]',
        ) || [],
      );
    if (!dialog?.contains(document.activeElement)) controls()[0]?.focus({ preventScroll: true });
    function keyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSelectedNotice(null);
        setSelectedWriting(null);
        setShowPinModal(false);
        setShowAdminPanel(false);
        setPinInput('');
        setPinError('');
      }
      if (e.key === 'Tab') {
        const all = controls();
        const first = all[0],
          last = all[all.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    window.addEventListener('keydown', keyDown);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener('keydown', keyDown);
      previous?.focus({ preventScroll: true });
    };
  }, [dialogOpen, showAdminPanel]);
  return (
    <div
      lang="ko"
      className={`haru relative min-h-screen ${currentTrack ? 'pb-40 md:pb-24' : 'pb-24 md:pb-6'}`}
    >
      <style>{`
        @import url("https://fonts.googleapis.com/css2?family=Jua&family=Noto+Sans+KR:wght@400;500;600;700;800&display=swap");
        .haru {
          --ink: #23345b;
          --muted: #617395;
          --accent: #386bd8;
          --line: #e4ebf7;
          --display: "Jua", "Noto Sans KR Variable", "Noto Sans KR", sans-serif;
          color: var(--ink);
          font:
            500 15px/1.55 "Noto Sans KR Variable",
            "Noto Sans KR",
            "Apple SD Gothic Neo",
            "Malgun Gothic",
            sans-serif;
          letter-spacing: -0.025em;
          word-break: keep-all;
          overflow-wrap: anywhere;
          background: #f5f8ff radial-gradient(#ccdef777 1px, transparent 1px) 50% 0/24px 24px;
        }
        .haru :where(a, button) {
          touch-action: manipulation;
          transition:
            color 0.18s,
            background 0.18s,
            box-shadow 0.18s,
            transform 0.18s;
          letter-spacing: inherit;
        }
        .haru button:not(:disabled):active,
        .haru a:active {
          transform: scale(0.98);
        }
        .haru :is(button, a, input, textarea, select):focus-visible {
          outline: 3px solid #416ee7;
          outline-offset: 3px;
        }
        .haru button:disabled {
          cursor: default;
        }
        .h-wrap {
          width: min(1112px, 92%);
          margin: auto;
        }
        .h-top {
          position: sticky;
          top: 0;
          z-index: 31;
          background: #fffffffa;
          border-bottom: 1px solid #e5ebf7;
        }
        .h-row,
        .h-logo,
        .h-nav,
        .h-tools,
        .h-nav button,
        .h-heading,
        .h-heading h2,
        .h-heading button,
        .h-status,
        .h-links,
        .h-links a,
        .event,
        .event-title > span,
        .news,
        .news span,
        .h-poll,
        .h-poll strong,
        .h-poll small,
        .h-games h3,
        .h-games button,
        .h-foot {
          display: flex;
          align-items: center;
        }
        .h-row,
        .h-heading,
        .h-foot {
          justify-content: space-between;
        }
        .h-row {
          height: 76px;
          position: relative;
        }
        .h-logo {
          gap: 10px;
          font: 26px var(--display);
          white-space: nowrap;
        }
        .h-logo svg {
          width: 45px;
          transform: rotate(-5deg);
        }
        .h-nav {
          position: absolute;
          left: 50%;
          transform: translateX(-50%);
          gap: 6px;
        }
        .h-nav button {
          gap: 7px;
          color: #576883;
          white-space: nowrap;
          font-size: 15px;
          font-weight: 700;
          padding: 10px 17px;
          border-radius: 15px;
          justify-content: center;
        }
        .h-nav button svg,
        .h-tools svg {
          width: 19px;
          height: 19px;
          stroke-width: 2.2;
        }
        .h-nav button[aria-current],
        .h-tools button[aria-pressed="true"] {
          background: #e6f0ff;
          color: #295fd0;
        }
        .h-tools {
          gap: 10px;
        }
        .h-tools button {
          width: 41px;
          height: 41px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #f2f6fd;
          color: #405777;
        }
        .h-main {
          padding-top: 28px;
        }
        .lounge {
          display: grid;
          gap: 22px;
          grid-template-columns: minmax(0, 1fr);
        }
        .sky-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          border-radius: 32px;
          padding: 36px 4.6%;
          min-height: 310px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          background:
            radial-gradient(ellipse at 12% 108%, #ffffff 0, transparent 50%),
            linear-gradient(108deg, #ddf4ff, #b6e3ff 50%, #84bdff);
          box-shadow:
            inset 0 0 0 1px #82a9dc24,
            0 7px 21px #6184c30b;
        }
        .sky-card:before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -2;
          background:
            radial-gradient(ellipse 90px 60px at 4% 103%, white 99%, transparent),
            radial-gradient(ellipse 110px 56px at 14% 107%, white 99%, transparent),
            radial-gradient(ellipse 140px 58px at 36% 111%, white 99%, transparent),
            radial-gradient(ellipse 90px 52px at 24% 108%, white 99%, transparent);
          opacity: 0.78;
        }
        .sky-scene {
          position: absolute;
          z-index: -1;
          bottom: -1px;
          right: 0;
          width: 54%;
          height: auto;
          overflow: visible;
          pointer-events: none;
        }
        .sky-card[data-mood="night"] {
          background: linear-gradient(112deg, #1e305b, #37528e 56%, #706fcb);
          color: white;
        }
        .sky-card[data-mood="night"] p {
          color: #e2edff;
        }
        .sky-card[data-mood="night"]:before {
          opacity: 0.07;
        }
        .sky-card[data-mood="cloud"] {
          background: linear-gradient(108deg, #f6ecff, #dfddff, #99c7f8);
        }
        .sky-copy {
          max-width: 52%;
        }
        .h-status {
          width: max-content;
          gap: 7px;
          font-size: 13px;
          font-weight: 700;
          color: #2856b4;
          border-radius: 22px;
          background: #ffffffde;
          padding: 5px 13px;
        }
        .h-status i,
        .h-poll i {
          background: #5384f7;
          border-radius: 50%;
          width: 8px;
          height: 8px;
        }
        .h-status[data-status="LIVE"] {
          color: #cb3054;
        }
        .h-status[data-status="LIVE"] i {
          background: #ff486b;
        }
        .h-status[data-status="휴방"] {
          color: #53617d;
        }
        .h-status[data-status="휴방"] i {
          background: #8a99ad;
        }
        .sky-copy h1 {
          font: clamp(45px, 5vw, 64px)/1.16 var(--display);
          letter-spacing: -0.038em;
          margin: 15px 0 6px;
          position: relative;
          width: fit-content;
        }
        .sky-copy h1 svg {
          position: absolute;
          top: 2px;
          left: calc(100% + 13px);
          color: #4d8ff0;
          width: 0.56em;
          height: 0.56em;
          transform: rotate(23deg);
        }
        .sky-copy p {
          font-size: 16px;
          color: #3b557b;
          line-height: 1.75;
          white-space: pre-line;
          max-width: 100%;
        }
        .h-links {
          gap: 10px;
          margin-top: 26px;
          flex-wrap: wrap;
        }
        .h-links a {
          height: 46px;
          border-radius: 15px;
          justify-content: center;
          gap: 8px;
          background: white;
          padding: 0 17px;
          font-weight: 700;
          font-size: 15px;
          color: var(--ink);
          box-shadow:
            0 3px 8px #3761af10,
            0 2px 0 #5586c521;
        }
        .h-links [data-id="chzzk"] {
          background: #243457;
          color: white;
          padding: 0 19px;
        }
        .h-links [data-id="twitter"] {
          padding: 0;
          width: 46px;
        }
        .h-board,
        .h-games {
          display: grid;
          grid-template-columns: 1.06fr 1fr;
          gap: 22px;
        }
        .h-card,
        .h-poll {
          background: white;
          border: 1px solid var(--line);
          border-radius: 25px;
          padding: 22px 26px;
          min-width: 0;
          box-shadow:
            0 4px 14px #384c8308,
            0 1px 2px #384c8305;
        }
        .h-heading {
          gap: 5px;
          margin-bottom: 13px;
        }
        .h-heading h2 {
          font: 24px/1.4 var(--display);
          gap: 10px;
        }
        .h-heading h2 svg {
          color: #4782ec;
          width: 24px;
          height: 24px;
          stroke-width: 2.3;
        }
        .news-card h2 svg {
          color: #f08b61;
          transform: rotate(-10deg);
        }
        .h-heading button {
          font-size: 13px;
          font-weight: 600;
          color: var(--muted);
          padding: 7px 0 7px 8px;
          gap: 1px;
        }
        .h-heading button svg {
          width: 16px;
          height: 16px;
        }
        .event,
        .news {
          width: 100%;
          text-align: left;
          gap: 16px;
        }
        .event {
          padding: 11px 14px;
          border-radius: 16px;
        }
        .event + .event {
          margin-top: 5px;
        }
        .event:first-of-type {
          background: #edf5ff;
        }
        .event > svg {
          margin-left: auto;
          color: #7186ab;
          flex-shrink: 0;
        }
        .event-date {
          background: #f1f5fc;
          color: #5b6f91;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-radius: 13px;
          min-width: 64px;
          height: 56px;
          font-size: 12px;
          font-weight: 600;
        }
        .event:first-of-type .event-date {
          color: white;
          background: linear-gradient(145deg, #649fff, #4174e9);
        }
        .event-date b {
          font:
            bold 17px/1.3 Arial,
            sans-serif;
        }
        .event-title {
          min-width: 0;
        }
        .event-title > span {
          gap: 12px;
          margin-bottom: 2px;
        }
        .event-title strong {
          font: 700 16px/1.5 Arial;
          color: #566c90;
        }
        .event:first-of-type strong {
          color: #356bd3;
        }
        .remaining {
          display: flex;
          align-items: center;
          gap: 4px;
          color: #3563be;
          font-size: 13px;
          font-variant-numeric: tabular-nums;
        }
        .event-title > b,
        .news b {
          font-weight: 600;
          font-size: 16px;
          display: block;
        }
        .news {
          gap: 13px;
          min-height: 55px;
          padding: 8px 0;
        }
        .news + .news {
          border-top: 1px dashed #dfe7f3;
        }
        .news span {
          font-size: 12px;
          line-height: 26px;
          min-width: 57px;
          border-radius: 9px;
          justify-content: center;
          gap: 3px;
          color: #5b6b86;
          background: #f0f4fa;
          font-weight: 700;
        }
        .news [data-kind="고정"] {
          color: #c04e64;
          background: #fff0f3;
        }
        .news [data-kind="콘텐츠"] {
          color: #7253bd;
          background: #f2edff;
        }
        .news [data-kind="이벤트"] {
          color: #3466be;
          background: #ebf4ff;
        }
        .news b {
          font-size: 15px;
        }
        .news time {
          font: 500 13px Arial;
          color: var(--muted);
          margin-left: auto;
        }
        .h-poll {
          gap: 20px;
          text-align: left;
          background: linear-gradient(105deg, #eceaff, #f5f2ff 74%, #e8e1ff);
          border-color: #e3dfff;
          padding: 14px 30px;
        }
        .h-poll small {
          font-size: 13px;
          font-weight: 700;
          color: #7053c3;
          gap: 8px;
        }
        .h-poll i {
          width: 3px;
          height: 3px;
          background: currentColor;
        }
        .h-poll b {
          font: 21px/1.5 var(--display);
          display: block;
          margin-top: 3px;
        }
        .h-poll strong {
          flex: none;
          margin-left: auto;
          color: white;
          background: #7559cf;
          padding: 12px 17px 12px 21px;
          gap: 7px;
          border-radius: 14px;
          font-size: 14px;
        }
        .h-daily {
          margin-top: 9px;
        }
        .h-daily > .h-heading {
          margin-left: 5px;
        }
        .h-games {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .h-games section {
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 18px;
          justify-content: space-between;
          --tone: #7750c2;
          --soft: #f3eeff;
        }
        .h-games section:nth-child(2) {
          --tone: #3367cc;
          --soft: #eaf3ff;
        }
        .h-games section:last-child {
          --tone: #c1466c;
          --soft: #ffedf4;
        }
        .h-games h3 {
          font: 20px var(--display);
          gap: 8px;
        }
        .h-games h3 > svg {
          width: 20px;
          color: var(--tone);
        }
        .h-games small {
          margin-left: auto;
          font: 700 14px Arial;
          color: var(--tone);
        }
        .h-games p,
        .h-empty {
          font-size: 14px;
          line-height: 1.7;
          color: var(--muted);
        }
        .h-games p strong {
          font: bold 26px Arial;
          color: var(--tone);
          margin-right: 5px;
        }
        .h-games button {
          border-radius: 13px;
          background: var(--soft);
          color: var(--tone);
          height: 44px;
          font-size: 14px;
          justify-content: center;
          gap: 7px;
          font-weight: 700;
        }
        .h-games button:disabled {
          background: #f4f6fa;
          color: #65758d;
        }
        .h-stamps {
          display: flex;
          gap: 4px;
          justify-content: space-between;
        }
        .h-stamps span {
          width: 13%;
          max-width: 36px;
          aspect-ratio: 1;
          border-radius: 50%;
          display: grid;
          place-items: center;
          border: 1px dashed #b4cae3;
          color: var(--muted);
          font: 13px Arial;
        }
        .h-stamps span:has(svg) {
          color: white;
          background: var(--tone);
        }
        .h-games .animate-float-up {
          position: absolute;
          bottom: 60px;
          color: #f0769c;
          left: 45%;
          pointer-events: none;
        }
        .h-foot {
          font-size: 13px;
          color: var(--muted);
          margin-top: 30px;
          padding: 18px 0;
          border-top: 1px solid #dbe3f3;
          gap: 12px;
          flex-wrap: wrap;
        }
        .h-foot button {
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .h-bottom {
          display: none;
        }
        @media (hover: hover) {
          .h-nav button:hover,
          .h-tools button:hover {
            color: var(--accent);
            background: #eef5ff;
          }
          .h-links a:hover,
          .h-games button:enabled:hover,
          .h-poll:hover {
            transform: translateY(-3px);
            box-shadow: 0 6px 18px #31528c19;
          }
          .news:hover,
          .event:hover,
          .h-heading button:hover,
          .h-foot button:hover {
            color: var(--accent);
          }
          .event:hover {
            background: #e4f0ff;
          }
        }
        /* Secondary views share the landing page's text and surface styles. */
        .haru :is(.border-2, .border-4, .border-b-4) {
          border-width: 1px;
        }
        .haru .rounded-3xl {
          border-radius: 23px;
          box-shadow: 0 4px 14px #384c8308;
        }
        .haru .font-jua {
          font-family: inherit;
          font-weight: 650;
        }
        .haru :is(h2, h3).font-jua {
          font: 22px/1.45 var(--display);
        }
        .haru .text-xs,
        .haru [class~="text-[11px]"] {
          font-size: 13px;
          line-height: 1.6;
        }
        .haru [class~="text-[#52A7E0]"] {
          color: #3468c7;
        }
        .haru [class~="text-[#94A3B8]"] {
          color: #627794;
        }
        .haru [class~="bg-[#89CFF0]"] {
          background: #deedff;
          border-color: #bbd6fb;
          color: #2458b6;
        }
        .haru [class~="bg-[#52A7E0]"] {
          background: #3c69d1;
        }
        .haru [class~="border-[#E3E9F0]"],
        .haru [class~="border-[#CBD5E1]"] {
          border-color: var(--line);
        }
        .haru [class~="border-[#89CFF0]"] {
          border-color: #bad6ff;
        }
        .haru [class~="border-[#52A7E0]"] {
          border-color: #7da9fa;
        }
        .haru :is(input, textarea, select) {
          min-width: 0;
          max-width: 100%;
          line-height: 1.6;
        }
        .haru .backdrop-blur-xs {
          backdrop-filter: blur(5px);
        }
        .haru .backdrop-blur-xs > .rounded-3xl {
          box-shadow: 0 22px 68px #23345b37;
        }
        .haru .lined-letter {
          line-height: 2;
          white-space: pre-line;
        }
        .haru .h-main:not([data-tab="home"]) {
          max-width: 1024px;
        }
        .haru .h-main:not([data-tab="home"]) > div:first-child > div:first-child {
          padding: 22px 25px;
        }
        .haru [data-tab="schedule"] h3,
        .haru [data-tab="polls"] h3 {
          line-height: 1.6;
          font-family: inherit;
          font-size: 16px;
          font-weight: 700;
        }
        .haru [data-tab="polls"] .grid > div {
          padding: 22px;
        }
        .haru .h-main:not([data-tab="home"]) :is(button, a) {
          min-height: 40px;
        }
        .haru [data-tab="studio"] > div:first-child > div:first-child {
          padding: 6px;
        }
        .haru [data-tab="notices"] button.text-left,
        .haru [data-tab="studio"] button.text-left {
          padding: 23px;
        }
        .haru .h-main:not([data-tab="home"]) .truncate {
          white-space: normal;
          overflow-wrap: anywhere;
        }
        .haru [data-tab="studio"] .min-w-0 button {
          flex-shrink: 0;
        }
        .haru .h-empty {
          padding: 22px;
          text-align: center;
          grid-column: 1/-1;
        }
        @media (max-width: 1030px) {
          .h-wrap {
            width: 94%;
          }
          .h-nav button {
            padding: 10px 12px;
          }
          .h-nav {
            gap: 1px;
          }
          .sky-card {
            padding: 27px 3.6%;
            min-height: 270px;
          }
          .sky-copy p {
            max-width: 340px;
            font-size: 15px;
          }
          .sky-scene {
            width: 57%;
            right: -3%;
          }
          .h-links {
            gap: 7px;
            margin-top: 18px;
          }
          .h-links a,
          .h-links [data-id="chzzk"] {
            font-size: 14px;
            padding: 0 12px;
            height: 42px;
          }
          .h-links [data-id="twitter"] {
            width: 42px;
          }
          .h-board,
          .lounge,
          .h-games {
            gap: 14px;
          }
          .h-card {
            padding: 18px;
          }
          .event,
          .news {
            gap: 10px;
          }
          .news b,
          .event-title > b {
            font-size: 14px;
          }
          .event {
            padding: 10px;
          }
          .event > svg {
            display: none;
          }
          .news span {
            min-width: 49px;
          }
          .h-logo {
            font-size: 22px;
            gap: 6px;
          }
          .h-logo svg {
            width: 39px;
          }
          .h-games section {
            padding: 17px;
          }
        }
        @media (max-width: 860px) {
          .h-nav button {
            padding: 10px 9px;
            font-size: 14px;
            gap: 5px;
          }
          .h-tools {
            gap: 6px;
          }
          .h-tools button {
            width: 37px;
            height: 37px;
          }
          .sky-scene {
            right: -5%;
          }
          .h-links a {
            gap: 5px;
          }
          .h-heading h2 {
            font-size: 21px;
            gap: 6px;
          }
          .h-heading h2 svg {
            width: 21px;
          }
          .h-board {
            grid-template-columns: 1fr 1fr;
          }
          .event-date {
            min-width: 43px;
            height: 49px;
          }
          .news time {
            display: none;
          }
          .h-card {
            padding: 16px;
          }
          .remaining {
            font-size: 12px;
          }
        }
        @media (max-width: 767px) {
          .h-wrap {
            width: calc(100% - 32px);
          }
          .h-row {
            height: 62px;
          }
          .h-main {
            padding-top: 16px;
          }
          .h-top .h-nav {
            display: none;
          }
          .h-tools button {
            width: 40px;
            height: 40px;
          }
          .h-bottom {
            display: flex;
            position: fixed;
            bottom: 0;
            left: 0;
            transform: none;
            width: 100%;
            z-index: 32;
            box-shadow: 0 -2px 20px #2738630c;
            border-top: 1px solid var(--line);
            padding: 6px 9px calc(6px + env(safe-area-inset-bottom));
            background: #fff;
          }
          .h-bottom button {
            flex: 1;
            padding: 6px 2px;
            gap: 2px;
            flex-direction: column;
            font-size: 12px;
          }
          .h-bottom button svg {
            width: 21px;
            height: 21px;
          }
          .h-player {
            bottom: calc(72px + env(safe-area-inset-bottom));
          }
          .h-board,
          .h-games {
            grid-template-columns: minmax(0, 1fr);
          }
          .sky-card {
            border-radius: 24px;
            padding: 24px;
            min-height: 245px;
          }
          .sky-copy p {
            font-size: 14px;
            max-width: 260px;
          }
          .sky-copy h1 {
            font-size: 39px;
          }
          .sky-scene {
            bottom: auto;
            top: 4%;
            right: -6%;
            width: 57%;
          }
          .h-card {
            padding: 18px;
          }
          .h-heading {
            margin-bottom: 10px;
          }
          .event {
            gap: 13px;
          }
          .event > svg {
            display: block;
          }
          .event-date {
            min-width: 53px;
            height: 51px;
          }
          .event-title > b {
            font-size: 15px;
          }
          .news time {
            display: block;
          }
          .news {
            min-height: 52px;
          }
          .h-poll {
            gap: 12px;
            padding: 16px;
          }
          .h-poll b {
            font-size: 18px;
          }
          .h-poll small {
            font-size: 12px;
          }
          .h-poll > svg {
            width: 56px;
            flex: none;
          }
          .h-poll strong {
            padding: 9px 12px;
            font-size: 13px;
          }
          .h-foot {
            padding-bottom: calc(15px + env(safe-area-inset-bottom));
            font-size: 12px;
          }
          .haru .h-main:not([data-tab="home"]) > div:first-child > div:first-child {
            padding: 17px;
          }
          .haru .h-main[data-tab="studio"] > div:first-child > div:first-child {
            padding: 5px;
          }
          .haru :is(input, textarea, select) {
            font-size: 16px;
          }
        }
        @media (max-width: 600px) {
          .event > svg {
            display: none;
          }
          .sky-card {
            padding: 21px 18px 18px;
            min-height: 0;
          }
          .sky-copy {
            max-width: 55%;
            min-height: 143px;
          }
          .sky-copy p {
            max-width: 185px;
            font-size: 14px;
            line-height: 1.6;
          }
          .sky-copy h1 {
            font-size: clamp(28px, 7.7vw, 40px);
            margin: 12px 0 7px;
          }
          .sky-copy h1 svg {
            left: calc(100% + 5px);
            width: 0.48em;
            height: 0.48em;
          }
          .sky-scene {
            top: auto;
            bottom: 48px;
            width: min(73%, 345px);
            right: max(-15%, -47px);
          }
          .h-links {
            display: grid;
            grid-template-columns: 1fr 1fr 1.24fr 43px;
            gap: 6px;
            margin-top: 13px;
          }
          .h-links a,
          .h-links [data-id="chzzk"] {
            padding: 0;
            font-size: 13px;
            border-radius: 12px;
            gap: 4px;
            height: 43px;
          }
          .h-links [data-id="chzzk"] svg:last-child {
            display: none;
          }
          .h-links svg {
            width: 17px;
          }
          .h-status {
            padding: 4px 11px;
            font-size: 12px;
          }
          .h-poll {
            display: grid;
            grid-template-columns: 54px 1fr;
            gap: 6px 12px;
          }
          .h-poll > svg {
            grid-row: span 2;
            height: 65px;
          }
          .h-poll b {
            font-size: 17px;
            line-height: 1.35;
          }
          .h-poll strong {
            margin: 0;
            background: transparent;
            color: #6542bf;
            padding: 2px 0;
            gap: 1px;
          }
          .h-foot {
            justify-content: center;
          }
          .h-games section {
            gap: 14px;
          }
          .haru [data-tab="polls"] .grid > div {
            padding: 16px;
          }
          .haru [data-tab="polls"] button .justify-between {
            flex-wrap: wrap;
            gap: 4px;
          }
          .haru [data-tab="polls"] button .justify-between > span:last-child {
            margin-left: auto;
          }
        }
        @media (max-width: 380px) {
          .h-wrap {
            width: calc(100% - 22px);
          }
          .h-card {
            padding: 14px;
          }
          .sky-card {
            padding: 18px 13px 14px;
          }
          .sky-copy p {
            max-width: 155px;
            font-size: 13px;
          }
          .h-links a,
          .h-links [data-id="chzzk"] {
            font-size: 12px;
            gap: 3px;
          }
          .h-links {
            gap: 4px;
          }
          .event > svg,
          .news time {
            display: none;
          }
          .event {
            gap: 9px;
          }
          .event-title > span {
            gap: 7px;
          }
          .event-title > b {
            font-size: 14px;
          }
          .h-heading h2 {
            font-size: 20px;
          }
        }
        
        .haru [role="status"] {
          bottom: calc(88px + env(safe-area-inset-bottom));
          text-align: center;
        }
        .haru [role="dialog"] button {
          min-height: 36px;
          min-width: 34px;
        }
        .haru .sky-copy h1 {
          padding-right: 0.88em;
        }
        .haru .sky-copy h1 svg {
          left: auto;
          right: 0.08em;
        }
        .haru .sky-copy p {
          max-width: 100%;
          text-wrap: pretty;
        }
        @media (min-width: 1024px) {
          .haru [role="status"] {
            bottom: 28px;
          }
        }
        @media (max-width: 1020px) {
          .event-date b {
            font-size: 15px;
          }
          .event-date {
            min-width: 52px;
          }
        }
        @media (min-width: 601px) and (max-width: 767px) {
          .sky-scene {
            top: auto;
            bottom: 32px;
            right: -8%;
            width: 61%;
          }
          .sky-copy {
            max-width: 53%;
          }
          .sky-copy h1 {
            font-size: 36px;
          }
        }
        @media (max-width: 600px) {
          .sky-card .far-cloud {
            opacity: 0;
          }
          .sky-card[data-mood="night"]:after {
            height: 75px;
            background: linear-gradient(transparent, #475c9e 80%);
          }
          .sky-card:after {
            content: "";
            position: absolute;
            z-index: -1;
            inset: auto 0 0;
            height: 88px;
            background: linear-gradient(transparent, #fff 48%);
            pointer-events: none;
          }
          .sky-copy h1 {
            font-size: clamp(26px, 7.25vw, 39px);
          }
          .sky-copy p {
            font-size: 13px;
          }
          .sky-scene {
            mask-image: linear-gradient(90deg, transparent 10%, #000 24%);
          }
        }
        @media (max-width: 380px) {
          .sky-copy p {
            font-size: 13px;
          }
          .sky-copy {
            max-width: 56%;
          }
          .sky-scene {
            right: -17%;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .haru * {
            animation: none !important;
            transition: none !important;
          }
        }
        /* Sparkle & Motion Keyframes */
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .animate-spin-slow {
          animation: spin-slow 8s linear infinite;
        }
        
        @keyframes float-up {
          0% {
            transform: translateY(0) scale(0.85);
            opacity: 1;
          }
          100% {
            transform: translateY(-48px) scale(1.25);
            opacity: 0;
          }
        }
        .animate-float-up {
          animation: float-up 0.85s ease-out forwards;
        }
        
        @keyframes haru-eye-blink {
          0%,
          92%,
          100% {
            transform: scaleY(1);
          }
          96% {
            transform: scaleY(0.1);
          }
        }
        .haru-eye-blink {
          transform-box: fill-box;
          transform-origin: center;
          animation: haru-eye-blink 4.5s ease-in-out infinite;
        }
        `}</style>
      <audio ref={htmlAudioRef} onEnded={() => setIsPlayingTrack(false)} className="hidden" />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-24 md:bottom-7 left-1/2 -translate-x-1/2 z-[70] w-max max-w-[92%] px-5 py-2.5 rounded-full bg-[#2D3A4B] text-white font-jua text-sm shadow-lg border-2 border-[#89CFF0]"
        >
          {toastMsg}
        </div>
      )}

      <header className="h-top">
        <div className="h-wrap h-row">
          <button className="h-logo" onClick={() => go('home')} aria-label={channelConfig.channelName + ' 홈'}>
            <svg viewBox="-120 -119 240 211" width="44" aria-hidden="true">
              <g transform="rotate(-5)">
                <CatFace />
              </g>
            </svg>
            {channelConfig.channelName}
          </button>
          <nav className="h-nav" aria-label="메인 메뉴">
            {navigation}
          </nav>
          <div className="h-tools">
            <button
              onClick={toggleSfx}
              aria-pressed={sfxEnabled}
              title={sfxEnabled ? '효과음 끄기' : '효과음 켜기'}
            >
              {sfxEnabled ? <Volume2 /> : <VolumeX />}
            </button>
            <button onClick={handleShareLink} aria-label="링크 복사" title="링크 복사">
              <Share2 />
            </button>
          </div>
        </div>
      </header>
      <main className="h-wrap h-main" data-tab={activeTab}>
        {activeTab === 'home' && (
          <div className="lounge">
            <section className="sky-card" data-mood={channelConfig.mood}>
              <HaruSky />
              <div className="sky-copy">
                <div className="h-status" data-status={channelConfig.liveStatus}>
                  <i />
                  {statusInfo.label}
                </div>
                <h1>
                  {channelConfig.fandomName} 라운지
                  <PawPrint strokeWidth={1.9} fill="currentColor" />
                </h1>
                <p>{channelConfig.speechBubble}</p>
              </div>
              <div className="h-links">
                {channelConfig.links.map((link) => (
                  <a
                    key={link.id}
                    data-id={link.id}
                    href={link.url}
                    aria-label={link.label + ' 새 창에서 열기'}
                    onClick={() => playSfx()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ChannelIcon id={link.id} />
                    {link.id !== 'twitter' && <span>{link.label}</span>}
                    {link.id === 'chzzk' && <ArrowUpRight size={16} />}
                  </a>
                ))}
              </div>
            </section>
            <div className="h-board">
              <section className="h-card event-card">
                <div className="h-heading">
                  <h2>
                    <CalendarDays />
                    다가오는 방송
                  </h2>
                  <button onClick={() => go('schedule')}>
                    전체 일정
                    <ChevronRight />
                  </button>
                </div>
                {upcomingTwo.map(({ item: s, date }, idx) => (
                  <button key={s.id} className="event" onClick={() => go('schedule')}>
                    <span className="event-date">
                      <b>
                        {date.getMonth() + 1}.{String(date.getDate()).padStart(2, '0')}
                      </b>
                      {s.dayLabel}요일
                    </span>
                    <span className="event-title">
                      <span>
                        <strong>{s.time}</strong>
                        {idx === 0 && countdown && (
                          <span className="remaining">
                            <Clock size={14} />
                            {countdown.formatted} 후
                          </span>
                        )}
                      </span>
                      <b>{(idx === 0 && channelConfig.nextBroadcastCustom) || s.title}</b>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
                {!upcomingTwo.length && (
                  <p className="h-empty">
                    {channelConfig.nextBroadcastCustom || '다음 방송을 준비하고 있어요.'}
                  </p>
                )}
              </section>
              <section className="h-card news-card">
                <div className="h-heading">
                  <h2>
                    <Megaphone />
                    하루의 공지
                  </h2>
                  <button onClick={() => go('notices')}>
                    전체 보기
                    <ChevronRight />
                  </button>
                </div>
                {notices.slice(0, 3).map((n) => (
                  <button
                    className="news"
                    key={n.id}
                    onClick={() => {
                      playSfx();
                      setSelectedNotice(n);
                    }}
                  >
                    <span data-kind={n.pinned ? '고정' : n.category}>
                      {n.pinned && <Pin size={13} fill="currentColor" />}
                      {n.pinned ? '고정' : n.category}
                    </span>
                    <b>{tidy(n.title)}</b>
                    <time>{shortDate(n.createdAt)}</time>
                  </button>
                ))}
                {!notices.length && <p className="h-empty">아직 올라온 공지가 없어요.</p>}
              </section>
            </div>
            {activePollPreview && (
              <button className="h-poll" onClick={() => go('polls')}>
                <svg width="84" height="72" viewBox="0 0 90 76" fill="none" aria-hidden="true">
                  <g
                    transform="rotate(-8 40 42)"
                    stroke="#6754ad"
                    strokeWidth="2.6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  >
                    <path d="M13 37L23 24H66L76 37V64Q76 70 70 70H19Q13 70 13 64Z" fill="#b5a4ff" />
                    <path d="M14 37H75V64Q75 70 69 70H19Q14 70 14 64Z" fill="#ccbeff" />
                    <path d="M26 31H62" strokeWidth="3.6" />
                    <path d="M32 31L29 6L60 3L62 31Z" fill="white" />
                    <path d="M38 17L44 23L54 11" stroke="#8d73fa" strokeWidth="4.2" />
                    <path d="M44 49C38 42 29 50 44 60C60 50 51 42 44 49Z" fill="#fff" />
                  </g>
                  <StarPin x={75} y={18} r={0.41} turn={18} />
                  <path d="M5 16l8 4M17 7l3 6" stroke="#9b81f2" strokeWidth="3" strokeLinecap="round" />
                </svg>
                <span>
                  <small>
                    모로시 투표 <i /> {activePollPreview.options.reduce((a, o) => a + o.votes, 0)}명 참여
                  </small>
                  <b>{activePollPreview.question}</b>
                </span>
                <strong>
                  {viewerState.votedPolls[activePollPreview.id] ? '결과 보기' : '투표하기'}
                  <ChevronRight size={17} />
                </strong>
              </button>
            )}
            <section className="h-daily">
              <div className="h-heading">
                <h2>
                  <PawPrint />
                  모로시의 하루
                </h2>
              </div>
              <div className="h-games">
                <section className="h-card">
                  <h3>
                    <Sparkles />
                    오늘의 운세
                  </h3>
                  {fortune ? (
                    <p>
                      <b>{fortune.grade}</b> {fortune.msg}
                    </p>
                  ) : (
                    <p>오늘은 어떤 행운이 기다리고 있을까?</p>
                  )}
                  <button onClick={handleDrawFortune} disabled={!!fortune}>
                    {fortune ? '내일 다시 만나요' : '운세 뽑기'}
                  </button>
                </section>
                <section className="h-card">
                  <h3>
                    <PawPrint />
                    출석 도장판<small>{stamps.length} / 7</small>
                  </h3>
                  <div className="h-stamps">
                    {DAYS_KR.map((day, i) => (
                      <span key={day}>
                        {i < stamps.length ? <PawPrint size={17} fill="currentColor" /> : i + 1}
                      </span>
                    ))}
                  </div>
                  <button onClick={handleStampAttendance} disabled={checkedIn}>
                    {checkedIn ? '오늘 출석 완료' : '출석 도장 찍기'}
                  </button>
                </section>
                <section className="h-card">
                  <h3>
                    <Heart />
                    응원 하트
                  </h3>
                  <p>
                    <strong>{(channelConfig.cheerHearts || 0).toLocaleString()}</strong>개의 응원이 모였어요
                  </p>
                  {floatingHearts.map((id) => (
                    <span key={id} className="animate-float-up">
                      <Heart fill="currentColor" />
                    </span>
                  ))}
                  <button onClick={handleCheerHeart}>
                    <Heart size={16} fill="currentColor" />
                    하루 응원하기
                  </button>
                </section>
              </div>
            </section>
          </div>
        )}
        {/* ================================================================ */}
        {/* TAB 2: 스케줄 (업그레이드 주간 스케줄표)                           */}
        {/* ================================================================ */}
        {activeTab === 'schedule' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-[#E3E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-jua text-lg sm:text-xl flex items-center gap-2">이번 주 방송 일정</h2>
                <p className="text-xs text-[#5A6B7C] mt-0.5">내 기기 시간 기준 · {localTz}</p>
              </div>
              <span className="self-start sm:self-center px-3 py-1 rounded-full bg-[#E6F4FC] border border-[#89CFF0] font-jua text-xs text-[#2D3A4B]">
                오늘은 {DAYS_KR[todayIdx]}요일
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {!schedules.length && <p className="h-empty">아직 등록된 내용이 없어요.</p>}
              {schedules.map((item) => {
                const isToday = item.dayIndex === todayIdx;
                const badgeStyle =
                  item.status === 'LIVE'
                    ? 'bg-[#52A7E0] text-white'
                    : item.status === '휴방'
                      ? 'bg-[#EFF4F8] text-[#5A6B7C]'
                      : item.status === '게릴라'
                        ? 'bg-[#E6F4FC] text-[#2D3A4B] border border-[#89CFF0]'
                        : 'bg-[#89CFF0]/40 text-[#2D3A4B]';

                return (
                  <div
                    key={item.id}
                    className={`rounded-3xl p-4 border-2 flex flex-col justify-between gap-3 transition-all ${
                      isToday
                        ? 'bg-white border-[#52A7E0] ring-4 ring-[#89CFF0]/25 shadow-sm'
                        : 'bg-white border-[#E3E9F0]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl flex flex-col items-center justify-center font-jua flex-shrink-0 border-2 ${
                          isToday
                            ? 'bg-[#89CFF0] border-[#52A7E0] text-[#2D3A4B]'
                            : 'bg-[#F6FAFD] border-[#E3E9F0] text-[#5A6B7C]'
                        }`}
                      >
                        <span className="text-base leading-none">{item.dayLabel}</span>
                        {isToday && <span className="text-[9px] mt-0.5">TODAY</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full font-jua text-[11px] ${badgeStyle}`}>
                            {item.status}
                          </span>
                          <span className="font-jua text-xs text-[#5A6B7C]">{item.time}</span>
                        </div>
                        <h3 className="font-jua text-sm sm:text-base mt-1 leading-snug">{item.title}</h3>
                        {item.note && <p className="text-xs text-[#5A6B7C] mt-1 line-clamp-2">{item.note}</p>}
                      </div>
                    </div>

                    {item.status !== '휴방' && (
                      <div className="flex items-center gap-2 pt-2.5 border-t border-dashed border-[#E3E9F0]">
                        <button
                          onClick={() => {
                            playSfx('bloop');
                            downloadIcsFile(item, channelConfig.channelName);
                            triggerToast('일정 파일(.ics)을 다운로드했어요! 📅');
                          }}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-[#F6FAFD] hover:bg-[#E6F4FC] border border-[#CBD5E1] font-jua text-[11px] text-[#2D3A4B] transition-colors"
                        >
                          <Download className="w-3 h-3 text-[#52A7E0]" />
                          .ics 저장
                        </button>
                        <a
                          href={getGoogleCalendarUrl(item, channelConfig.channelName)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => playSfx('bloop')}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl bg-[#E6F4FC] hover:bg-[#D5EEFA] border border-[#89CFF0] font-jua text-[11px] text-[#2D3A4B] transition-colors"
                        >
                          <CalendarPlus className="w-3 h-3 text-[#52A7E0]" />
                          구글 캘린더
                        </a>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: 공지 (광장 이벤트·콘텐츠 보드)                              */}
        {/* ================================================================ */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-[#E3E9F0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-jua text-lg sm:text-xl">하루의 공지</h2>
                  <p className="text-xs text-[#5A6B7C]">이벤트와 방송 소식을 모아 봐요.</p>
                </div>
                <div className="relative sm:w-60">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    type="text"
                    value={noticeSearch}
                    onChange={(e) => setNoticeSearch(e.target.value)}
                    aria-label="공지 검색"
                    placeholder="공지 검색"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F6FAFD] border border-[#CBD5E1] text-xs focus:outline-none focus:border-[#52A7E0]"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['전체', '이벤트', '콘텐츠', '일반'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      playSfx('bloop');
                      setNoticeFilter(cat);
                    }}
                    className={`px-3.5 py-1.5 rounded-full font-jua text-xs border transition-all ${
                      noticeFilter === cat
                        ? 'bg-[#89CFF0] border-[#52A7E0] text-[#2D3A4B]'
                        : 'bg-[#F6FAFD] border-[#E3E9F0] text-[#5A6B7C]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {!filteredNotices.length && (
                <p className="h-empty">검색 결과가 없어요. 다른 단어를 입력해 보세요.</p>
              )}
              {filteredNotices.map((notice) => (
                <button
                  key={notice.id}
                  onClick={() => {
                    playSfx('bloop');
                    setSelectedNotice(notice);
                  }}
                  className={`text-left rounded-3xl p-5 border-2 border-b-4 transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-3 ${
                    notice.pinned
                      ? 'bg-[#F0F8FE] border-[#89CFF0] border-b-[#6EBCEB]'
                      : 'bg-white border-[#E3E9F0] border-b-[#CBD5E1]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#CBD5E1] font-jua text-[11px] text-[#5A6B7C]">
                        {notice.category}
                      </span>
                      {notice.pinned && <span className="font-jua text-[11px] text-[#52A7E0]">고정</span>}
                    </div>
                    <h3 className="font-jua text-base mb-1.5 line-clamp-2">{tidy(notice.title)}</h3>
                    <p className="text-xs text-[#5A6B7C] line-clamp-3 leading-relaxed">{notice.content}</p>
                  </div>
                  <div className="flex items-center justify-end text-xs font-jua text-[#52A7E0]">
                    편지지 열기 <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: 투표 (모로시 안건 투표함)                                  */}
        {/* ================================================================ */}
        {activeTab === 'polls' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-[#E3E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-jua text-lg sm:text-xl">모로시 투표</h2>
                <p className="text-xs text-[#5A6B7C] mt-0.5">
                  확인란에 체크하고 원하는 항목을 하나 골라 주세요.
                </p>
              </div>
              <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF4F8] border border-[#CBD5E1] text-[11px] font-jua text-[#5A6B7C]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#52A7E0]" />
                {preview ? '미리보기' : '익명 참여 · ' + anonToken}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!polls.length && <p className="h-empty">아직 등록된 내용이 없어요.</p>}
              {polls.map((poll) => {
                const totalVotes = (poll.options || []).reduce((acc, o) => acc + (o.votes || 0), 0);
                const myChoice = viewerState.votedPolls?.[poll.id];
                const isStamped = recentStampedPoll === poll.id;

                return (
                  <div
                    key={poll.id}
                    className="relative bg-white rounded-3xl p-5 border-2 border-[#E3E9F0] shadow-xs space-y-3.5 overflow-hidden"
                  >
                    {isStamped && (
                      <div className="pointer-events-none absolute inset-0 bg-[#E6F4FC]/65 flex items-center justify-center z-10">
                        <div className="px-6 py-2.5 rounded-full border-4 border-[#52A7E0] text-[#52A7E0] font-jua text-xl -rotate-12 bg-white shadow-md animate-bounce">
                          모로시 투표 완료! 🐾
                        </div>
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-jua text-base sm:text-lg leading-snug">{poll.question}</h3>
                      <span
                        className={`flex-shrink-0 px-2.5 py-0.5 rounded-full font-jua text-[11px] ${
                          poll.isOpen
                            ? 'bg-[#E6F4FC] text-[#52A7E0] border border-[#89CFF0]'
                            : 'bg-[#EFF4F8] text-[#94A3B8]'
                        }`}
                      >
                        {poll.isOpen ? '진행중' : '마감'}
                      </span>
                    </div>

                    {poll.isOpen && !myChoice && (
                      <button
                        onClick={() => {
                          playSfx('bloop');
                          setPollHumanChecked((prev) => ({ ...prev, [poll.id]: !prev[poll.id] }));
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 rounded-2xl border-2 text-xs font-jua transition-all ${
                          pollHumanChecked[poll.id]
                            ? 'bg-[#E6F4FC] border-[#52A7E0] text-[#2D3A4B]'
                            : 'bg-[#F6FAFD] border-dashed border-[#CBD5E1] text-[#5A6B7C]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-[#52A7E0]" />
                          투표할 준비가 됐어요
                        </span>
                        <span className="w-5 h-5 rounded-full bg-white border border-[#CBD5E1] flex items-center justify-center">
                          {pollHumanChecked[poll.id] && <Check className="w-3.5 h-3.5 text-[#52A7E0]" />}
                        </span>
                      </button>
                    )}

                    <div className="space-y-2">
                      {(poll.options || []).map((opt) => {
                        const pct = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 0;
                        const picked = myChoice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            disabled={!poll.isOpen || Boolean(myChoice)}
                            onClick={() => handleVote(poll, opt.id)}
                            className={`w-full text-left relative overflow-hidden rounded-2xl p-3 border-2 transition-all ${
                              picked
                                ? 'border-[#52A7E0] bg-[#F0F8FE]'
                                : 'border-[#E3E9F0] bg-[#F6FAFD] hover:border-[#89CFF0]'
                            }`}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-[#89CFF0]/35 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative flex items-center justify-between gap-2 text-sm">
                              <span className="font-medium flex items-center gap-1.5">
                                {picked && <span className="text-[#52A7E0]">✔</span>}
                                {opt.text}
                              </span>
                              <span className="font-jua text-xs text-[#2D3A4B] whitespace-nowrap">
                                {pct}% ({opt.votes || 0}표)
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="text-right text-xs text-[#5A6B7C] font-jua">
                      총 {totalVotes}명의 모로시 참여
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: 창작실 (글 서재 & 음악 오르골)                             */}
        {/* ================================================================ */}
        {activeTab === 'studio' && (
          <div className="space-y-4">
            {/* Segmented Tab */}
            <div className="flex gap-2 bg-white p-1.5 rounded-2xl border-2 border-[#E3E9F0]">
              <button
                onClick={() => {
                  playSfx('bloop');
                  setStudioSubTab('writing');
                }}
                className={`flex-1 py-2.5 rounded-xl font-jua text-sm flex items-center justify-center gap-1.5 transition-all ${
                  studioSubTab === 'writing'
                    ? 'bg-[#89CFF0] text-[#2D3A4B] border-b-2 border-[#52A7E0]'
                    : 'text-[#5A6B7C] hover:bg-[#F6FAFD]'
                }`}
              >
                <BookOpen className="w-4 h-4" />글 서재
              </button>
              <button
                onClick={() => {
                  playSfx('bloop');
                  setStudioSubTab('music');
                }}
                className={`flex-1 py-2.5 rounded-xl font-jua text-sm flex items-center justify-center gap-1.5 transition-all ${
                  studioSubTab === 'music'
                    ? 'bg-[#89CFF0] text-[#2D3A4B] border-b-2 border-[#52A7E0]'
                    : 'text-[#5A6B7C] hover:bg-[#F6FAFD]'
                }`}
              >
                <Music className="w-4 h-4" />
                음악 오르골
              </button>
            </div>

            {/* SUB-TAB A: 글 서재 */}
            {studioSubTab === 'writing' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
                    <input
                      type="text"
                      value={writingSearch}
                      onChange={(e) => setWritingSearch(e.target.value)}
                      aria-label="글 검색"
                      placeholder="글 제목이나 내용 검색"
                      className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-[#E3E9F0] text-sm focus:outline-none focus:border-[#52A7E0]"
                    />
                  </div>
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {['전체', '에세이', '비하인드', '세계관'].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          playSfx('bloop');
                          setWritingFilter(cat);
                        }}
                        className={`px-3.5 py-2 rounded-2xl font-jua text-xs whitespace-nowrap border-2 ${
                          writingFilter === cat
                            ? 'bg-[#E6F4FC] border-[#52A7E0] text-[#2D3A4B]'
                            : 'bg-white border-[#E3E9F0] text-[#5A6B7C]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {!filteredWritings.length && (
                    <p className="h-empty">검색 결과가 없어요. 다른 단어를 입력해 보세요.</p>
                  )}
                  {filteredWritings.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => {
                        playSfx('bloop');
                        setSelectedWriting(w);
                      }}
                      className="text-left bg-white rounded-3xl p-5 border-2 border-[#E3E9F0] border-b-4 border-b-[#CBD5E1] hover:-translate-y-0.5 transition-all"
                    >
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EFF4F8] font-jua text-[11px] text-[#52A7E0] mb-2">
                        📖 {w.category}
                      </span>
                      <h3 className="font-jua text-base sm:text-lg mb-1">{w.title}</h3>
                      <p className="text-xs sm:text-sm text-[#5A6B7C] line-clamp-2">{w.summary || w.content}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* SUB-TAB B: 음악 오르골 */}
            {studioSubTab === 'music' && (
              <div className="space-y-4">
                {/* LP Turntable Deck */}
                <div className="bg-gradient-to-br from-white to-[#E6F4FC]/70 rounded-3xl p-5 sm:p-6 border-2 border-[#CBD5E1] flex flex-col sm:flex-row items-center gap-5">
                  <div className="w-28 h-28 flex-shrink-0 flex items-center justify-center">
                    <div
                      className={`w-28 h-28 rounded-full border-4 border-[#2D3A4B] shadow-md flex items-center justify-center ${
                        isPlayingTrack ? 'animate-spin-slow' : ''
                      }`}
                      style={{
                        background:
                          'radial-gradient(circle, #89CFF0 26%, #2D3A4B 27%, #3B4C61 48%, #2D3A4B 64%, #1E293B 100%)',
                      }}
                    >
                      <div className="w-6 h-6 rounded-full bg-white border-2 border-[#2D3A4B]" />
                    </div>
                  </div>
                  <div className="flex-1 text-center sm:text-left space-y-2">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-white border border-[#89CFF0] font-jua text-[11px] text-[#52A7E0]">
                      하루의 오르골
                    </span>
                    <h3 className="font-jua text-lg sm:text-xl">
                      {currentTrack ? currentTrack.title : '재생할 트랙을 선택해 주세요'}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5A6B7C]">
                      {currentTrack
                        ? currentTrack.note || currentTrack.subtitle
                        : '다른 탭으로 이동해도 하단 미니 플레이어에서 계속 재생돼요.'}
                    </p>
                    <div className="flex items-center justify-center sm:justify-start gap-2 pt-1">
                      <button
                        aria-label="이전 곡"
                        onClick={() => cycleTrack(-1)}
                        className="p-2.5 rounded-xl bg-white border-2 border-[#CBD5E1] border-b-4 active:border-b-2"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (currentTrack) playTrack(currentTrack);
                          else if (tracks[0]) playTrack(tracks[0]);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-[#89CFF0] border-2 border-[#6EBCEB] border-b-4 border-b-[#52A7E0] active:border-b-2 font-jua text-sm flex items-center gap-1.5"
                      >
                        {isPlayingTrack ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                        {isPlayingTrack ? '일시정지' : '재생하기'}
                      </button>
                      <button
                        aria-label="다음 곡"
                        onClick={() => cycleTrack(1)}
                        className="p-2.5 rounded-xl bg-white border-2 border-[#CBD5E1] border-b-4 active:border-b-2"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Track List */}
                <div className="space-y-2.5">
                  {!tracks.length && <p className="h-empty">아직 등록된 내용이 없어요.</p>}
                  {tracks.map((track) => {
                    const active = currentTrack?.id === track.id;
                    const lyricsOpen = expandedLyricsId === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`rounded-2xl p-4 border-2 transition-all ${
                          active ? 'bg-[#F0F8FE] border-[#52A7E0]' : 'bg-white border-[#E3E9F0]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              aria-label="재생 또는 정지"
                              onClick={() => playTrack(track)}
                              className={`w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center border-2 border-b-4 active:border-b-2 ${
                                active
                                  ? 'bg-[#89CFF0] border-[#52A7E0] text-[#2D3A4B]'
                                  : 'bg-[#F6FAFD] border-[#CBD5E1] text-[#2D3A4B]'
                              }`}
                            >
                              {active && isPlayingTrack ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 ml-0.5" />
                              )}
                            </button>
                            <div className="min-w-0">
                              <h4 className="font-jua text-sm sm:text-base">{track.title}</h4>
                              <p className="text-xs text-[#5A6B7C] truncate">{track.subtitle}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              playSfx('bloop');
                              setExpandedLyricsId(lyricsOpen ? null : track.id);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#F6FAFD] border border-[#CBD5E1] font-jua text-xs whitespace-nowrap"
                          >
                            {lyricsOpen ? '닫기' : '가사/노트'}
                          </button>
                        </div>

                        {lyricsOpen && (
                          <div className="mt-3 pt-3 border-t border-dashed border-[#E3E9F0] text-xs sm:text-sm space-y-2 text-[#5A6B7C]">
                            {track.note && (
                              <p className="bg-[#F6FAFD] p-2.5 rounded-xl border border-[#E3E9F0]">
                                🩵 <strong>작업 노트:</strong> {track.note}
                              </p>
                            )}
                            {track.lyrics && (
                              <p className="whitespace-pre-line leading-relaxed px-1">{track.lyrics}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        <footer className="h-foot">
          <span>
            © {channelConfig.channelName} ·{' '}
            {preview ? '미리보기 · 새로고침하면 초기화돼요' : user ? '연결됨' : '연결 대기 중'}
          </span>
          <button
            onClick={() => {
              playSfx();
              setShowPinModal(true);
            }}
          >
            <KeyRound size={14} />
            관리자 모드
          </button>
        </footer>
      </main>
      {/* ================================================================== */}
      {/* Persistent Docked Mini Audio Player (Never Obstructs Nav)          */}
      {/* ================================================================== */}
      {currentTrack && (
        <div className="h-player fixed bottom-[70px] md:bottom-5 left-3 right-3 md:left-auto md:right-5 md:w-80 z-30 bg-[#2D3A4B] text-white rounded-2xl p-3 shadow-xl border-2 border-[#89CFF0] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Disc
              className={`w-7 h-7 text-[#89CFF0] flex-shrink-0 ${isPlayingTrack ? 'animate-spin-slow' : ''}`}
            />
            <div className="min-w-0">
              <p className="font-jua text-xs truncate">{currentTrack.title}</p>
              <p className="text-[10px] text-[#CBD5E1] truncate">{currentTrack.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              aria-label="재생 또는 정지"
              onClick={() => playTrack(currentTrack)}
              className="p-2 rounded-xl bg-[#89CFF0] text-[#2D3A4B]"
            >
              {isPlayingTrack ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => {
                stopTrack();
                setCurrentTrack(null);
              }}
              aria-label="플레이어 닫기"
              className="p-1.5 rounded-xl hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <nav aria-label="모바일 메뉴" className="h-nav h-bottom">
        {navigation}
      </nav>
      {/* ================================================================== */}
      {/* MODAL 1: Notice Letter Popup                                       */}
      {/* ================================================================== */}
      {selectedNotice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="공지 내용"
          className="fixed inset-0 z-50 bg-[#2D3A4B]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border-4 border-[#89CFF0] p-6 shadow-2xl relative max-h-[85vh] overflow-y-auto">
            <button
              aria-label="공지 닫기"
              onClick={() => setSelectedNotice(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-[#EFF4F8] text-[#2D3A4B]"
            >
              <X className="w-4 h-4" />
            </button>
            <span className="inline-block px-3 py-0.5 rounded-full bg-[#E6F4FC] font-jua text-xs text-[#52A7E0] mb-2">
              {selectedNotice.category} · 공지
            </span>
            <h3 className="font-jua text-lg sm:text-xl pr-8 mb-4">{tidy(selectedNotice.title)}</h3>
            <div className="lined-letter p-4 rounded-2xl bg-[#F6FAFD] border border-[#E3E9F0] text-sm whitespace-pre-line text-[#2D3A4B]">
              {selectedNotice.content}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 2: Writing Reader Modal (with S / M / L Font Size Control)   */}
      {/* ================================================================== */}
      {selectedWriting && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="글 읽기"
          className="fixed inset-0 z-50 bg-[#2D3A4B]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#FCFDFE] rounded-3xl border-4 border-[#CBD5E1] p-6 shadow-2xl relative max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="px-3 py-0.5 rounded-full bg-[#E6F4FC] font-jua text-xs text-[#52A7E0]">
                📖 {selectedWriting.category}
              </span>
              <div className="flex items-center gap-1.5">
                <div className="flex bg-[#EFF4F8] rounded-xl p-0.5 border border-[#E3E9F0]">
                  {['S', 'M', 'L'].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => setReaderFontSize(sz)}
                      className={`px-2 py-0.5 rounded-lg font-jua text-xs ${
                        readerFontSize === sz ? 'bg-white text-[#52A7E0] shadow-xs' : 'text-[#94A3B8]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <button
                  aria-label="글 닫기"
                  onClick={() => setSelectedWriting(null)}
                  className="p-1.5 rounded-full bg-[#EFF4F8] text-[#2D3A4B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <h3 className="font-jua text-xl mb-4">{selectedWriting.title}</h3>
            <div
              className={`leading-relaxed whitespace-pre-line text-[#2D3A4B] ${
                readerFontSize === 'S'
                  ? 'text-xs sm:text-sm'
                  : readerFontSize === 'L'
                    ? 'text-base sm:text-lg'
                    : 'text-sm sm:text-base'
              }`}
            >
              {selectedWriting.content}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 3: Admin PIN Unlock                                          */}
      {/* ================================================================== */}
      {showPinModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="관리자 로그인"
          className="fixed inset-0 z-50 bg-[#2D3A4B]/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handlePinSubmit}
            className="w-full max-w-sm bg-white rounded-3xl border-4 border-[#89CFF0] p-6 shadow-2xl space-y-4 text-center"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-jua text-lg">🔑 관리자 모드</h3>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => {
                  setShowPinModal(false);
                  setPinInput('');
                  setPinError('');
                }}
              >
                <X className="w-5 h-5 text-[#5A6B7C]" />
              </button>
            </div>
            <p className="text-xs text-[#5A6B7C]">
              {preview ? '미리보기용 PIN은 1234예요.' : '관리자 PIN을 입력해 주세요.'}
            </p>
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="PIN 4자리"
              className="w-full text-center tracking-widest font-jua text-xl py-2.5 rounded-2xl border-2 border-[#E3E9F0] focus:outline-none focus:border-[#52A7E0]"
              autoFocus
            />
            {pinError && <p className="text-xs text-rose-500 font-jua">{pinError}</p>}
            <button
              type="submit"
              className="w-full py-2.5 rounded-2xl bg-[#89CFF0] border-2 border-[#6EBCEB] border-b-4 border-b-[#52A7E0] font-jua text-sm text-[#2D3A4B]"
            >
              입장하기
            </button>
          </form>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL 4: 1-Person Admin Control Panel                              */}
      {/* ================================================================== */}
      {showAdminPanel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="관리자 설정"
          className="fixed inset-0 z-50 bg-[#2D3A4B]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
        >
          <div className="w-full max-w-2xl bg-white rounded-3xl border-4 border-[#89CFF0] shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            <div className="p-4 bg-[#E6F4FC] border-b-2 border-[#CBD5E1] flex items-center justify-between">
              <h3 className="font-jua text-base sm:text-lg flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#52A7E0]" /> 하루 라운지 설정
              </h3>
              <button
                aria-label="설정 닫기"
                onClick={() => setShowAdminPanel(false)}
                className="p-1.5 rounded-full bg-white border border-[#CBD5E1]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Admin Tabs */}
            <div className="flex gap-1.5 p-3 bg-[#F6FAFD] border-b border-[#E3E9F0] overflow-x-auto">
              {[
                { id: 'basic', label: '기본 설정' },
                { id: 'schedule', label: '스케줄' },
                { id: 'notices', label: '공지' },
                { id: 'polls', label: '투표' },
                { id: 'studio', label: '창작실' },
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setAdminSection(s.id)}
                  className={`px-3.5 py-1.5 rounded-xl font-jua text-xs whitespace-nowrap border ${
                    adminSection === s.id
                      ? 'bg-[#89CFF0] border-[#52A7E0] text-[#2D3A4B]'
                      : 'bg-white border-[#E3E9F0] text-[#5A6B7C]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Admin Body */}
            <div className="p-4 overflow-y-auto space-y-5 flex-1">
              {/* 1. Basic Settings */}
              {adminSection === 'basic' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-jua text-sm mb-2">📡 실시간 방송 상태</label>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.keys(LIVE_STATUS_STYLES).map((st) => (
                        <button
                          key={st}
                          onClick={() => adminUpdateConfig({ liveStatus: st })}
                          className={`py-2 rounded-xl font-jua text-xs border-2 ${
                            channelConfig.liveStatus === st
                              ? 'bg-[#89CFF0] border-[#52A7E0]'
                              : 'bg-[#F6FAFD] border-[#E3E9F0]'
                          }`}
                        >
                          {LIVE_STATUS_STYLES[st as keyof typeof LIVE_STATUS_STYLES].label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-jua text-sm mb-2">💬 홈 배너 인사말</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editBubble}
                        onChange={(e) => setEditBubble(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm"
                      />
                      <button
                        onClick={() => adminUpdateConfig({ speechBubble: editBubble })}
                        className="px-4 py-2 rounded-xl bg-[#89CFF0] font-jua text-xs"
                      >
                        저장
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-jua text-sm mb-2">
                      ⏰ 다음 방송 안내 문구 (비워두면 자동 계산)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editNextCustom}
                        onChange={(e) => setEditNextCustom(e.target.value)}
                        placeholder="예: 오늘 밤 9시 깜짝 라디오!"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-sm"
                      />
                      <button
                        onClick={() => adminUpdateConfig({ nextBroadcastCustom: editNextCustom })}
                        className="px-4 py-2 rounded-xl bg-[#89CFF0] font-jua text-xs"
                      >
                        저장
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-jua text-sm mb-2">☁️ 하늘 테마 무드</label>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.values(SKY_MOODS).map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.id}
                            onClick={() => adminUpdateConfig({ mood: m.id })}
                            className={`py-2.5 rounded-xl font-jua text-xs border-2 flex items-center justify-center gap-1.5 ${
                              channelConfig.mood === m.id
                                ? 'bg-[#E6F4FC] border-[#52A7E0]'
                                : 'bg-[#F6FAFD] border-[#E3E9F0]'
                            }`}
                          >
                            <Icon className="w-4 h-4 text-[#52A7E0]" />
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block font-jua text-sm">🔗 공식 링크 관리 (4종)</label>
                      <button
                        type="button"
                        onClick={() => {
                          setEditLinks(DEFAULT_CHANNEL_CONFIG.links);
                          adminUpdateConfig({ links: DEFAULT_CHANNEL_CONFIG.links });
                        }}
                        className="text-[11px] font-jua text-[#52A7E0] underline"
                      >
                        기본 4종으로 복원
                      </button>
                    </div>
                    <div className="space-y-2">
                      {editLinks.map((lnk, idx) => (
                        <div key={lnk.id || idx} className="grid grid-cols-12 gap-1.5">
                          <input
                            type="text"
                            value={lnk.label}
                            onChange={(e) => {
                              const next = [...editLinks];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setEditLinks(next);
                            }}
                            placeholder="이름"
                            className="col-span-4 px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] text-xs"
                          />
                          <input
                            type="text"
                            value={lnk.url}
                            onChange={(e) => {
                              const next = [...editLinks];
                              next[idx] = { ...next[idx], url: e.target.value };
                              setEditLinks(next);
                            }}
                            placeholder="https://..."
                            className="col-span-8 px-2.5 py-1.5 rounded-xl border border-[#CBD5E1] text-xs"
                          />
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => adminUpdateConfig({ links: editLinks })}
                        className="w-full py-2 rounded-xl bg-[#89CFF0] font-jua text-xs text-[#2D3A4B]"
                      >
                        공식 링크 저장
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. Schedule */}
              {adminSection === 'schedule' && (
                <div className="space-y-4">
                  <form
                    onSubmit={adminAddSchedule}
                    className="bg-[#F6FAFD] p-3.5 rounded-2xl border border-[#E3E9F0] space-y-2.5"
                  >
                    <h4 className="font-jua text-sm">➕ 새 일정 추가</h4>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={newSched.dayIndex}
                        onChange={(e) => setNewSched({ ...newSched, dayIndex: Number(e.target.value) })}
                        className="px-2 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      >
                        {DAYS_KR.map((d, i) => (
                          <option key={d} value={i}>
                            {d}요일
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={newSched.time}
                        onChange={(e) => setNewSched({ ...newSched, time: e.target.value })}
                        placeholder="20:00"
                        className="px-2 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      />
                      <select
                        value={newSched.status}
                        onChange={(e) => setNewSched({ ...newSched, status: e.target.value })}
                        className="px-2 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      >
                        <option value="예정">예정</option>
                        <option value="LIVE">LIVE</option>
                        <option value="게릴라">게릴라</option>
                        <option value="휴방">휴방</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      value={newSched.title}
                      onChange={(e) => setNewSched({ ...newSched, title: e.target.value })}
                      placeholder="방송 제목"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={newSched.note}
                      onChange={(e) => setNewSched({ ...newSched, note: e.target.value })}
                      placeholder="메모 (선택)"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <button type="submit" className="w-full py-2 rounded-xl bg-[#89CFF0] font-jua text-xs">
                      일정 등록
                    </button>
                  </form>

                  <div className="space-y-2">
                    {schedules.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E3E9F0] text-xs gap-2"
                      >
                        <span className="truncate">
                          <strong>[{s.dayLabel}]</strong> {s.time} · {s.title}
                        </span>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            onClick={() => adminCycleScheduleStatus(s)}
                            className="px-2 py-1 rounded-lg bg-[#E6F4FC] font-jua text-[#52A7E0]"
                          >
                            {s.status}
                          </button>
                          <button
                            aria-label="삭제"
                            onClick={() => adminDeleteDoc('schedules', s.id)}
                            className="text-rose-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Notices */}
              {adminSection === 'notices' && (
                <div className="space-y-4">
                  <form
                    onSubmit={adminAddNotice}
                    className="bg-[#F6FAFD] p-3.5 rounded-2xl border border-[#E3E9F0] space-y-2.5"
                  >
                    <h4 className="font-jua text-sm">📌 새 공지 작성</h4>
                    <div className="flex gap-2">
                      <select
                        value={newNotice.category}
                        onChange={(e) => setNewNotice({ ...newNotice, category: e.target.value })}
                        className="px-2 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      >
                        <option value="이벤트">이벤트</option>
                        <option value="콘텐츠">콘텐츠</option>
                        <option value="일반">일반</option>
                      </select>
                      <label className="flex items-center gap-1.5 text-xs font-jua">
                        <input
                          type="checkbox"
                          checked={newNotice.pinned}
                          onChange={(e) => setNewNotice({ ...newNotice, pinned: e.target.checked })}
                        />
                        상단 고정
                      </label>
                    </div>
                    <input
                      type="text"
                      value={newNotice.title}
                      onChange={(e) => setNewNotice({ ...newNotice, title: e.target.value })}
                      placeholder="공지 제목"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <textarea
                      rows={3}
                      value={newNotice.content}
                      onChange={(e) => setNewNotice({ ...newNotice, content: e.target.value })}
                      placeholder="공지 내용"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <button type="submit" className="w-full py-2 rounded-xl bg-[#89CFF0] font-jua text-xs">
                      공지 등록
                    </button>
                  </form>

                  <div className="space-y-2">
                    {notices.map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E3E9F0] text-xs gap-2"
                      >
                        <span className="truncate">
                          {n.pinned ? '📌 ' : ''}[{n.category}] {n.title}
                        </span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => adminTogglePinNotice(n)}
                            className="px-2 py-1 rounded-lg bg-[#EFF4F8] font-jua"
                          >
                            {n.pinned ? '고정해제' : '고정'}
                          </button>
                          <button
                            aria-label="삭제"
                            onClick={() => adminDeleteDoc('notices', n.id)}
                            className="text-rose-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. Polls (Dynamic Options) */}
              {adminSection === 'polls' && (
                <div className="space-y-4">
                  <form
                    onSubmit={adminAddPoll}
                    className="bg-[#F6FAFD] p-3.5 rounded-2xl border border-[#E3E9F0] space-y-2"
                  >
                    <h4 className="font-jua text-sm">🗳️ 새 모로시 안건 투표</h4>
                    <input
                      type="text"
                      value={newPollQuestion}
                      onChange={(e) => setNewPollQuestion(e.target.value)}
                      placeholder="투표 질문"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    {newPollOptions.map((opt, idx) => (
                      <div key={idx} className="flex gap-1.5">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const copy = [...newPollOptions];
                            copy[idx] = e.target.value;
                            setNewPollOptions(copy);
                          }}
                          placeholder={`선택지 ${idx + 1}`}
                          className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                        />
                        {newPollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setNewPollOptions(newPollOptions.filter((_, i) => i !== idx))}
                            className="px-2 text-rose-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setNewPollOptions([...newPollOptions, ''])}
                        className="px-3 py-2 rounded-xl bg-white border border-[#CBD5E1] font-jua text-xs flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> 선택지 추가
                      </button>
                      <button type="submit" className="flex-1 py-2 rounded-xl bg-[#89CFF0] font-jua text-xs">
                        투표 열기
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {polls.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-[#E3E9F0] text-xs gap-2"
                      >
                        <span className="truncate">{p.question}</span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => adminTogglePollOpen(p)}
                            className="px-2 py-1 rounded-lg bg-[#E6F4FC] font-jua flex items-center gap-1"
                          >
                            {p.isOpen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            {p.isOpen ? '마감' : '열기'}
                          </button>
                          <button
                            aria-label="삭제"
                            onClick={() => adminDeleteDoc('polls', p.id)}
                            className="text-rose-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. Studio (Writings & Tracks) */}
              {adminSection === 'studio' && (
                <div className="space-y-4">
                  <form
                    onSubmit={adminAddWriting}
                    className="bg-[#F6FAFD] p-3.5 rounded-2xl border border-[#E3E9F0] space-y-2"
                  >
                    <h4 className="font-jua text-sm">📖 새 글 작성</h4>
                    <div className="flex gap-2">
                      <select
                        value={newWriting.category}
                        onChange={(e) => setNewWriting({ ...newWriting, category: e.target.value })}
                        className="px-2 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      >
                        <option value="에세이">에세이</option>
                        <option value="비하인드">비하인드</option>
                        <option value="세계관">세계관</option>
                      </select>
                      <input
                        type="text"
                        value={newWriting.title}
                        onChange={(e) => setNewWriting({ ...newWriting, title: e.target.value })}
                        placeholder="글 제목"
                        className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newWriting.summary}
                      onChange={(e) => setNewWriting({ ...newWriting, summary: e.target.value })}
                      placeholder="한 줄 요약"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <textarea
                      rows={3}
                      value={newWriting.content}
                      onChange={(e) => setNewWriting({ ...newWriting, content: e.target.value })}
                      placeholder="본문 내용"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <button type="submit" className="w-full py-2 rounded-xl bg-[#89CFF0] font-jua text-xs">
                      서재에 등록
                    </button>
                  </form>

                  <form
                    onSubmit={adminAddTrack}
                    className="bg-[#EFF4F8] p-3.5 rounded-2xl border border-[#E3E9F0] space-y-2"
                  >
                    <h4 className="font-jua text-sm">🎵 새 음악 트랙 등록</h4>
                    <input
                      type="text"
                      value={newTrack.title}
                      onChange={(e) => setNewTrack({ ...newTrack, title: e.target.value })}
                      placeholder="곡 제목"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={newTrack.audioUrl}
                      onChange={(e) => setNewTrack({ ...newTrack, audioUrl: e.target.value })}
                      placeholder="외부 MP3/R2 URL (비워두면 오르골 멜로디 재생)"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <input
                      type="text"
                      value={newTrack.note}
                      onChange={(e) => setNewTrack({ ...newTrack, note: e.target.value })}
                      placeholder="작업 노트"
                      className="w-full px-3 py-2 rounded-xl border border-[#CBD5E1] text-xs bg-white"
                    />
                    <button type="submit" className="w-full py-2 rounded-xl bg-[#89CFF0] font-jua text-xs">
                      음악룸에 추가
                    </button>
                  </form>

                  <div className="space-y-1.5">
                    {writings.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E3E9F0] text-xs"
                      >
                        <span className="truncate">📖 {w.title}</span>
                        <button
                          aria-label="삭제"
                          onClick={() => adminDeleteDoc('writings', w.id)}
                          className="text-rose-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {tracks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-white border border-[#E3E9F0] text-xs"
                      >
                        <span className="truncate">🎵 {t.title}</span>
                        <button
                          aria-label="삭제"
                          onClick={() => adminDeleteDoc('tracks', t.id)}
                          className="text-rose-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

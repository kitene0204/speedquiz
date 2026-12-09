/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  fetchQuizResponses,
  fetchSharedChapters,
  saveSharedChapters,
  subscribeToQuizChanges,
  isSupabaseConfigured,
} from './lib/supabase';
import {
  QuizResponse,
  AppRole,
  VacationSeason,
  ChaptersSettings,
  ChapterConfig,
  CategoryThemeColor,
  CategoryAudience,
  DEFAULT_CHAPTERS,
  getFallbackChapterConfig,
  resolveCategoryAudience,
} from './types';
import { TeacherLobby } from './components/TeacherLobby';
import { TeacherQuiz } from './components/TeacherQuiz';
import { StudentForm } from './components/StudentForm';
import { SupabaseGuideModal } from './components/SupabaseGuideModal';
import { ChapterSettingsModal } from './components/ChapterSettingsModal';
import { CreateCategoryModal } from './components/CreateCategoryModal';
import { CategoryDropdown } from './components/CategoryDropdown';
import { SnowEffect } from './components/SnowEffect';
import { toggleMute, getMuteState, playPopSound } from './lib/sound';
import { getChapterTheme, THEME_PALETTES } from './lib/theme';
import { Users, Presentation, Database, HelpCircle, Settings, Home } from 'lucide-react';

const SEASON_STORAGE_KEY = 'vacation_quiz_season_v1';
const KEYWORD_COUNT_STORAGE_KEY = 'vacation_quiz_keyword_count_v1';
const CHAPTERS_STORAGE_KEY = 'vacation_quiz_chapters_v2';

function readLocalChapters(): ChaptersSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = localStorage.getItem(CHAPTERS_STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object') return null;
    const merged: ChaptersSettings = {
      ...DEFAULT_CHAPTERS,
      ...parsed,
    };
    if (
      merged.training &&
      (merged.training.badge?.includes('윔블던') || merged.training.badge === '교사 연수 윔블던 그린 🎾')
    ) {
      merged.training = { ...merged.training, badge: '' };
    }
    return merged;
  } catch {
    return null;
  }
}

export default function App() {
  // Detect whether the user opened a direct participant QR/share URL (?role=student)
  const isDirectStudentLink = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('role') === 'student';
  }, []);

  // Optional compact theme hints embedded in share URLs for instant first-paint / offline fallback
  const urlThemeHints = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const themeColorParam = params.get('c') as CategoryThemeColor | null;
    const audienceParam = params.get('a') as CategoryAudience | null;
    const titleParam = params.get('t');
    const nameParam = params.get('n');
    const emojiParam = params.get('e');

    const validColor =
      themeColorParam && THEME_PALETTES[themeColorParam] ? themeColorParam : undefined;
    const validAudience =
      audienceParam && ['teacher', 'student', 'general'].includes(audienceParam)
        ? audienceParam
        : undefined;

    if (!validColor && !validAudience && !titleParam && !nameParam && !emojiParam) {
      return null;
    }

    return {
      themeColor: validColor,
      audience: validAudience,
      title: titleParam || undefined,
      name: nameParam || undefined,
      emoji: emojiParam || undefined,
    };
  }, []);

  // Detect role from URL query (e.g. ?role=student) or default to teacher
  const [role, setRole] = useState<AppRole>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryRole = params.get('role');
      if (queryRole === 'student') return 'student';
    }
    return 'teacher';
  });

  // Detect season/mode: summer | winter | training | weekend | holiday | trip | custom
  const [season, setSeason] = useState<VacationSeason>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const querySeason = params.get('season') || params.get('mode');
      if (querySeason) {
        return querySeason;
      }
      const saved = localStorage.getItem(SEASON_STORAGE_KEY);
      if (saved) {
        return saved as VacationSeason;
      }
    }
    return 'summer';
  });

  // Custom chapters configuration (synced across devices via Supabase + cached in localStorage)
  const [chapters, setChapters] = useState<ChaptersSettings>(() => {
    return readLocalChapters() || DEFAULT_CHAPTERS;
  });
  const hasHydratedRemoteChaptersRef = useRef(false);

  const [isChapterSettingsOpen, setIsChapterSettingsOpen] = useState(false);
  const [isCreateCategoryOpen, setIsCreateCategoryOpen] = useState(false);

  // Adjustable number of keywords/questions (문항 수 조절: 기본 3개, 1~8개 조절 가능)
  const [keywordCount, setKeywordCount] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryCount = parseInt(params.get('count') || params.get('keywords') || '', 10);
      if (queryCount >= 1 && queryCount <= 8) {
        return queryCount;
      }
      const saved = localStorage.getItem(KEYWORD_COUNT_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (parsed >= 1 && parsed <= 8) {
          return parsed;
        }
      }
    }
    return 3;
  });

  const [teacherScreen, setTeacherScreen] = useState<'lobby' | 'quiz'>('lobby');
  const [responses, setResponses] = useState<QuizResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(getMuteState());

  const isWinter = season === 'winter';

  const currentChapter = useMemo<ChapterConfig>(() => {
    const savedChapter = chapters[season];
    const base = savedChapter || getFallbackChapterConfig(season);
    const merged: ChapterConfig = savedChapter
      ? { ...base }
      : {
          ...base,
          ...(urlThemeHints?.themeColor ? { themeColor: urlThemeHints.themeColor } : {}),
          ...(urlThemeHints?.audience ? { audience: urlThemeHints.audience } : {}),
          ...(urlThemeHints?.title ? { title: urlThemeHints.title } : {}),
          ...(urlThemeHints?.name ? { name: urlThemeHints.name } : {}),
          ...(urlThemeHints?.emoji ? { emoji: urlThemeHints.emoji } : {}),
        };

    if (merged.badge?.includes('윔블던')) {
      return { ...merged, badge: '' };
    }
    return merged;
  }, [chapters, season, urlThemeHints]);

  const currentTheme = getChapterTheme(currentChapter, season);
  const currentAudience = resolveCategoryAudience(currentChapter, season);
  const isTeacherAudience = currentAudience === 'teacher';

  // Category isolation: Filter responses specifically for the currently active chapter/season
  const filteredResponses = useMemo(() => {
    return responses.filter((r) => (r.season || 'summer') === season);
  }, [responses, season]);

  // Response count per season for visual clarity in category tabs
  const countsBySeason = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of responses) {
      const s = r.season || 'summer';
      counts[s] = (counts[s] || 0) + 1;
    }
    return counts;
  }, [responses]);

  const handleSaveChapters = useCallback((updated: ChaptersSettings) => {
    setChapters(updated);
    try {
      localStorage.setItem(CHAPTERS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
    // Sync updated custom categories & themes to Supabase so all participant devices see it live
    void saveSharedChapters(updated);
  }, []);

  const handleCreateCategory = (newCategory: ChapterConfig, key: string) => {
    const updated = {
      ...chapters,
      [key]: newCategory,
    };
    handleSaveChapters(updated);
    handleSeasonChange(key);
  };

  // Load responses from Supabase (or local storage fallback)
  const refreshResponses = useCallback(async () => {
    try {
      const data = await fetchQuizResponses();
      setResponses(data);
    } catch (err) {
      console.error('Failed to load quiz responses:', err);
    }
  }, []);

  // Load shared chapters from Supabase; bootstrap from presenter's localStorage if cloud has none yet
  const refreshSharedChapters = useCallback(async () => {
    try {
      const remoteChapters = await fetchSharedChapters();
      if (remoteChapters && Object.keys(remoteChapters).length > 0) {
        const merged: ChaptersSettings = {
          ...DEFAULT_CHAPTERS,
          ...remoteChapters,
        };
        hasHydratedRemoteChaptersRef.current = true;
        setChapters(merged);
        try {
          localStorage.setItem(CHAPTERS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
      } else if (!hasHydratedRemoteChaptersRef.current && !isDirectStudentLink) {
        // First-time migration: push presenter's existing localStorage custom categories to Supabase
        const localSaved = readLocalChapters();
        if (localSaved) {
          hasHydratedRemoteChaptersRef.current = true;
          await saveSharedChapters(localSaved);
        }
      }
    } catch (err) {
      console.warn('Failed to sync shared chapters:', err);
    }
  }, [isDirectStudentLink]);

  useEffect(() => {
    document.title = '스피드 퀴즈';

    let active = true;
    const init = async () => {
      try {
        await Promise.all([refreshSharedChapters(), refreshResponses()]);
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();

    // Ensure season and role sync from current URL search params
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const querySeason = params.get('season') || params.get('mode');
      if (querySeason && querySeason !== season) {
        setSeason(querySeason);
      }
      const queryRole = params.get('role');
      if ((queryRole === 'student' || queryRole === 'teacher') && queryRole !== role) {
        setRole(queryRole);
      }
    }

    // Subscribe to Realtime updates (both responses and shared category themes)
    const unsubscribe = subscribeToQuizChanges(
      () => {
        void refreshResponses();
      },
      () => {
        void refreshSharedChapters();
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshResponses, refreshSharedChapters]);

  // Keep URL query in sync when teacher switches role or season
  const syncUrlParams = (newRole: AppRole, newSeason: VacationSeason) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (newRole === 'student') {
        url.searchParams.set('role', 'student');
      } else {
        url.searchParams.delete('role');
      }

      if (newSeason) {
        url.searchParams.set('season', newSeason);
      }
      window.history.pushState({}, '', url.toString());
    }
  };

  const handleKeywordCountChange = (newCount: number) => {
    const clamped = Math.max(1, Math.min(8, newCount));
    setKeywordCount(clamped);
    try {
      localStorage.setItem(KEYWORD_COUNT_STORAGE_KEY, String(clamped));
    } catch {
      // ignore
    }
  };

  const handleRoleChange = (newRole: AppRole) => {
    setRole(newRole);
    syncUrlParams(newRole, season);
  };

  const handleSeasonChange = (newSeason: VacationSeason) => {
    setSeason(newSeason);
    try {
      localStorage.setItem(SEASON_STORAGE_KEY, newSeason);
    } catch {
      // ignore
    }
    syncUrlParams(role, newSeason);
  };

  const handleToggleMute = () => {
    const next = toggleMute();
    setIsMuted(next);
  };

  const handleGoHome = () => {
    if (isDirectStudentLink) return;
    playPopSound();
    handleRoleChange('teacher');
    setTeacherScreen('lobby');
  };

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${currentTheme.pageBg} text-slate-800 selection:bg-amber-300 selection:text-amber-950 font-sans relative`}
    >
      {/* Gentle winter falling snowflakes */}
      {isWinter && <SnowEffect />}

      {/* Top Navigation Bar */}
      <header
        className={`sticky top-0 z-40 border-b-4 transition-colors duration-300 shadow-xs ${currentTheme.headerBg} ${currentTheme.headerBorder}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-18 sm:min-h-20 py-2 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {/* Left: Home Button & App Title */}
          <div className="flex items-center gap-3 select-none min-w-0">
            {isDirectStudentLink ? (
              <div
                className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center font-black border-2 border-white shadow-md shrink-0 text-xl sm:text-2xl ${currentTheme.buttonActive}`}
              >
                <span>{currentChapter.emoji}</span>
              </div>
            ) : (
              <button
                id="top-home-button"
                type="button"
                onClick={handleGoHome}
                className={`relative w-12 h-12 rounded-2xl text-white flex items-center justify-center font-black border-2 border-white transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer group shrink-0 ${currentTheme.buttonActive}`}
                title="홈(메인 화면)으로 이동"
                aria-label="홈 화면으로 이동"
              >
                <Home className="w-6 h-6 stroke-[2.5] transition-transform group-hover:scale-110" />
                <span
                  className="absolute -bottom-1 -right-1 text-xs bg-white rounded-full p-0.5 shadow-xs border border-slate-200 leading-none"
                  title={`${currentChapter.name} 모드`}
                >
                  {currentChapter.emoji}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleGoHome}
              disabled={isDirectStudentLink}
              className={`text-left group focus:outline-hidden min-w-0 ${isDirectStudentLink ? 'cursor-default' : 'cursor-pointer'}`}
              title={isDirectStudentLink ? currentChapter.title : '홈(메인 화면)으로 이동'}
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`font-black text-lg sm:text-2xl tracking-tight transition-colors ${currentTheme.headingText}`}>
                  {currentChapter.title}
                </span>
                {Boolean(currentChapter.badge) && (
                  <span className={`hidden sm:inline-block px-3 py-0.5 rounded-full text-xs font-bold shadow-xs ${currentTheme.buttonActive}`}>
                    {currentChapter.badge}
                  </span>
                )}
              </div>
              <p className={`text-xs font-bold opacity-70 hidden md:block ${currentTheme.headingText}`}>
                {currentChapter.description}
              </p>
            </button>
          </div>

          {/* Center & Right: Presenter Controls (Hidden for direct QR participants so mobile stays clean and focused) */}
          {!isDirectStudentLink ? (
            <>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                {/* Collapsible Category Selector */}
                <CategoryDropdown
                  chapters={chapters}
                  currentSeason={season}
                  onSelectSeason={handleSeasonChange}
                  countsBySeason={countsBySeason}
                  onOpenCreateModal={() => setIsCreateCategoryOpen(true)}
                  onOpenSettingsModal={() => setIsChapterSettingsOpen(true)}
                />

                {/* Role Switcher Tabs */}
                <div
                  className="flex items-center bg-white/95 p-1 rounded-2xl border-2 shadow-xs transition-colors"
                  style={{ borderColor: currentTheme.accentHex }}
                >
                  <button
                    id="role-tab-teacher"
                    type="button"
                    onClick={() => handleRoleChange('teacher')}
                    className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer ${
                      role === 'teacher'
                        ? currentTheme.buttonActive
                        : `${currentTheme.headingText} hover:bg-slate-100`
                    }`}
                  >
                    <Presentation className="w-4 h-4" />
                    <span>{isTeacherAudience ? '진행자 (연수)' : '교사 (진행자)'}</span>
                  </button>
                  <button
                    id="role-tab-student"
                    type="button"
                    onClick={() => handleRoleChange('student')}
                    className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer ${
                      role === 'student'
                        ? currentTheme.buttonActive
                        : `${currentTheme.headingText} hover:bg-slate-100`
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>
                      {isTeacherAudience ? '선생님 (참여)' : currentAudience === 'student' ? '학생 (참여자)' : '참여자 화면'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  id="top-chapter-settings-button"
                  onClick={() => setIsChapterSettingsOpen(true)}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all border-2 bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-[0_3px_0_0_#CBD5E1] cursor-pointer"
                  title="카테고리 제목, 테마 색상, 참여 대상 설정"
                >
                  <Settings className="w-4 h-4 text-slate-700" />
                  <span className="hidden sm:inline">챕터 제목 설정</span>
                  <span className="sm:hidden">챕터 설정</span>
                </button>

                <button
                  id="top-supabase-badge"
                  onClick={() => setIsGuideOpen(true)}
                  className={`hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all border-2 cursor-pointer ${
                    isSupabaseConfigured
                      ? 'bg-emerald-500 text-white border-emerald-600 shadow-[0_3px_0_0_#059669]'
                      : 'bg-white text-[#0369A1] border-[#0EA5E9] shadow-[0_3px_0_0_#BAE6FD] hover:bg-slate-50'
                  }`}
                  title="Supabase 실시간 연동 상태 확인 및 설정 가이드"
                >
                  <span className={`w-2 h-2 rounded-full ${isSupabaseConfigured ? 'bg-white animate-pulse' : 'bg-[#0EA5E9]'}`} />
                  <Database className="w-3.5 h-3.5" />
                  <span>{isSupabaseConfigured ? 'Supabase 연동 중' : 'Supabase 설정'}</span>
                </button>
                <button
                  id="top-guide-icon-button"
                  onClick={() => setIsGuideOpen(true)}
                  className="p-2.5 rounded-xl bg-white text-[#0369A1] border-2 border-slate-200 shadow-xs sm:hidden cursor-pointer"
                  title="설정 가이드"
                >
                  <HelpCircle className="w-5 h-5" />
                </button>
              </div>
            </>
          ) : (
            <div className={`px-3 py-1 rounded-full text-xs font-black border shrink-0 ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder}`}>
              {currentChapter.emoji} {currentChapter.name}
            </div>
          )}
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 flex flex-col justify-center py-6 sm:py-8 px-3 sm:px-6 relative z-20">
        {loading ? (
          <div className={`flex flex-col items-center justify-center p-12 space-y-3 ${currentTheme.headingText}`}>
            <div className="w-10 h-10 border-4 border-current border-t-transparent rounded-full animate-spin" />
            <p className="text-base font-bold">퀴즈 화면을 불러오는 중입니다...</p>
          </div>
        ) : role === 'student' ? (
          <StudentForm
            onBackToTeacher={isDirectStudentLink ? undefined : () => handleRoleChange('teacher')}
            season={season}
            onToggleSeason={isDirectStudentLink ? undefined : handleSeasonChange}
            availableSeasons={Object.keys(chapters)}
            initialKeywordCount={keywordCount}
            onKeywordCountChange={handleKeywordCountChange}
            chapter={currentChapter}
            isDirectParticipant={isDirectStudentLink}
          />
        ) : teacherScreen === 'lobby' ? (
          <TeacherLobby
            responses={filteredResponses}
            allResponses={responses}
            onRefresh={refreshResponses}
            onStartQuiz={() => setTeacherScreen('quiz')}
            onOpenSupabaseGuide={() => setIsGuideOpen(true)}
            onSwitchToStudent={() => handleRoleChange('student')}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            isSupabaseConnected={isSupabaseConfigured}
            season={season}
            onToggleSeason={handleSeasonChange}
            keywordCount={keywordCount}
            onKeywordCountChange={handleKeywordCountChange}
            chapters={chapters}
            onOpenChapterSettings={() => setIsChapterSettingsOpen(true)}
          />
        ) : (
          <TeacherQuiz
            responses={filteredResponses}
            onBackToLobby={() => setTeacherScreen('lobby')}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
            season={season}
            chapter={currentChapter}
          />
        )}
      </main>

      {/* Footer info bar (Presenter only) */}
      {!isDirectStudentLink && (
        <footer className="py-4 max-w-7xl mx-auto px-4 sm:px-8 w-full flex flex-col sm:flex-row justify-between items-center gap-2 relative z-20">
          <p className={`font-bold text-xs sm:text-sm flex items-center gap-2 ${currentTheme.headingText}`}>
            <span className={`w-2.5 h-2.5 rounded-full ${isSupabaseConfigured ? 'bg-emerald-500 animate-pulse' : 'bg-sky-500'}`} />
            <span>슈파베이스 리얼타임 엔진 {isSupabaseConfigured ? '연결됨' : '연동 대기 (로컬 모드)'}</span>
            <span className={`ml-2 px-2 py-0.5 rounded-md bg-white/90 text-xs border font-bold ${currentTheme.headingText} ${currentTheme.surfaceBorder}`}>
              {currentChapter.emoji} {currentChapter.name} 모드 ON
            </span>
          </p>
          <p className={`font-bold text-xs sm:text-sm opacity-60 text-right uppercase tracking-widest ${currentTheme.headingText}`}>
            {currentChapter.name} QUIZ • {season.toUpperCase()} MODE
          </p>
        </footer>
      )}

      {/* Supabase SQL Schema & Guide Modal */}
      <SupabaseGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {/* Create New Activity Category Modal */}
      <CreateCategoryModal
        isOpen={isCreateCategoryOpen}
        onClose={() => setIsCreateCategoryOpen(false)}
        onCreate={handleCreateCategory}
        existingKeys={Object.keys(chapters)}
      />

      {/* Chapter Titles & Settings Customization Modal */}
      <ChapterSettingsModal
        isOpen={isChapterSettingsOpen}
        onClose={() => setIsChapterSettingsOpen(false)}
        chapters={chapters}
        onSave={handleSaveChapters}
        activeMode={season}
        onOpenCreateCategory={() => {
          setIsChapterSettingsOpen(false);
          setIsCreateCategoryOpen(true);
        }}
      />
    </div>
  );
}

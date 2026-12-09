import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Play,
  RotateCcw,
  Trash2,
  Users,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  Eye,
  EyeOff,
  Database,
  Volume2,
  VolumeX,
  PlusCircle,
  HelpCircle,
  Snowflake,
  GraduationCap,
  Sliders,
  Plus,
  Minus,
  Settings,
  ArrowRightLeft,
  ArrowRight,
  X,
} from 'lucide-react';
import {
  QuizResponse,
  VacationSeason,
  ChaptersSettings,
  DEFAULT_CHAPTERS,
  getFallbackChapterConfig,
  resolveCategoryAudience,
} from '../types';
import {
  deleteAllResponses,
  deleteSingleResponse,
  resetShownStatusAll,
  seedSampleResponses,
  updateResponseSeason,
  moveAllResponsesToSeason,
} from '../lib/supabase';
import { playPopSound } from '../lib/sound';
import { getChapterTheme } from '../lib/theme';

interface TeacherLobbyProps {
  responses: QuizResponse[];
  allResponses?: QuizResponse[];
  onRefresh?: () => void;
  onStartQuiz: () => void;
  onOpenSupabaseGuide: () => void;
  onSwitchToStudent: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isSupabaseConnected: boolean;
  season: VacationSeason;
  onToggleSeason: (newSeason: VacationSeason) => void;
  keywordCount?: number;
  onKeywordCountChange?: (count: number) => void;
  chapters?: ChaptersSettings;
  onOpenChapterSettings?: () => void;
}

export function TeacherLobby({
  responses,
  allResponses,
  onRefresh,
  onStartQuiz,
  onOpenSupabaseGuide,
  onSwitchToStudent,
  isMuted,
  onToggleMute,
  isSupabaseConnected,
  season,
  onToggleSeason,
  keywordCount = 3,
  onKeywordCountChange,
  chapters,
  onOpenChapterSettings,
}: TeacherLobbyProps) {
  const [copied, setCopied] = useState(false);
  const [hideNames, setHideNames] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pendingDeleteSingle, setPendingDeleteSingle] = useState<QuizResponse | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [selectedResponseForMove, setSelectedResponseForMove] = useState<QuizResponse | null>(null);

  const isWinter = season === 'winter';
  const currentChapter = (chapters && chapters[season]) || getFallbackChapterConfig(season);
  const currentTheme = getChapterTheme(currentChapter, season);
  const audience = resolveCategoryAudience(currentChapter, season);
  const isTeacherAudience = audience === 'teacher';
  const isStudentAudience = audience === 'student';
  const chapterKeys = Object.keys(chapters || DEFAULT_CHAPTERS);

  // Student participation URL with season, keyword count, and lightweight theme fallback hints
  const studentUrl =
    typeof window !== 'undefined'
      ? (() => {
          const url = new URL(`${window.location.origin}${window.location.pathname}`);
          url.searchParams.set('role', 'student');
          url.searchParams.set('season', season);
          url.searchParams.set('count', String(keywordCount));
          if (currentChapter.themeColor) {
            url.searchParams.set('c', currentChapter.themeColor);
          }
          if (audience) {
            url.searchParams.set('a', audience);
          }
          return url.toString();
        })()
      : '';

  const totalCount = responses.length;
  const unshownCount = responses.filter((r) => !r.is_shown).length;
  const shownCount = totalCount - unshownCount;

  // Track counts across all seasons to assist the teacher if responses went to summer
  const summerCountInAll = (allResponses || []).filter((r) => (r.season || 'summer') === 'summer').length;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(studentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      playPopSound();
    } catch {
      // Fallback
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      await seedSampleResponses(season, currentChapter);
      playPopSound();
      if (onRefresh) onRefresh();
    } finally {
      setIsSeeding(false);
    }
  };

  const handleResetShown = async () => {
    await resetShownStatusAll(season);
    playPopSound();
    if (onRefresh) onRefresh();
  };

  const handleDeleteAll = async () => {
    await deleteAllResponses(season);
    setShowDeleteConfirm(false);
    playPopSound();
    if (onRefresh) onRefresh();
  };

  const handleMoveAllToSeason = async (fromSeason: VacationSeason, toSeason: VacationSeason) => {
    setIsMoving(true);
    try {
      await moveAllResponsesToSeason(fromSeason, toSeason);
      playPopSound();
      if (onRefresh) onRefresh();
    } finally {
      setIsMoving(false);
    }
  };

  const handleSingleMove = async (itemId: string, targetSeason: VacationSeason) => {
    await updateResponseSeason(itemId, targetSeason);
    playPopSound();
    if (onRefresh) onRefresh();
    setSelectedResponseForMove(null);
  };

  const handleConfirmDeleteSingle = async () => {
    if (!pendingDeleteSingle) return;
    await deleteSingleResponse(pendingDeleteSingle.id);
    setPendingDeleteSingle(null);
    playPopSound();
    if (onRefresh) onRefresh();
  };

  const toggleSeasonMode = () => {
    playPopSound();
    const currentIndex = chapterKeys.indexOf(season);
    const nextIndex = (currentIndex + 1) % chapterKeys.length;
    onToggleSeason(chapterKeys[nextIndex] || 'summer');
  };

  const seedButtonLabel = isSeeding
    ? '추가 중...'
    : isTeacherAudience
    ? '🎓 테스트용 선생님 6명 채우기'
    : season === 'winter'
    ? '⛄ 테스트용 겨울방학 학생 6명 채우기'
    : season === 'summer'
    ? '🏖️ 테스트용 여름방학 학생 6명 채우기'
    : `${currentChapter.emoji} 테스트용 ${currentChapter.name} 참여자 6명 채우기`;

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 space-y-6 select-none animate-fadeIn">
      {/* Alert Banner: Prompt to import responses from summer if they arrived there */}
      {season === 'winter' && summerCountInAll > 0 && (
        <div className="bg-amber-50 border-4 border-amber-300 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md animate-bounce-subtle">
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-amber-950 flex items-center justify-center shrink-0 text-2xl font-black shadow-xs">
              💡
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-amber-950 text-base sm:text-lg">
                  여름방학 쪽에 학생 응답이 <span className="text-rose-600 underline font-extrabold">{summerCountInAll}명</span> 대기 중입니다!
                </h3>
                <span className="hidden md:inline-block px-2 py-0.5 rounded-full text-xs font-black bg-amber-200 text-amber-900">
                  원클릭 이동 지원
                </span>
              </div>
              <p className="text-xs sm:text-sm text-amber-900/80 font-bold mt-0.5">
                학생들이 겨울방학 퀴즈를 위해 제출한 응답이라면 아래 버튼을 눌러 겨울방학 대기실로 즉시 옮길 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="import-summer-responses-button"
            onClick={() => handleMoveAllToSeason('summer', 'winter')}
            disabled={isMoving}
            className="shrink-0 w-full sm:w-auto px-6 py-3 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-black text-sm flex items-center justify-center gap-2 shadow-[0_4px_0_0_#0284C7] active:translate-y-1 active:shadow-none cursor-pointer transition-all"
          >
            <ArrowRightLeft className="w-4 h-4 stroke-[3]" />
            <span>{isMoving ? '이동 처리 중...' : '여름방학 응답을 겨울방학으로 가져오기 ➔'}</span>
          </button>
        </div>
      )}

      {/* Top Banner / Classroom Title */}
      <div
        className={`bg-white rounded-[40px] sm:rounded-[48px] border-6 sm:border-8 overflow-hidden transition-colors ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
      >
        <div
          className={`p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left transition-colors border-b-4 ${currentTheme.headerBg} ${currentTheme.headerBorder}`}
        >
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full font-black text-xs ${currentTheme.buttonActive}`}>
                {isTeacherAudience ? <GraduationCap className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>
                  {isTeacherAudience ? '연수 진행자 모드' : '진행자 모드'} ({currentChapter.name} 대기실 {currentChapter.emoji})
                </span>
              </div>
              <button
                type="button"
                onClick={toggleSeasonMode}
                className={`px-3 py-1 rounded-full text-xs font-black border transition-all cursor-pointer ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder} hover:opacity-80`}
                title="클릭하여 다른 카테고리로 전환"
              >
                <span>{currentChapter.emoji} {currentChapter.name} 모드 (클릭 전환)</span>
              </button>
            </div>
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight ${currentTheme.headingText}`}>
              {currentChapter.title} {currentChapter.emoji}
            </h1>
            <p className={`opacity-80 text-sm sm:text-base font-bold max-w-xl ${currentTheme.headingText}`}>
              {currentChapter.description}
            </p>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-3 justify-center md:justify-end">
            {onOpenChapterSettings && (
              <button
                id="lobby-chapter-settings-button"
                onClick={onOpenChapterSettings}
                className="px-4 py-3 rounded-2xl border-2 font-black text-xs sm:text-sm transition-all flex items-center gap-2 bg-white text-slate-700 border-slate-300 shadow-[0_4px_0_0_#CBD5E1] hover:bg-slate-50 cursor-pointer"
                title="카테고리 제목, 테마 색상, 참여 대상 수정"
              >
                <Settings className="w-4 h-4 text-slate-600" />
                <span>챕터 제목 설정</span>
              </button>
            )}

            <button
              id="toggle-sound-button"
              onClick={onToggleMute}
              className={`px-4 py-3 rounded-2xl border-2 font-black text-sm transition-all flex items-center gap-2 cursor-pointer ${
                isMuted
                  ? 'bg-slate-100 text-slate-400 border-slate-300'
                  : `bg-white ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`
              }`}
              title={isMuted ? '효과음 켜기' : '효과음 음소거'}
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className={`w-5 h-5 ${currentTheme.accentText}`} />}
              <span>{isMuted ? '음소거' : '효과음'}</span>
            </button>

            <button
              id="open-supabase-guide-button"
              onClick={onOpenSupabaseGuide}
              className={`px-4 py-3 rounded-2xl border-2 font-black text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer ${
                isSupabaseConnected
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white border-emerald-600 shadow-[0_4px_0_0_#059669]'
                  : `bg-white hover:bg-slate-50 ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`
              }`}
            >
              <Database className="w-4 h-4" />
              <span>{isSupabaseConnected ? 'Supabase 연동 중' : 'Supabase 설정'}</span>
            </button>

            <button
              id="switch-student-preview-button"
              onClick={onSwitchToStudent}
              className={`px-4 py-3 rounded-2xl font-black text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer ${currentTheme.buttonActive}`}
            >
              <ExternalLink className="w-4 h-4" />
              <span>
                {isTeacherAudience
                  ? '선생님 참여 화면 미리보기'
                  : isStudentAudience
                  ? '학생 화면 미리보기'
                  : '참여자 화면 미리보기'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left = QR & Access, Right = Participants & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Column: QR Code Card (Big for classroom/training projection) */}
        <div
          className={`lg:col-span-5 bg-white rounded-[36px] sm:rounded-[44px] p-6 sm:p-8 border-6 flex flex-col items-center text-center space-y-5 transition-colors ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
        >
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black border-2 ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder}`}>
            <span>
              {isTeacherAudience
                ? `🎓 선생님 참여 QR 코드 (${currentChapter.name})`
                : isStudentAudience
                ? `📱 학생 참여 QR 코드 (${currentChapter.name})`
                : `📱 참여자 QR 코드 (${currentChapter.name})`}
            </span>
          </div>

          <h2 className={`text-2xl sm:text-3xl font-black tracking-tight ${currentTheme.headingText}`}>
            카메라로 QR을 스캔하세요!
          </h2>

          {/* QR Code Container */}
          <div
            id="qr-code-display-card"
            className={`p-5 sm:p-6 rounded-3xl border-4 flex items-center justify-center transition-transform hover:scale-[1.02] ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`}
          >
            <QRCodeSVG
              value={studentUrl}
              size={220}
              level="M"
              includeMargin={false}
              className="rounded-xl shadow-xs bg-white p-1"
            />
          </div>

          {/* Direct URL copy */}
          <div className="w-full space-y-2 pt-2">
            <p className={`text-xs opacity-70 font-bold ${currentTheme.headingText}`}>
              QR 스캔이 어렵다면 아래 주소로 직접 접속할 수 있습니다:
            </p>
            <div className={`flex items-center gap-2 border-2 rounded-2xl p-2 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
              <input
                type="text"
                readOnly
                value={studentUrl}
                className={`w-full bg-transparent text-xs font-mono px-2 outline-hidden truncate font-bold ${currentTheme.headingText}`}
              />
              <button
                id="copy-student-url-button"
                onClick={handleCopyUrl}
                className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1 active:translate-y-0.5 cursor-pointer ${currentTheme.buttonActive}`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>복사됨!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>주소 복사</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Question / Keyword Count Adjuster Card */}
          <div
            id="question-count-adjuster"
            className={`w-full rounded-3xl p-4 sm:p-5 border-3 text-left space-y-3 transition-colors ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className={`w-4 h-4 ${currentTheme.accentText}`} />
                <span className={`font-black text-sm sm:text-base ${currentTheme.headingText}`}>
                  문항 수 조절 (키워드 개수)
                </span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black shadow-xs ${currentTheme.buttonActive}`}>
                기본 {keywordCount}개
              </span>
            </div>

            <p className="text-xs text-slate-600 font-bold leading-relaxed">
              참여자가 작성할 키워드 문항 수를 설정합니다. QR 코드 링크에 자동 반영되며, 참여자 화면에서도 자유롭게 문항을 추가/삭제할 수 있습니다.
            </p>

            {/* Stepper and Quick Presets */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="decrease-keyword-count-button"
                  disabled={keywordCount <= 1}
                  onClick={() => {
                    if (onKeywordCountChange && keywordCount > 1) {
                      onKeywordCountChange(keywordCount - 1);
                      playPopSound();
                    }
                  }}
                  className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300 disabled:opacity-30 disabled:pointer-events-none text-slate-700 font-black flex items-center justify-center shadow-xs cursor-pointer active:scale-95"
                  title="문항 수 1개 줄이기"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <div className={`flex-1 flex items-center justify-center bg-white border-2 border-slate-300 rounded-xl h-10 font-black text-sm ${currentTheme.headingText}`}>
                  <span>{keywordCount}개 문항</span>
                </div>

                <button
                  type="button"
                  id="increase-keyword-count-button"
                  disabled={keywordCount >= 8}
                  onClick={() => {
                    if (onKeywordCountChange && keywordCount < 8) {
                      onKeywordCountChange(keywordCount + 1);
                      playPopSound();
                    }
                  }}
                  className="w-10 h-10 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-300 disabled:opacity-30 disabled:pointer-events-none text-slate-700 font-black flex items-center justify-center shadow-xs cursor-pointer active:scale-95"
                  title="문항 수 1개 늘리기"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-6 gap-1.5 pt-1">
                {[1, 2, 3, 4, 5, 6].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      if (onKeywordCountChange) {
                        onKeywordCountChange(num);
                        playPopSound();
                      }
                    }}
                    className={`py-1.5 rounded-xl font-black text-xs transition-all border-2 cursor-pointer ${
                      keywordCount === num
                        ? `${currentTheme.tabActive} border-transparent`
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {num}개
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Status, Control Panel, Participants List */}
        <div className="lg:col-span-7 space-y-6">
          {/* Real-time Status Card */}
          <div
            className={`bg-white rounded-[36px] sm:rounded-[44px] p-6 sm:p-8 border-6 space-y-6 transition-colors ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black border-2 ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder} ${currentTheme.chipShadow}`}>
                  {isTeacherAudience ? (
                    <GraduationCap className="w-7 h-7" />
                  ) : isWinter ? (
                    <Snowflake className="w-7 h-7" />
                  ) : (
                    <Users className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`text-xl sm:text-2xl font-black ${currentTheme.headingText}`}>실시간 제출 현황</h3>
                    <span className="flex h-3 w-3 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-[#22C55E]"></span>
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    {isTeacherAudience
                      ? '선생님들이 키워드를 제출하면 숫자가 실시간으로 올라갑니다.'
                      : isStudentAudience
                      ? '학생들이 제출하면 숫자가 실시간으로 올라갑니다.'
                      : '참여자들이 제출하면 숫자가 실시간으로 올라갑니다.'}
                  </p>
                </div>
              </div>

              {/* Big Count Badge */}
              <div className={`flex items-baseline gap-1.5 px-6 py-3 rounded-2xl self-start sm:self-auto border-3 ${currentTheme.badgeBg}`}>
                <span className={`text-3xl sm:text-4xl font-black ${currentTheme.headingText}`}>
                  {totalCount}
                </span>
                <span className={`text-sm font-black opacity-70 ${currentTheme.headingText}`}>명 제출 완료</span>
              </div>
            </div>

            {/* Launch Quiz Button */}
            <div className="space-y-3">
              <button
                id="start-quiz-button"
                onClick={onStartQuiz}
                disabled={totalCount === 0}
                className="w-full py-5 px-6 rounded-2xl text-white font-black text-xl sm:text-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer bg-[#22C55E] hover:bg-[#16A34A] shadow-[0_8px_0_0_#16A34A] hover:translate-y-1 hover:shadow-[0_4px_0_0_#16A34A]"
              >
                <Play className="w-6 h-6 fill-white shrink-0" />
                <span>
                  {totalCount === 0
                    ? isTeacherAudience
                      ? '선생님들의 응답을 기다리는 중...'
                      : isStudentAudience
                      ? '학생들의 응답을 기다리는 중...'
                      : '참여자들의 응답을 기다리는 중...'
                    : unshownCount === 0
                    ? `${currentChapter.name} 퀴즈 완료 (다시 시작하기)`
                    : `${currentChapter.emoji} ${currentChapter.name} 퀴즈 시작하기! (남은 문제: ${unshownCount}개)`}
                </span>
              </button>

              {shownCount > 0 && (
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-2">
                  <span>진행된 퀴즈: {shownCount}개 / 전체: {totalCount}개</span>
                  <button
                    onClick={handleResetShown}
                    className={`underline flex items-center gap-1 font-black cursor-pointer ${currentTheme.accentText}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>출제 상태 초기화 (처음부터)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Helper tools: Seed Demo Data & Delete */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t-2 border-slate-100">
              <button
                id="seed-demo-data-button"
                onClick={handleSeed}
                disabled={isSeeding}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-xs font-black transition-all border-2 active:translate-y-1 active:shadow-none cursor-pointer ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`}
              >
                <PlusCircle className={`w-4 h-4 ${currentTheme.accentText}`} />
                <span>{seedButtonLabel}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  id="lobby-move-responses-button"
                  onClick={() => setSelectedResponseForMove(responses[0] || null)}
                  disabled={totalCount === 0}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black transition-all border-2 active:translate-y-1 active:shadow-none disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer ${currentTheme.surfaceBg} ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`}
                  title="현재 응답들을 다른 카테고리로 이동"
                >
                  <ArrowRightLeft className={`w-4 h-4 ${currentTheme.accentText}`} />
                  <span>카테고리 이동</span>
                </button>

                <button
                  id="delete-all-button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={totalCount === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black transition-all border-2 border-rose-200 shadow-[0_3px_0_0_#FECDD3] active:translate-y-1 active:shadow-none disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>전체 응답 삭제</span>
                </button>
              </div>
            </div>
          </div>

          {/* Participant List Preview Card */}
          <div
            className={`bg-white rounded-[36px] p-6 border-6 space-y-4 transition-colors ${currentTheme.cardBorder} ${currentTheme.cardShadowSm}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h4 className={`font-black text-base ${currentTheme.headingText}`}>
                  참여자 목록 ({totalCount}명)
                </h4>
                <button
                  type="button"
                  onClick={() => setHideNames(!hideNames)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder} ${currentTheme.headingText}`}
                  title="화면 공유 중 스포일러를 방지합니다"
                >
                  {hideNames ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{hideNames ? '이름 가림(보안)' : '이름 보이기'}</span>
                </button>
              </div>

              <span className="text-xs font-bold text-slate-400">
                {hideNames ? '🔒 스포일러 방지 중' : '👀 이름 표시 중'}
              </span>
            </div>

            {totalCount === 0 ? (
              <div className={`p-8 text-center rounded-2xl border-2 border-dashed text-slate-400 space-y-2 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
                <HelpCircle className={`w-8 h-8 mx-auto opacity-40 ${currentTheme.accentText}`} />
                <p className={`text-sm font-bold opacity-60 ${currentTheme.headingText}`}>
                  {isTeacherAudience
                    ? '아직 제출한 선생님이 없습니다.'
                    : isStudentAudience
                    ? '아직 제출한 학생이 없습니다.'
                    : '아직 제출한 참여자가 없습니다.'}
                </p>
                <p className={`text-xs opacity-50 font-medium ${currentTheme.headingText}`}>
                  QR코드를 스캔해 제출하거나, 위 &apos;테스트용 채우기&apos; 버튼을 눌러보세요!
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                {responses.map((item, idx) => {
                  const displayName = hideNames
                    ? isTeacherAudience
                      ? `선생님 #${idx + 1}`
                      : isStudentAudience
                      ? `학생 #${idx + 1}`
                      : `참여자 #${idx + 1}`
                    : item.student_name;
                  return (
                    <div
                      key={item.id}
                      className={`group px-3 py-1.5 rounded-xl border-2 text-xs font-black flex items-center gap-1.5 transition-all ${
                        item.is_shown
                          ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                          : `${currentTheme.surfaceBg} ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`
                      }`}
                    >
                      <span>{displayName}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md bg-white font-mono border ${currentTheme.accentText} ${currentTheme.surfaceBorder}`}>
                        {item.keywords.length}개
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedResponseForMove(item)}
                        className="opacity-60 group-hover:opacity-100 hover:text-slate-900 p-0.5 rounded-sm hover:bg-white/80 transition-all cursor-pointer"
                        title={`${item.student_name}의 응답 카테고리 변경`}
                      >
                        <ArrowRightLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playPopSound();
                          setPendingDeleteSingle(item);
                        }}
                        className="opacity-40 group-hover:opacity-100 hover:text-rose-600 p-0.5 rounded-sm hover:bg-rose-100 transition-all cursor-pointer"
                        title={`${item.student_name} 응답 삭제`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Single Response Delete Confirmation Modal */}
      {pendingDeleteSingle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-[32px] p-6 max-w-sm w-full shadow-[0_16px_0_0_#E11D48] space-y-4 border-6 border-[#FECDD3]">
            <h3 className="text-xl font-black text-slate-900">응답 삭제 확인</h3>
            <p className="text-slate-600 text-sm font-bold leading-relaxed">
              <strong className="text-rose-600">&apos;{pendingDeleteSingle.student_name}&apos;</strong> 참여자의 응답을 삭제하시겠습니까?
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteSingle(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-sm cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSingle}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm shadow-[0_3px_0_0_#9F1239] cursor-pointer"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Category Migration Modal */}
      {selectedResponseForMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div
            id="move-category-dialog"
            className={`bg-white rounded-[36px] p-6 sm:p-8 max-w-md w-full space-y-5 border-6 ${currentTheme.surfaceBorder} ${currentTheme.cardShadow}`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border-2 ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder}`}>
                <ArrowRightLeft className="w-6 h-6 stroke-[3]" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">응답 카테고리 이동</h3>
                <p className="text-xs font-bold text-slate-500">
                  선택한 응답을 다른 카테고리로 안전하게 이동합니다
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
              <div className="text-slate-500 font-bold">현재 선택된 참여자:</div>
              <div className={`font-black text-sm ${currentTheme.headingText}`}>
                {selectedResponseForMove.student_name} ({selectedResponseForMove.keywords.join(', ')})
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700">
                어느 카테고리로 이동하시겠습니까?
              </label>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                {chapterKeys
                  .filter((k) => k !== season)
                  .map((targetKey) => {
                    const targetConfig = (chapters && chapters[targetKey]) || DEFAULT_CHAPTERS[targetKey];
                    if (!targetConfig) return null;
                    return (
                      <div key={targetKey} className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleSingleMove(selectedResponseForMove.id, targetKey)}
                          disabled={isMoving}
                          className="flex-1 p-2.5 rounded-xl border-2 border-slate-200 hover:border-sky-400 bg-white hover:bg-sky-50 text-left font-black text-xs text-slate-800 flex items-center justify-between transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <span className="text-lg">{targetConfig.emoji}</span>
                            <span>{targetConfig.name}으로 이 1명만 이동</span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                        </button>

                        {totalCount > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              handleMoveAllToSeason(season, targetKey);
                              setSelectedResponseForMove(null);
                            }}
                            disabled={isMoving}
                            className="px-3 py-2 rounded-xl border-2 border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 font-black text-[11px] whitespace-nowrap transition-colors cursor-pointer"
                            title="현재 카테고리의 모든 응답을 함께 이동"
                          >
                            전체 {totalCount}명 이동
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedResponseForMove(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition-colors cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div
            id="delete-confirm-dialog"
            className="bg-white rounded-[36px] p-6 sm:p-8 max-w-md w-full shadow-[0_20px_0_0_#E11D48] space-y-4 border-6 border-[#FECDD3]"
          >
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center border-2 border-rose-300">
              <Trash2 className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-black text-slate-900">[{currentChapter.name}] 응답 초기화</h3>
            <p className="text-slate-600 text-sm font-bold leading-relaxed">
              현재 <span className={currentTheme.headingText}>[{currentChapter.name} {currentChapter.emoji}]</span> 챕터에 제출된 <strong className="text-rose-600">{totalCount}명</strong>의 응답 데이터가 삭제됩니다.<br />
              <span className="text-xs text-slate-400 mt-1 inline-block">※ 다른 카테고리의 응답과 카테고리 설정은 안전하게 유지됩니다.</span>
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-sm transition-colors shadow-[0_3px_0_0_#CBD5E1] cursor-pointer"
              >
                취소
              </button>
              <button
                id="confirm-delete-all-button"
                onClick={handleDeleteAll}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-sm transition-colors shadow-[0_3px_0_0_#9F1239] cursor-pointer"
              >
                삭제하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

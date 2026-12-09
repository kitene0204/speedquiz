import { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Shuffle,
  Users,
} from 'lucide-react';
import {
  QuizResponse,
  VacationSeason,
  ChapterConfig,
  getFallbackChapterConfig,
  resolveCategoryAudience,
} from '../types';
import { markResponseAsShown, resetShownStatusAll } from '../lib/supabase';
import { playFanfareSound, playPopSound } from '../lib/sound';
import { getChapterTheme } from '../lib/theme';

interface TeacherQuizProps {
  responses: QuizResponse[];
  onBackToLobby: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  season: VacationSeason;
  chapter?: ChapterConfig;
}

export function TeacherQuiz({
  responses,
  onBackToLobby,
  isMuted,
  onToggleMute,
  season,
  chapter,
}: TeacherQuizProps) {
  const [currentQuiz, setCurrentQuiz] = useState<QuizResponse | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const currentChapter = chapter || getFallbackChapterConfig(season);
  const currentTheme = getChapterTheme(currentChapter, season);
  const audience = resolveCategoryAudience(currentChapter, season);
  const isTeacherAudience = audience === 'teacher';
  const isStudentAudience = audience === 'student';
  const isWinterVacation = season === 'winter' || currentChapter.name.includes('겨울방학');
  const isSummerVacation = season === 'summer' || currentChapter.name.includes('여름방학');

  // Compute stats
  const totalCount = responses.length;
  const completedCount = responses.filter((r) => r.is_shown).length;
  const unshownItems = responses.filter((r) => !r.is_shown);

  // Select a random unshown response
  const pickRandomUnshown = useCallback((available: QuizResponse[], excludeId?: string) => {
    const candidates = excludeId ? available.filter((r) => r.id !== excludeId) : available;
    const pool = candidates.length > 0 ? candidates : available;
    if (pool.length === 0) return null;
    const randomIndex = Math.floor(Math.random() * pool.length);
    return pool[randomIndex];
  }, []);

  // Initialize or re-pick when responses change
  useEffect(() => {
    if (!currentQuiz) {
      const next = pickRandomUnshown(unshownItems);
      if (next) {
        setCurrentQuiz(next);
        setIsRevealed(false);
      }
    } else {
      const stillExists = responses.find((r) => r.id === currentQuiz.id);
      if (!stillExists) {
        const next = pickRandomUnshown(unshownItems);
        setCurrentQuiz(next);
        setIsRevealed(false);
      }
    }
  }, [responses, unshownItems, currentQuiz, pickRandomUnshown]);

  const fireConfetti = () => {
    try {
      const count = 200;
      const defaults = {
        origin: { y: 0.7 },
        zIndex: 9999,
      };

      const fire = (particleRatio: number, opts: confetti.Options) => {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio),
        });
      };

      fire(0.25, { spread: 26, startVelocity: 55 });
      fire(0.2, { spread: 60 });
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
      fire(0.1, { spread: 120, startVelocity: 45 });
    } catch {
      // ignore
    }
  };

  const handleRevealAnswer = async () => {
    if (!currentQuiz || isRevealed) return;
    setIsRevealed(true);
    playFanfareSound();
    fireConfetti();
    await markResponseAsShown(currentQuiz.id, true);
  };

  const handleNextQuiz = async () => {
    playPopSound();
    if (currentQuiz && !currentQuiz.is_shown) {
      await markResponseAsShown(currentQuiz.id, true);
    }

    const remaining = unshownItems.filter((r) => r.id !== currentQuiz?.id);
    if (remaining.length > 0) {
      const next = pickRandomUnshown(remaining);
      setCurrentQuiz(next);
      setIsRevealed(false);
    } else {
      setCurrentQuiz(null);
      setIsRevealed(false);
      fireConfetti();
    }
  };

  const handleShuffleAnother = () => {
    playPopSound();
    const next = pickRandomUnshown(unshownItems, currentQuiz?.id);
    if (next) {
      setCurrentQuiz(next);
      setIsRevealed(false);
    }
  };

  const handleResetAllQuiz = async () => {
    await resetShownStatusAll(season);
    playPopSound();
    setIsRevealed(false);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const eyebrowText = isTeacherAudience
    ? `어떤 선생님의 이야기일까요? ${currentChapter.emoji}`
    : isWinterVacation
    ? '누구의 겨울방학일까요? ❄️'
    : isSummerVacation
    ? '누구의 방학일까요? 🏖️'
    : `누구의 ${currentChapter.name} 이야기일까요? ${currentChapter.emoji}`;

  const revealSubtitle = isTeacherAudience
    ? '선생님의 특별하고 흥미로운 이야기였습니다! 👏✨'
    : isWinterVacation
    ? '친구의 신나는 겨울방학 이야기였습니다! ⛄❄️'
    : isSummerVacation
    ? '친구의 즐거운 방학 이야기였습니다! 👏'
    : `${currentChapter.name}의 멋진 이야기였습니다! 👏✨`;

  // If all completed or no items
  const isFinished = totalCount > 0 && unshownItems.length === 0 && (!currentQuiz || isRevealed);

  if (isFinished && !currentQuiz) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 py-8 animate-fadeIn">
        <div
          className={`bg-white rounded-[40px] sm:rounded-[48px] flex flex-col overflow-hidden border-6 sm:border-8 p-6 sm:p-12 text-center space-y-8 ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
        >
          <div className={`w-24 h-24 mx-auto rounded-3xl flex items-center justify-center rotate-3 border-4 text-4xl ${currentTheme.pillBg} ${currentTheme.pillText} shadow-[0_8px_0_0_#CBD5E1] ${currentTheme.pillBorder}`}>
            {currentChapter.emoji}
          </div>

          <div className="space-y-3">
            <h1 className={`text-3xl sm:text-5xl font-black tracking-tight ${currentTheme.headingText}`}>
              와아! 모든 {currentChapter.name} 퀴즈 완료! {currentChapter.emoji}🎉
            </h1>
            <p className="text-slate-600 text-base sm:text-lg max-w-lg mx-auto font-bold">
              {isTeacherAudience ? (
                <>참여하신 선생님 <strong className={currentTheme.headingText}>{totalCount}분</strong>의 키워드를 모두 함께 나누었습니다!</>
              ) : isStudentAudience ? (
                <>우리 반 친구 <strong className={currentTheme.headingText}>{totalCount}명</strong>의 {currentChapter.name} 키워드를 모두 맞혔습니다!</>
              ) : (
                <>참여자 <strong className={currentTheme.headingText}>{totalCount}명</strong>의 {currentChapter.name} 키워드를 모두 맞혔습니다!</>
              )}
            </p>
          </div>

          {/* All Responses Gallery */}
          <div className={`rounded-3xl p-6 sm:p-8 border-4 text-left space-y-4 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
            <h2 className={`text-lg font-black flex items-center gap-2 ${currentTheme.headingText}`}>
              <Users className={`w-5 h-5 ${currentTheme.accentText}`} />
              <span>
                {isTeacherAudience
                  ? `선생님들의 키워드 모아보기 (${totalCount}명)`
                  : isStudentAudience
                  ? `우리 반 ${currentChapter.name} 키워드 모아보기 (${totalCount}명)`
                  : `${currentChapter.name} 키워드 모아보기 (${totalCount}명)`}
              </span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto pr-1">
              {responses.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 rounded-2xl bg-white border-2 space-y-2 ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`font-black text-base ${currentTheme.headingText}`}>
                      {item.student_name}
                    </span>
                    <span className="text-xs text-white bg-[#22C55E] px-2.5 py-0.5 rounded-full font-bold shadow-xs">
                      완료
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {item.keywords.map((kw, i) => (
                      <span
                        key={i}
                        className={`text-xs font-bold px-2 py-0.5 rounded-md border ${currentTheme.surfaceBg} ${currentTheme.headingText} ${currentTheme.surfaceBorder}`}
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-2">
            <button
              id="quiz-replay-all-button"
              onClick={handleResetAllQuiz}
              className={`py-4 px-8 rounded-2xl font-black text-xl transition-all active:translate-y-1 flex items-center justify-center gap-2 cursor-pointer ${currentTheme.buttonActive}`}
            >
              <RotateCcw className="w-5 h-5" />
              <span>처음부터 다시 맞히기</span>
            </button>
            <button
              id="quiz-return-lobby-button"
              onClick={onBackToLobby}
              className="py-4 px-8 rounded-2xl bg-slate-200 text-slate-700 hover:bg-slate-300 font-black text-xl transition-all shadow-[0_6px_0_0_#94A3B8] hover:translate-y-0.5 active:translate-y-1 active:shadow-none flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>대기 화면으로 돌아가기</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Quiz View
  const currentNumber = completedCount + (isRevealed ? 0 : 1);

  return (
    <div className="max-w-6xl mx-auto w-full select-none animate-fadeIn">
      {/* The Iconic Theme Frame */}
      <div
        id="quiz-main-stage"
        className={`bg-white rounded-[40px] sm:rounded-[48px] flex flex-col overflow-hidden border-6 sm:border-8 ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
      >
        {/* Header Bar */}
        <header
          className={`min-h-20 sm:h-24 flex flex-wrap items-center justify-between px-6 sm:px-12 py-3 border-b-4 gap-4 ${currentTheme.headerBg} ${currentTheme.headerBorder}`}
        >
          <div className="flex items-center gap-4">
            <div className={`px-5 sm:px-6 py-1.5 sm:py-2 rounded-full font-bold text-base sm:text-xl ${currentTheme.buttonActive}`}>
              제 {currentNumber} / {totalCount} 번
            </div>
            <h1 className={`text-xl sm:text-3xl font-black tracking-tight ${currentTheme.headingText}`}>
              {currentChapter.title} {currentChapter.emoji}
            </h1>
          </div>

          <div className="flex items-center gap-4 sm:gap-8">
            <div className="flex flex-col items-end">
              <span className={`text-xs sm:text-sm font-bold opacity-60 uppercase tracking-widest ${currentTheme.headingText}`}>
                참여 인원
              </span>
              <span className={`text-lg sm:text-2xl font-black ${currentTheme.headingText}`}>
                {completedCount} / {totalCount}명 완료
              </span>
            </div>

            {/* Quick controls: sound, shuffle, fullscreen */}
            <div className="flex items-center gap-1.5">
              {unshownItems.length > 1 && !isRevealed && (
                <button
                  id="quiz-shuffle-button"
                  onClick={handleShuffleAnother}
                  className={`p-2.5 rounded-xl bg-white border-2 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer ${currentTheme.headingText} ${currentTheme.surfaceBorder}`}
                  title="다른 문제로 건너뛰기"
                >
                  <Shuffle className="w-4 h-4" />
                </button>
              )}

              <button
                id="quiz-sound-toggle-button"
                onClick={onToggleMute}
                className={`p-2.5 rounded-xl bg-white border-2 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer ${currentTheme.headingText} ${currentTheme.surfaceBorder}`}
                title={isMuted ? '소리 켜기' : '소리 끄기'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className={`w-4 h-4 ${currentTheme.accentText}`} />}
              </button>

              <button
                id="quiz-fullscreen-button"
                onClick={toggleFullscreen}
                className={`p-2.5 rounded-xl bg-white border-2 hover:bg-slate-50 transition-colors shadow-xs cursor-pointer ${currentTheme.headingText} ${currentTheme.surfaceBorder}`}
                title={isFullscreen ? '전체화면 종료' : '전체화면'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-12 text-center relative min-h-[460px]">
          {/* Eyebrow badge */}
          <div className={`inline-block px-8 py-1.5 rounded-full text-sm font-black tracking-wide mb-8 shadow-xs border ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder}`}>
            {eyebrowText}
          </div>

          {/* Large Keyword Cards */}
          {currentQuiz && (
            <div className="flex flex-wrap justify-center gap-3 sm:gap-6 mb-8 sm:mb-12 max-w-5xl">
              {currentQuiz.keywords.map((keyword, index) => (
                <div
                  key={index}
                  className={`bg-white border-4 font-black rounded-[20px] sm:rounded-[32px] hover:scale-105 transition-transform ${currentTheme.surfaceBorder} ${currentTheme.headingText} ${currentTheme.chipShadow} ${
                    currentQuiz.keywords.length > 4
                      ? 'text-xl sm:text-3xl lg:text-4xl px-4 sm:px-7 py-3 sm:py-5'
                      : 'text-2xl sm:text-5xl lg:text-6xl px-5 sm:px-10 py-3.5 sm:py-8'
                  }`}
                >
                  # {keyword}
                </div>
              ))}
            </div>
          )}

          {/* Mystery Question or Revealed Answer Card */}
          <div className="w-full max-w-2xl">
            {!isRevealed ? (
              <div className="w-full bg-slate-50 rounded-3xl p-6 sm:p-8 border-4 border-dashed border-slate-200">
                <div className="flex items-center justify-center gap-4 opacity-30">
                  <span className="text-6xl sm:text-8xl font-black text-slate-400 tracking-[0.2em] animate-pulse">
                    ???
                  </span>
                </div>
              </div>
            ) : (
              <div
                id="quiz-answer-revealed"
                className="w-full bg-[#F0FDF4] rounded-3xl p-6 sm:p-8 border-4 border-[#86EFAC] shadow-[0_12px_0_0_#86EFAC] text-center space-y-2 animate-scaleUp"
              >
                <div className="text-emerald-600 text-sm sm:text-base font-black uppercase tracking-widest">
                  🎉 정답 공개! 🎉
                </div>
                <div className="text-4xl sm:text-6xl lg:text-7xl font-black text-emerald-950 tracking-tight">
                  {currentQuiz?.student_name}
                </div>
                <div className="text-emerald-700 font-bold text-sm sm:text-base">
                  {revealSubtitle}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Footer Controls Bar */}
        <footer className={`min-h-24 sm:h-32 border-t-4 flex flex-wrap items-center justify-between px-6 sm:px-12 py-4 gap-4 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
          <div className="flex gap-3">
            <button
              id="quiz-back-button"
              onClick={onBackToLobby}
              className="bg-slate-200 text-slate-600 px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl font-bold text-base sm:text-lg hover:bg-slate-300 shadow-[0_4px_0_0_#CBD5E1] active:translate-y-1 active:shadow-none transition-all flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>대기실</span>
            </button>
          </div>

          {/* Action Button: Reveal vs Next */}
          <div className="flex gap-4">
            {!isRevealed ? (
              <button
                id="reveal-answer-button"
                onClick={handleRevealAnswer}
                className={`px-8 sm:px-12 py-3.5 sm:py-4 rounded-2xl font-black text-xl sm:text-2xl hover:translate-y-0.5 active:translate-y-1 transition-all cursor-pointer ${currentTheme.buttonActive}`}
              >
                정답 확인
              </button>
            ) : (
              <button
                id="next-quiz-button"
                onClick={handleNextQuiz}
                className="bg-[#22C55E] text-white px-8 sm:px-12 py-3.5 sm:py-4 rounded-2xl font-black text-xl sm:text-2xl shadow-[0_8px_0_0_#16A34A] hover:translate-y-1 hover:shadow-[0_4px_0_0_#16A34A] active:translate-y-2 active:shadow-none transition-all cursor-pointer flex items-center gap-2"
              >
                <span>{unshownItems.length <= 1 ? '결과 보기' : '다음 문제'}</span>
                <span>▶</span>
              </button>
            )}
          </div>

          {/* Progress Indicator */}
          <div className="w-[120px] text-right">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
              진행률 ({totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0}%)
            </div>
            <div className="w-full bg-slate-200 h-3 rounded-full mt-1 overflow-hidden">
              <div
                className="bg-[#22C55E] h-full transition-all duration-300 rounded-full"
                style={{
                  width: `${totalCount > 0 ? (completedCount / totalCount) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

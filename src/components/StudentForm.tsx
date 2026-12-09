import { useState, useMemo, type FormEvent } from 'react';
import { Sparkles, CheckCircle2, Send, Edit3, Tag, GraduationCap, Plus, Minus, Trash2 } from 'lucide-react';
import { submitQuizResponse } from '../lib/supabase';
import { playPopSound } from '../lib/sound';
import {
  VacationSeason,
  ChapterConfig,
  getFallbackChapterConfig,
  resolveCategoryAudience,
} from '../types';
import { getChapterTheme } from '../lib/theme';

const SUMMER_TAGS = [
  '🏖️ 워터파크',
  '🌊 계곡 물놀이',
  '🍲 마라탕 2단계',
  '😴 12시까지 늦잠',
  '💻 엔트리 코딩',
  '🎮 닌텐도 스위치',
  '✈️ 비행기 여행',
  '🍧 복숭아 빙수',
  '⛺ 밤하늘 캠핑',
  '🐶 시골 할머니댁',
  '📚 만화 카페',
  '🍕 야식 피자',
];

const WEEKEND_TAGS = [
  '🎈 늦잠 푹 자기',
  '🍕 맛있는 배달음식',
  '🎬 영화·유튜브 정주행',
  '☕ 예쁜 카페 나들이',
  '🎮 친구들과 게임',
  '🚴 한강·공원 자전거',
  '⛺ 주말 캠핑',
  '🛍️ 쇼핑·백화점',
  '🐶 반려견 산책',
  '📚 만화 카페 독서',
  '⚽ 축구·배드민턴',
  '🥐 베이커리 빵지순례',
];

const TRIP_TAGS = [
  '🚌 버스 뒷자리 노래방',
  '📸 인생샷 사진 찍기',
  '🎢 놀이기구 3번 타기',
  '🍿 휴게소 소떡소떡',
  '🌙 밤새 친구들과 수다',
  '🏛️ 박물관·전시 관람',
  '🍖 바베큐 파티',
  '🎁 기념품 쇼핑',
  '🌊 바다·산책 힐링',
  '🎤 장기자랑 무대',
  '🍦 지역 맛집 투어',
  '🚶 하루 2만보 걷기',
];

const GENERAL_INTRO_TAGS = [
  '☕ 아이스 아메리카노 필수',
  '🥐 빵지순례 마니아',
  '🎬 넷플릭스 정주행',
  '🏃 러닝·산책 좋아함',
  '🐶 반려동물 집사',
  '✈️ 즉흥 여행 좋아함',
  '📚 독서·전시 관람',
  '🍲 매운 음식 최애',
  '🎵 음악 듣며 힐링',
  '⛺ 캠핑·차박 취미',
  '🎮 보드게임·게임 좋아함',
  '📸 사진 찍기 취미',
];

const WINTER_TAGS = [
  '⛄ 눈사람 만들기',
  '🎿 스키장·눈썰매',
  '🍊 이불 속 귤',
  '🍲 슈크림 붕어빵',
  '⛸️ 아이스링크',
  '♨️ 따뜻한 온천',
  '🎮 방학 밤샘 게임',
  '😴 12시까지 늦잠',
  '🎅 크리스마스 파티',
  '🍠 달콤한 군고구마',
  '💻 엔트리 눈싸움',
  '🍜 뜨끈한 어묵 국물',
];

const TEACHER_TRAINING_TAGS = [
  '☕ 1일 3커피 수혈',
  '💻 생성형 AI 수업 도전',
  '🏃 주말 10km 마라톤',
  '🪴 베란다 텃밭 토마토',
  '✈️ 제주 올레길 트레킹',
  '🥐 전국 빵지순례 5곳',
  '🎾 테니스 레슨 시작',
  '🏕️ 노지 차박 캠핑',
  '📚 직무연수 60시간',
  '🐶 반려견과 글램핑',
  '🎮 닌텐도 젤다 엔딩',
  '🍲 마라탕 3단계 도전',
  '🎨 유화 원데이클래스',
  '🧘 매일 아침 모닝 요가',
  '🏊 수영 접영 마스터',
  '🎸 어쿠스틱 기타 독학',
];

interface StudentFormProps {
  onBackToTeacher?: () => void;
  season?: VacationSeason;
  onToggleSeason?: (newSeason: VacationSeason) => void;
  availableSeasons?: string[];
  initialKeywordCount?: number;
  onKeywordCountChange?: (count: number) => void;
  chapter?: ChapterConfig;
  isDirectParticipant?: boolean;
}

export function StudentForm({
  onBackToTeacher,
  season = 'summer',
  onToggleSeason,
  availableSeasons = ['summer', 'winter', 'training'],
  initialKeywordCount = 3,
  onKeywordCountChange,
  chapter,
  isDirectParticipant = false,
}: StudentFormProps) {
  // On direct QR links, always lock onto the URL season; in presenter preview, follow active season prop
  const effectiveSeason = useMemo<VacationSeason>(() => {
    if (isDirectParticipant && typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlSeason = params.get('season') || params.get('mode');
      if (urlSeason) return urlSeason;
    }
    return season || 'summer';
  }, [season, isDirectParticipant]);

  const currentChapter = chapter || getFallbackChapterConfig(effectiveSeason);
  const currentTheme = getChapterTheme(currentChapter, effectiveSeason);
  const audience = resolveCategoryAudience(currentChapter, effectiveSeason);
  const isTeacherAudience = audience === 'teacher';
  const isStudentAudience = audience === 'student';

  const isWinterVacation =
    effectiveSeason === 'winter' || currentChapter.name.includes('겨울방학');
  const isSummerVacation =
    effectiveSeason === 'summer' || currentChapter.name.includes('여름방학');
  const isWeekendOrHoliday =
    effectiveSeason.includes('weekend') ||
    effectiveSeason.includes('holiday') ||
    currentChapter.name.includes('주말') ||
    currentChapter.name.includes('연휴');
  const isTripCategory =
    !isTeacherAudience &&
    (effectiveSeason.includes('trip') ||
      currentChapter.name.includes('체험') ||
      currentChapter.name.includes('여행'));

  const popularTags = isTeacherAudience
    ? TEACHER_TRAINING_TAGS
    : isWinterVacation
    ? WINTER_TAGS
    : isSummerVacation
    ? SUMMER_TAGS
    : isWeekendOrHoliday
    ? WEEKEND_TAGS
    : isTripCategory
    ? TRIP_TAGS
    : GENERAL_INTRO_TAGS;

  // Determine starting question/keyword count from URL query (?count= or ?keywords=), prop, or fallback 3
  const [keywords, setKeywords] = useState<string[]>(() => {
    let count = initialKeywordCount;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qCount = parseInt(params.get('count') || params.get('keywords') || '', 10);
      if (qCount >= 1 && qCount <= 8) {
        count = qCount;
      }
    }
    const safeCount = Math.max(1, Math.min(8, count || 3));
    return Array.from({ length: safeCount }, () => '');
  });

  const [name, setName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState<{ name: string; keywords: string[] } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleKeywordChange = (index: number, value: string) => {
    setKeywords((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleSetCount = (newCount: number) => {
    const safeCount = Math.max(1, Math.min(8, newCount));
    playPopSound();
    setKeywords((prev) => {
      if (prev.length === safeCount) return prev;
      if (prev.length < safeCount) {
        const added = Array.from({ length: safeCount - prev.length }, () => '');
        return [...prev, ...added];
      }
      return prev.slice(0, safeCount);
    });
    if (onKeywordCountChange) {
      onKeywordCountChange(safeCount);
    }
  };

  const handleAddKeywordSlot = () => {
    if (keywords.length >= 8) return;
    playPopSound();
    setKeywords((prev) => [...prev, '']);
    if (onKeywordCountChange) {
      onKeywordCountChange(keywords.length + 1);
    }
  };

  const handleRemoveKeywordSlot = (index: number) => {
    if (keywords.length <= 1) return;
    playPopSound();
    setKeywords((prev) => prev.filter((_, i) => i !== index));
    if (onKeywordCountChange) {
      onKeywordCountChange(keywords.length - 1);
    }
  };

  const getPlaceholder = (idx: number) => {
    if (isTeacherAudience) {
      const placeholders = [
        '예: 주말 10km 마라톤 완주',
        '예: 1일 3아메리카노 수혈',
        '예: 베란다 방울토마토 수확',
        '예: 생성형 AI 수업 적용',
        '예: 전국 빵지순례 5곳 방문',
        '예: 매일 아침 모닝 요가',
      ];
      return placeholders[idx % placeholders.length];
    }
    if (isWinterVacation) {
      const placeholders = [
        '예: 비발디파크 눈썰매 타기',
        '예: 슈크림 붕어빵 5개 순삭',
        '예: 집 앞 눈사람 만들기',
        '예: 전기장판에서 귤 까먹기',
        '예: 밤새 마인크래프트 건축',
        '예: 할머니댁 따뜻한 온돌방',
      ];
      return placeholders[idx % placeholders.length];
    }
    if (isSummerVacation) {
      const placeholders = [
        '예: 강원도 계곡 물놀이',
        '예: 마라탕 2단계 완탕',
        '예: 12시까지 늦잠 꿀잠',
        '예: 엔트리 점프 게임 개발',
        '예: 제주도 비행기 여행',
        '예: 친구들과 복숭아 빙수',
      ];
      return placeholders[idx % placeholders.length];
    }
    if (isWeekendOrHoliday) {
      const placeholders = [
        '예: 주말 늦잠 푹 자기',
        '예: 가족과 맛있는 외식',
        '예: 한강 공원 자전거 라이딩',
        '예: 보고 싶던 영화 정주행',
        '예: 예쁜 카페 디저트 투어',
        '예: 반려견과 산책하기',
      ];
      return placeholders[idx % placeholders.length];
    }
    if (isTripCategory) {
      const placeholders = [
        '예: 휴게소 소떡소떡 먹기',
        '예: 놀이기구 3번 연속 탑승',
        '예: 버스에서 친구들과 노래',
        '예: 멋진 풍경 인생샷 남기기',
        '예: 밤새 방에서 수다 떨기',
        '예: 기념품 가게 구경하기',
      ];
      return placeholders[idx % placeholders.length];
    }
    const placeholders = [
      '예: 나를 표현하는 취미나 특기',
      '예: 최근에 가장 기억에 남는 일',
      '예: 내가 제일 좋아하는 음식',
      '예: 요즘 푹 빠져 있는 관심사',
      '예: 잊지 못할 여행이나 경험',
      '예: 주변 사람들이 아는 내 별명',
    ];
    return placeholders[idx % placeholders.length];
  };

  const handleAddTag = (tagWithEmoji: string) => {
    // strip leading emoji
    const cleanText = tagWithEmoji.replace(/^[^\s]+\s*/, '');

    // Find first empty slot
    const emptyIndex = keywords.findIndex((k) => !k.trim());
    if (emptyIndex !== -1) {
      handleKeywordChange(emptyIndex, cleanText);
    } else if (keywords.length < 8) {
      setKeywords((prev) => [...prev, cleanText]);
      if (onKeywordCountChange) {
        onKeywordCountChange(keywords.length + 1);
      }
    } else {
      handleKeywordChange(keywords.length - 1, cleanText);
    }
    playPopSound();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const rawKeywords = keywords
      .map((k) => k.trim())
      .filter((k) => k.length > 0);

    if (!name.trim()) {
      setErrorMsg(
        isTeacherAudience
          ? '정답 확인을 위해 성함(소속)을 입력해주세요!'
          : '정답 확인을 위해 이름을 꼭 입력해주세요!'
      );
      return;
    }

    if (rawKeywords.length === 0) {
      setErrorMsg(
        isTeacherAudience
          ? '키워드를 최소 1개 이상 입력해주세요!'
          : `${currentChapter.name} 키워드를 최소 1개 이상 입력해주세요!`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitQuizResponse(name, rawKeywords, effectiveSeason);
      if (res.success) {
        playPopSound();
        setSubmittedData({
          name: name.trim(),
          keywords: rawKeywords,
        });
        setIsSubmitted(true);
      } else {
        setErrorMsg(res.error || '제출에 실패했습니다. 다시 시도해주세요.');
      }
    } catch {
      setErrorMsg('제출 중 문제가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForNew = () => {
    setName('');
    setKeywords(Array.from({ length: keywords.length }, () => ''));
    setIsSubmitted(false);
    setSubmittedData(null);
  };

  const toggleNextSeason = () => {
    if (!onToggleSeason || availableSeasons.length <= 1) return;
    const idx = availableSeasons.indexOf(effectiveSeason);
    const nextSeason = availableSeasons[(idx + 1) % availableSeasons.length] || availableSeasons[0];
    onToggleSeason(nextSeason);
  };

  const successTitle = isTeacherAudience
    ? '선생님 키워드 제출 완료! 🎉'
    : isWinterVacation
    ? '겨울방학 키워드 제출 완료! ⛄'
    : isSummerVacation
    ? '여름방학 키워드 제출 완료! 🏖️'
    : `${currentChapter.name} 키워드 제출 완료! ${currentChapter.emoji}`;

  const successSubtitle = isTeacherAudience
    ? '연수 진행 화면에 실시간으로 등록되었습니다.'
    : isStudentAudience
    ? '선생님 전자칠판 화면에 실시간으로 등록되었습니다.'
    : '진행자 화면에 실시간으로 등록되었습니다.';

  return (
    <div className="max-w-2xl mx-auto w-full px-1 sm:px-4 animate-fadeIn select-none">
      {/* Participant Form Box */}
      <div
        className={`bg-white rounded-[36px] sm:rounded-[48px] border-6 sm:border-8 overflow-hidden transition-all ${currentTheme.cardBorder} ${currentTheme.cardShadow}`}
      >
        {/* Header Ribbon */}
        <div
          className={`p-5 sm:p-8 text-center relative border-b-4 ${currentTheme.headerBg} ${currentTheme.headerBorder}`}
        >
          {/* Non-overlapping Pill Row */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            <div className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-black text-xs ${currentTheme.buttonActive}`}>
              {isTeacherAudience ? <GraduationCap className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>
                {isTeacherAudience ? '선생님 참여 화면' : '참여자 작성 화면'} ({currentChapter.name} {currentChapter.emoji})
              </span>
            </div>

            {!isDirectParticipant && onToggleSeason && availableSeasons.length > 1 && (
              <button
                type="button"
                onClick={toggleNextSeason}
                className={`px-3 py-1 rounded-full text-xs font-black border transition-all flex items-center gap-1 shadow-xs cursor-pointer ${currentTheme.pillBg} ${currentTheme.pillText} ${currentTheme.pillBorder} hover:opacity-80`}
                title="다른 활동 카테고리로 전환"
              >
                <span>다른 카테고리 미리보기</span>
              </button>
            )}
          </div>

          <h1 className={`text-2xl sm:text-4xl font-black tracking-tight ${currentTheme.headingText}`}>
            {currentChapter.title} {currentChapter.emoji}
          </h1>
          {Boolean(currentChapter.description) && (
            <p className={`text-xs sm:text-sm font-bold opacity-75 mt-2 max-w-md mx-auto ${currentTheme.headingText}`}>
              {currentChapter.description}
            </p>
          )}
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-10 space-y-8">
          {isSubmitted && submittedData ? (
            /* Success View */
            <div id="student-success-card" className="space-y-6 text-center py-4 animate-scaleUp">
              <div className="w-20 h-20 rounded-full bg-[#22C55E]/10 border-4 border-[#22C55E] text-[#22C55E] flex items-center justify-center mx-auto shadow-[0_6px_0_0_#16A34A]">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                  {successTitle}
                </h2>
                <p className="text-slate-600 text-sm font-bold">
                  {successSubtitle}
                </p>
              </div>

              {/* Summary of submitted keywords */}
              <div className={`rounded-3xl p-5 sm:p-6 border-4 text-left space-y-3 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
                <div className={`flex items-center justify-between text-xs font-bold text-slate-500 pb-2 border-b ${currentTheme.surfaceBorder}`}>
                  <span>{isTeacherAudience ? '제출자 성함' : '제출자 이름'}</span>
                  <span className={`font-black text-base ${currentTheme.headingText}`}>{submittedData.name}</span>
                </div>
                <div className="space-y-1.5 pt-1">
                  <div className={`text-xs font-black ${currentTheme.headingText}`}>
                    {isTeacherAudience
                      ? '내가 제출한 키워드'
                      : `내가 제출한 ${currentChapter.name} 키워드`}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {submittedData.keywords.map((kw, idx) => (
                      <span
                        key={idx}
                        className={`px-3.5 py-1.5 rounded-xl bg-white border-2 font-black text-sm ${currentTheme.surfaceBorder} ${currentTheme.headingText} ${currentTheme.chipShadow}`}
                      >
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  id="student-edit-new-button"
                  type="button"
                  onClick={handleResetForNew}
                  className={`py-3.5 px-6 rounded-2xl bg-white hover:bg-slate-50 font-black text-sm border-2 flex items-center justify-center gap-2 cursor-pointer ${currentTheme.headingText} ${currentTheme.surfaceBorder} ${currentTheme.chipShadow}`}
                >
                  <Edit3 className="w-4 h-4" />
                  <span>다시 작성하거나 추가 제출하기</span>
                </button>

                {onBackToTeacher && (
                  <button
                    type="button"
                    onClick={onBackToTeacher}
                    className="py-3.5 px-6 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-sm border border-slate-300 cursor-pointer"
                  >
                    {isTeacherAudience ? '연수 진행 화면으로 돌아가기' : '진행자 화면으로 돌아가기'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Input Form */
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div
                  id="student-error-banner"
                  className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-800 text-sm font-black flex items-center gap-2 animate-shake"
                >
                  <span>⚠️</span>
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Name Field */}
              <div className="space-y-2">
                <label className={`block text-sm sm:text-base font-black flex items-center gap-1.5 ${currentTheme.headingText}`}>
                  <span>
                    {isTeacherAudience
                      ? '1. 성함 (또는 학년/과목과 성함)'
                      : isStudentAudience
                      ? '1. 내 이름 (또는 번호와 이름)'
                      : '1. 내 이름 (또는 별명)'}
                  </span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="student-name-input"
                  type="text"
                  required
                  placeholder={
                    isTeacherAudience
                      ? '예: 3학년 김선생님 (또는 박지민 선생님)'
                      : isStudentAudience
                      ? '예: 3번 김지우 (또는 지우)'
                      : '예: 김지우 (또는 닉네임)'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full px-5 py-3.5 rounded-2xl border-3 text-base font-bold text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:bg-white transition-all shadow-[inset_0_2px_4px_rgba(0,0,0,0.05)] ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder} ${currentTheme.focusBorder}`}
                />
                <p className="text-xs text-slate-500 font-bold">
                  💡 퀴즈 출제 시에는 이름이 가려지고, 정답 확인 시 공개됩니다!
                </p>
              </div>

              {/* Keywords Fields (Dynamic & User-Adjustable) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className={`block text-sm sm:text-base font-black flex items-center gap-1.5 ${currentTheme.headingText}`}>
                    <span>
                      {isTeacherAudience
                        ? `2. 나를 소개하는 키워드 (${keywords.length}개 문항)`
                        : `2. 나의 ${currentChapter.name} 한 줄 키워드 (${keywords.length}개 문항)`}
                    </span>
                    <span className="text-rose-500">*</span>
                  </label>

                  {/* Stepper controller */}
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-xl border-2 shadow-2xs ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
                    <span className="text-xs font-bold text-slate-500 mr-1">문항 수:</span>
                    <button
                      type="button"
                      onClick={() => handleSetCount(keywords.length - 1)}
                      disabled={keywords.length <= 1}
                      className="w-6 h-6 rounded-lg bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none font-black flex items-center justify-center text-xs cursor-pointer border border-slate-200 active:scale-95"
                      title="문항 수 1개 줄이기"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className={`text-xs font-black px-1 min-w-[20px] text-center ${currentTheme.headingText}`}>
                      {keywords.length}개
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSetCount(keywords.length + 1)}
                      disabled={keywords.length >= 8}
                      className="w-6 h-6 rounded-lg bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-30 disabled:pointer-events-none font-black flex items-center justify-center text-xs cursor-pointer border border-slate-200 active:scale-95"
                      title="문항 수 1개 늘리기"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Quick Presets Bar */}
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <span className="text-xs font-bold text-slate-500">빠른 조절:</span>
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleSetCount(num)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all border cursor-pointer ${
                        keywords.length === num
                          ? `${currentTheme.tabActive} border-transparent`
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {num}개 {num === 3 ? '✨' : ''}
                    </button>
                  ))}
                </div>

                {/* Dynamic Inputs Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {keywords.map((kw, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-500 flex items-center gap-1">
                          <span>문항 {idx + 1} (키워드 {idx + 1})</span>
                          {idx === 0 && <span className="text-rose-500 font-bold">*</span>}
                        </label>
                        {keywords.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveKeywordSlot(idx)}
                            className="text-xs text-slate-400 hover:text-rose-500 flex items-center gap-0.5 font-bold cursor-pointer transition-colors"
                            title="이 문항 삭제"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>삭제</span>
                          </button>
                        )}
                      </div>
                      <input
                        id={`keyword-input-${idx + 1}`}
                        type="text"
                        required={idx === 0}
                        placeholder={getPlaceholder(idx)}
                        value={kw}
                        onChange={(e) => handleKeywordChange(idx, e.target.value)}
                        className={`w-full px-4 py-3 rounded-xl border-2 text-sm font-bold text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:bg-white transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder} ${currentTheme.focusBorder}`}
                      />
                    </div>
                  ))}
                </div>

                {/* Add Keyword Button */}
                {keywords.length < 8 && (
                  <button
                    type="button"
                    onClick={handleAddKeywordSlot}
                    className={`w-full py-2.5 px-4 rounded-xl border-2 border-dashed bg-white hover:opacity-90 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs ${currentTheme.surfaceBorder} ${currentTheme.headingText}`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>문항 1개 더 추가하기 ({keywords.length}/8)</span>
                  </button>
                )}
              </div>

              {/* Recommended Popular Tags */}
              <div className={`rounded-3xl p-4 sm:p-5 border-2 space-y-2.5 ${currentTheme.surfaceBg} ${currentTheme.surfaceBorder}`}>
                <div className={`flex items-center gap-1.5 text-xs font-black ${currentTheme.headingText}`}>
                  <Tag className="w-3.5 h-3.5" />
                  <span>
                    {isTeacherAudience
                      ? '추천 키워드 (클릭하면 바로 입력돼요!)'
                      : `추천 ${currentChapter.name} 키워드 (클릭하면 바로 입력돼요!)`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddTag(tag)}
                      className={`px-3 py-1.5 rounded-xl bg-white hover:opacity-85 border text-xs font-bold transition-colors shadow-xs active:scale-95 cursor-pointer ${currentTheme.surfaceBorder} ${currentTheme.headingText}`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <button
                id="submit-keywords-button"
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-4 px-6 rounded-2xl font-black text-lg sm:text-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${currentTheme.buttonActive}`}
              >
                <Send className="w-5 h-5" />
                <span>
                  {isSubmitting
                    ? isTeacherAudience
                      ? '연수 진행 화면으로 전송 중...'
                      : '진행자 화면으로 전송 중...'
                    : `${currentChapter.name} 키워드 제출하기! ${currentChapter.emoji}`}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

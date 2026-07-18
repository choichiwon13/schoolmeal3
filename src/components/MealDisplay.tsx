import React, { useState, useEffect } from "react";
import { 
  Flame, 
  ChevronRight, 
  MessageSquare, 
  Sparkles, 
  ArrowRight, 
  Info, 
  CheckCircle2, 
  Utensils, 
  Volume2,
  CalendarDays
} from "lucide-react";
import { Meal, School, Personality, PersonalityId } from "../types";

// Personalities definitions
export const PERSONALITIES: Personality[] = [
  {
    id: "critic",
    name: "까칠한 백평론가",
    emoji: "👨‍🍳",
    description: "냉철한 칼 분석 끝에 깐깐하게 매기는 위트 만점 별점 점수",
    promptStyle: "critic"
  },
  {
    id: "child",
    name: "눈 뒤집힌 급식실 초딩",
    emoji: "🎒",
    description: "맞춤법 다 터지고 텐션 대폭발하는 극찬의 급식실 레전드",
    promptStyle: "child"
  },
  {
    id: "poet",
    name: "가을 타는 아련 시인",
    emoji: "🍁",
    description: "동그랑땡 하나에서 우주의 눈물과 청춘의 슬픔을 낭만 비유",
    promptStyle: "poet"
  },
  {
    id: "rapper",
    name: "쇼미더급식 힙합퍼",
    emoji: "🎤",
    description: "오늘 메뉴 이름들로 찰진 라임을 뱉어버리는 스웩 플로우",
    promptStyle: "rapper"
  },
  {
    id: "fitness",
    name: "득근 중독 트레이너",
    emoji: "💪",
    description: "단백질 함량에 집착하며 근손실을 철벽 사수하는 광란의 조언",
    promptStyle: "fitness"
  }
];

// Fun loading text based on personality ID
const LOADING_TEXTS: Record<PersonalityId, string[]> = {
  critic: [
    "평론가가 숟가락을 집어들고 신중히 각도를 재고 있습니다...",
    "돼지갈비의 고기 두께와 양념 배임새를 매섭게 시식하는 중...",
    "음... 국물 맛을 보고 이마를 찌푸리는 평론가..."
  ],
  child: [
    "초등학생이 4교시 종소리를 듣고 급식실로 전력질주하는 중!!!",
    "식판 들고 급식 아주머니께 '더 주세요!' 눈빛 발사하는 중!!!",
    "벌써 밥 세 공기 비벼서 입안에 한가득 넣고 우물거리는 중!!!"
  ],
  poet: [
    "시인이 보리밥 한 알의 외로움을 시선으로 어루만지고 있습니다...",
    "김치 국물에 물든 배추의 쓸쓸함에 눈물을 한 방울 글썽이는 중...",
    "반찬 통 속에 숨겨진 온 우주의 서정적 섭리를 원고지에 옮기는 중..."
  ],
  rapper: [
    "래퍼가 숟가락으로 식판 비트를 투탁투탁 치기 시작합니다...",
    "순두부와 두부 찌개 라임을 맞추며 가사를 뱉어내는 중...",
    "Yo! 급식실을 올 킬할 오늘의 랩 가사 프리스타일 플로우 세팅 중..."
  ],
  fitness: [
    "트레이너가 식판 속 메뉴의 탄단지 비율을 안광을 번뜩이며 수치화하는 중...",
    "프로틴 함량을 체크하며 근손실의 공포에 사시나무 떨듯 떠는 중...",
    "이 급식은 진정한 벌크업인가! 3대 500 전사의 심장이 뛰는 중..."
  ]
};

interface MealDisplayProps {
  school: School;
  meals: Meal[];
  selectedDate: string;
}

export default function MealDisplay({ school, meals, selectedDate }: MealDisplayProps) {
  // Available meals filtering (e.g. some schools only have 중식)
  const availableMealCodes = meals.map(m => m.mealCode);
  
  // Set default active meal to lunch ('2') if available, otherwise the first available
  const [activeMealCode, setActiveMealCode] = useState<string>("2");

  useEffect(() => {
    if (meals.length > 0) {
      if (availableMealCodes.includes("2")) {
        setActiveMealCode("2");
      } else {
        setActiveMealCode(meals[0].mealCode);
      }
    }
  }, [meals, selectedDate]);

  const activeMeal = meals.find(m => m.mealCode === activeMealCode);

  // AI Review states
  const [activePersonality, setActivePersonality] = useState<PersonalityId>("critic");
  const [reviewsCache, setReviewsCache] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingTextIndex, setLoadingTextIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  // Cycle through loading messages
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingTextIndex(prev => (prev + 1) % LOADING_TEXTS[activePersonality].length);
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isGenerating, activePersonality]);

  const handleGenerateReview = async () => {
    if (!activeMeal) return;

    const cacheKey = `${activeMealCode}_${activePersonality}_${selectedDate}_${school.sdSchulCode}`;
    if (reviewsCache[cacheKey]) {
      // Already in cache, skip API call
      return;
    }

    setIsGenerating(true);
    setErrorMsg("");
    setLoadingTextIndex(0);

    try {
      const response = await fetch("/api/gemini/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: school.schulNm,
          mealName: activeMeal.mealName,
          dishes: activeMeal.dishes,
          personalityId: activePersonality
        })
      });

      const data = await response.json();
      if (data.error) {
        setErrorMsg(data.error);
      } else if (data.review) {
        setReviewsCache(prev => ({
          ...prev,
          [cacheKey]: data.review
        }));
      }
    } catch (err) {
      console.error(err);
      setErrorMsg("AI 한줄평을 생성하는 중 일시적인 네트워크 요류가 발생했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const currentCacheKey = activeMeal ? `${activeMealCode}_${activePersonality}_${selectedDate}_${school.sdSchulCode}` : "";
  const currentReview = activeMeal ? reviewsCache[currentCacheKey] : null;

  // Render a specific styling based on personality ID
  const getReviewStyleClasses = (id: PersonalityId) => {
    switch (id) {
      case "critic":
        return {
          card: "bg-gradient-to-br from-slate-900 to-slate-800 text-white border-slate-700 shadow-md",
          badge: "bg-amber-400 text-slate-900",
          accentColor: "border-amber-400 text-amber-300",
          quoteText: "text-slate-100 font-serif leading-relaxed italic"
        };
      case "child":
        return {
          card: "bg-amber-50 border-amber-200 text-slate-800 shadow-sm border-2 border-dashed",
          badge: "bg-yellow-400 text-amber-950 font-bold",
          accentColor: "border-yellow-400 text-amber-600",
          quoteText: "text-amber-950 font-sans tracking-tight font-extrabold"
        };
      case "poet":
        return {
          card: "bg-orange-50/50 border-orange-100 text-slate-800 shadow-sm",
          badge: "bg-orange-200 text-orange-950",
          accentColor: "border-orange-300 text-orange-600",
          quoteText: "text-slate-800 font-serif tracking-wide italic"
        };
      case "rapper":
        return {
          card: "bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 text-white border-purple-800/50 shadow-lg",
          badge: "bg-purple-500 text-white animate-pulse",
          accentColor: "border-purple-400 text-purple-300",
          quoteText: "text-purple-50 font-mono tracking-tight font-bold"
        };
      case "fitness":
        return {
          card: "bg-emerald-950 border-emerald-800 text-white shadow-md",
          badge: "bg-emerald-400 text-emerald-950 font-extrabold",
          accentColor: "border-emerald-400 text-emerald-300",
          quoteText: "text-emerald-50 font-mono font-black"
        };
      default:
        return {
          card: "bg-white border-slate-100 text-slate-800",
          badge: "bg-slate-100 text-slate-800",
          accentColor: "border-slate-200 text-slate-600",
          quoteText: "text-slate-700"
        };
    }
  };

  const reviewStyle = getReviewStyleClasses(activePersonality);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="meal-display-grid">
      {/* 1. Meal Menu Column (Left) */}
      <div className="lg:col-span-7 flex flex-col gap-6" id="meal-menu-col">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex-1">
          {/* Meal selector tab */}
          <div className="flex border-b border-slate-100 pb-4 mb-5 items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Utensils size={16} />
              </div>
              <h3 className="font-bold text-slate-800 text-base">식단 구성표</h3>
            </div>
            
            <div className="flex gap-1.5 p-1 bg-slate-50 border border-slate-100 rounded-xl" id="meal-tabs">
              {meals.map(m => (
                <button
                  key={m.mealCode}
                  onClick={() => {
                    setActiveMealCode(m.mealCode);
                    setErrorMsg("");
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    activeMealCode === m.mealCode
                      ? "bg-white text-emerald-700 shadow-sm border border-emerald-100"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                  type="button"
                >
                  {m.mealName}
                </button>
              ))}
            </div>
          </div>

          {activeMeal ? (
            <div className="space-y-6" id="active-meal-detail">
              {/* Dishes list */}
              <div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" id="dishes-list">
                  {activeMeal.dishes.map((dish, i) => (
                    <div 
                      key={i} 
                      className="p-3.5 bg-slate-50/70 border border-slate-100 hover:border-emerald-100 hover:bg-emerald-50/20 rounded-xl transition-all flex items-center gap-3 group"
                    >
                      <span className="w-5 h-5 shrink-0 bg-slate-200 group-hover:bg-emerald-100 text-[10px] text-slate-500 group-hover:text-emerald-700 font-bold rounded-md flex items-center justify-center transition-colors">
                        {i + 1}
                      </span>
                      <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900 transition-colors">
                        {dish}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Nutrition & Calories Info Bar */}
              <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4" id="meal-specs-bar">
                <div className="flex items-center gap-2 bg-rose-50 border border-rose-100/70 px-4 py-2.5 rounded-xl">
                  <Flame size={16} className="text-rose-500 fill-rose-500 animate-pulse" />
                  <span className="text-xs font-medium text-rose-800">칼로리 정보:</span>
                  <span className="text-sm font-bold text-rose-900">{activeMeal.calories}</span>
                </div>

                {/* Nested disclosure info for Nutrition & Origin */}
                <div className="flex gap-2">
                  <DisclosureButton title="영양 성분" id="nutrients-disclosure">
                    <div className="grid grid-cols-2 gap-1.5 text-xs text-slate-600 max-w-sm">
                      {activeMeal.nutrients.map((n, i) => (
                        <div key={i} className="flex justify-between border-b border-dashed border-slate-100 py-1">
                          <span>{n.split(":")[0]}</span>
                          <span className="font-semibold text-slate-800">{n.split(":")[1] || ""}</span>
                        </div>
                      ))}
                    </div>
                  </DisclosureButton>

                  <DisclosureButton title="원산지 정보" id="origins-disclosure">
                    <div className="space-y-1 text-xs text-slate-600 max-h-48 overflow-y-auto pr-1">
                      {activeMeal.originInfo.map((o, i) => (
                        <div key={i} className="flex items-start gap-1.5 py-1 border-b border-dashed border-slate-100">
                          <CheckCircle2 size={12} className="text-slate-400 mt-0.5 shrink-0" />
                          <span>{o}</span>
                        </div>
                      ))}
                    </div>
                  </DisclosureButton>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200" id="no-meal-info-box">
              <Info size={32} className="mx-auto mb-3 text-slate-300" />
              <p className="text-sm font-medium">선택된 급식 식단이 없습니다.</p>
              <p className="text-xs text-slate-400 mt-1">식사 구분을 확인해주시거나 다른 날짜를 선택해주세요.</p>
            </div>
          )}
        </div>
      </div>

      {/* 2. AI Review Section Column (Right) */}
      <div className="lg:col-span-5 flex flex-col gap-6" id="ai-review-col">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex flex-col h-full justify-between">
          <div>
            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                <Sparkles size={20} className="fill-purple-100 animate-spin-slow" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Gemini 급식 감별사</h3>
                <p className="text-xs text-slate-500">원하는 인물을 선택하고 식단을 감정받으세요.</p>
              </div>
            </div>

            {/* Personality Selector */}
            <div className="grid grid-cols-1 gap-2 mb-6" id="personality-select-grid">
              {PERSONALITIES.map(p => {
                const isSelected = activePersonality === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActivePersonality(p.id);
                      setErrorMsg("");
                    }}
                    className={`p-3 text-left rounded-xl border transition-all flex items-start gap-3 relative overflow-hidden group ${
                      isSelected 
                        ? "bg-purple-50/50 border-purple-200 ring-2 ring-purple-500/20" 
                        : "bg-slate-50/50 border-slate-100 hover:bg-slate-50/80 hover:border-slate-200"
                    }`}
                    type="button"
                  >
                    <span className="text-2xl mt-0.5 shrink-0 group-hover:scale-110 transition-transform">
                      {p.emoji}
                    </span>
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800 text-xs sm:text-sm">{p.name}</span>
                        {isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-ping" />
                        )}
                      </div>
                      <p className="text-[10px] sm:text-xs text-slate-500 truncate mt-0.5">{p.description}</p>
                    </div>
                    {isSelected && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Trigger Box */}
          <div className="mt-auto pt-4 border-t border-slate-100" id="review-action-area">
            {isGenerating ? (
              <div className={`p-5 rounded-2xl border text-center transition-all ${reviewStyle.card}`} id="generating-box">
                <div className="flex justify-center items-center gap-1.5 mb-3">
                  <div className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-current animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <p className="text-sm font-bold tracking-tight px-2 min-h-12 flex items-center justify-center">
                  {LOADING_TEXTS[activePersonality][loadingTextIndex]}
                </p>
              </div>
            ) : currentReview ? (
              <div className={`p-5 rounded-2xl border transition-all flex flex-col justify-between relative overflow-hidden shadow-inner ${reviewStyle.card}`} id="review-result-box">
                {/* Decorative absolute background emoji */}
                <div className="absolute -right-6 -bottom-6 text-7xl opacity-10 pointer-events-none select-none">
                  {PERSONALITIES.find(p => p.id === activePersonality)?.emoji}
                </div>

                <div className="flex justify-between items-center mb-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider ${reviewStyle.badge}`}>
                    {PERSONALITIES.find(p => p.id === activePersonality)?.name} 한평
                  </span>
                  <button
                    onClick={handleGenerateReview}
                    className="text-[10px] font-medium text-slate-400 hover:text-slate-100 hover:underline transition-colors"
                    title="한줄평 새로고침"
                  >
                    새로고침
                  </button>
                </div>

                <div className={`border-l-4 pl-3 my-2 ${reviewStyle.accentColor}`}>
                  <p className={reviewStyle.quoteText}>
                    "{currentReview}"
                  </p>
                </div>
              </div>
            ) : (
              <button
                onClick={handleGenerateReview}
                disabled={!activeMeal}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-sm py-3.5 px-4 rounded-xl shadow-md shadow-purple-600/10 hover:shadow-lg transition-all flex items-center justify-center gap-2"
                id="generate-review-btn"
              >
                <Sparkles size={16} className="fill-purple-400 animate-pulse" />
                <span>선택한 급식 한줄평 받아보기</span>
                <ArrowRight size={14} />
              </button>
            )}

            {errorMsg && (
              <p className="mt-3 text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-2.5 text-center" id="review-error">
                {errorMsg}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Collapsible helper component for Nutrition & Origin
interface DisclosureButtonProps {
  title: string;
  children: React.ReactNode;
  id?: string;
}

function DisclosureButton({ title, children, id }: DisclosureButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative" id={id}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all flex items-center gap-1.5 ${
          isOpen 
            ? "bg-slate-100 border-slate-300 text-slate-800" 
            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
        }`}
        type="button"
      >
        <span>{title}</span>
        <ChevronRight size={12} className={`transition-transform duration-200 ${isOpen ? "rotate-90 text-slate-800" : "text-slate-400"}`} />
      </button>

      {isOpen && (
        <>
          {/* Transparent overlay to close on background click */}
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 bottom-full mb-2 bg-white rounded-xl border border-slate-200 shadow-xl p-4 z-20 animate-fade-in-up min-w-48 max-w-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-1.5 mb-2">
              <span className="font-bold text-xs text-slate-800">{title}</span>
              <button onClick={() => setIsOpen(false)} className="text-[10px] text-slate-400 hover:text-slate-600">닫기</button>
            </div>
            {children}
          </div>
        </>
      )}
    </div>
  );
}

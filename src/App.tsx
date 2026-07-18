import React, { useState, useEffect } from "react";
import { 
  GraduationCap, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw, 
  Clock, 
  AlertCircle,
  Sparkles,
  UtensilsCrossed,
  HelpCircle,
  Utensils
} from "lucide-react";
import SchoolSearch from "./components/SchoolSearch";
import MealDisplay from "./components/MealDisplay";
import { School, Meal } from "./types";

// Helper to get formatted date string: YYYY-MM-DD
function getTodayString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Helper to format date in Korean display style
function formatKoreanDate(dateStr: string) {
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const dayOfWeek = days[d.getDay()];
  return `${year}년 ${month}월 ${day}일 (${dayOfWeek}요일)`;
}

export default function App() {
  // Load initially selected school from localStorage
  const [selectedSchool, setSelectedSchool] = useState<School | null>(() => {
    try {
      const saved = localStorage.getItem("selected_school");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Current selected date (YYYY-MM-DD)
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());

  // Meal list states
  const [meals, setMeals] = useState<Meal[]>([]);
  const [isLoadingMeals, setIsLoadingMeals] = useState(false);
  const [mealsError, setMealsError] = useState("");

  // Save school choice to localStorage
  const handleSelectSchool = (school: School) => {
    setSelectedSchool(school);
    localStorage.setItem("selected_school", JSON.stringify(school));
  };

  const handleClearSchool = () => {
    setSelectedSchool(null);
    localStorage.removeItem("selected_school");
    setMeals([]);
  };

  // Step date by offset days (+1, -1)
  const handleStepDate = (days: number) => {
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    
    const year = current.getFullYear();
    const month = String(current.getMonth() + 1).padStart(2, "0");
    const day = String(current.getDate()).padStart(2, "0");
    setSelectedDate(`${year}-${month}-${day}`);
  };

  const handleResetToToday = () => {
    setSelectedDate(getTodayString());
  };

  // Fetch meals on school or date change
  useEffect(() => {
    if (!selectedSchool) {
      setMeals([]);
      return;
    }

    const fetchMeals = async () => {
      setIsLoadingMeals(true);
      setMealsError("");
      const apiDate = selectedDate.replace(/-/g, "");
      
      try {
        const url = `/api/meals?officeCode=${selectedSchool.atptOfcdcScCode}&schoolCode=${selectedSchool.sdSchulCode}&date=${apiDate}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.error) {
          setMealsError(data.error);
          setMeals([]);
        } else {
          setMeals(data.meals || []);
        }
      } catch (err) {
        console.error("Fetch meals error:", err);
        setMealsError("학교 식단 정보를 가져오는 도중 네트워크 통신 에러가 발생했습니다.");
        setMeals([]);
      } finally {
        setIsLoadingMeals(false);
      }
    };

    fetchMeals();
  }, [selectedSchool, selectedDate]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-slate-50 to-amber-50/20 text-slate-800 pb-16 font-sans">
      
      {/* 1. Header Banner */}
      <header className="border-b border-amber-100 bg-white/80 backdrop-blur-md sticky top-0 z-10" id="main-header">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-900 flex items-center justify-center font-bold text-xl shadow-sm shadow-amber-400/20">
              🍱
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900 flex items-center gap-1.5" id="app-logo-text">
                나이스 급식 한줄평
                <span className="text-[10px] bg-purple-100 text-purple-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <Sparkles size={10} className="fill-purple-200" />
                  AI 감별
                </span>
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-500">전국 학교 급식 식단 & 재미있는 한줄평</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <Clock size={13} className="text-slate-400" />
            <span>2026 급식 시즌</span>
          </div>
        </div>
      </header>

      {/* 2. Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 mt-8 space-y-8" id="main-content">
        
        {/* Intro Hero Section when school is not selected */}
        {!selectedSchool && (
          <div className="bg-gradient-to-br from-amber-100/60 via-amber-50/30 to-purple-50/50 rounded-3xl p-6 sm:p-10 border border-amber-100/50 flex flex-col md:flex-row items-center justify-between gap-8 shadow-sm" id="intro-hero">
            <div className="space-y-4 max-w-lg text-center md:text-left">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-200/50 inline-block">
                전국 모든 초·중·고등학교 급식 연동 🍽️
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                오늘 우리 학교 급식 메뉴는? <br />
                <span className="text-purple-600">Gemini AI의 골 때리는 한줄평!</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                나이스 공식 급식 식단 API를 연동하여 전국 학교의 조식, 중식, 석식을 실시간 조회합니다. 
                매일 달라지는 식단 메뉴를 구글의 최첨단 AI Gemini에게 전달해 빵 터지는 맞춤형 감상평을 들어보세요!
              </p>
            </div>
            <div className="w-full md:max-w-md">
              <SchoolSearch onSelectSchool={handleSelectSchool} selectedSchool={selectedSchool} />
            </div>
          </div>
        )}

        {/* Dashboard once school is set */}
        {selectedSchool && (
          <div className="space-y-8" id="dashboard-active">
            
            {/* Top Toolbar: School Quick Info + Date Navigator */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch" id="quick-toolbar">
              
              {/* School quick identity */}
              <div className="md:col-span-5 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between" id="active-school-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                    <GraduationCap size={20} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">{selectedSchool.schulNm}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedSchool.atptOfcdcScNm} • {selectedSchool.lctnScNm}</p>
                  </div>
                </div>
                <button 
                  onClick={handleClearSchool}
                  className="text-xs font-semibold text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 px-3 py-2 rounded-lg border border-slate-100 hover:border-rose-100 transition-colors"
                >
                  학교 변경
                </button>
              </div>

              {/* Date controller */}
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center justify-between flex-wrap gap-3" id="date-navigator">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                    <Calendar size={16} />
                  </div>
                  <span className="font-bold text-slate-800 text-xs sm:text-sm">
                    {formatKoreanDate(selectedDate)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    onClick={() => handleStepDate(-1)}
                    className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors"
                    title="이전 날짜"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedDate(e.target.value);
                    }}
                    className="px-2.5 py-1.5 border border-slate-200 hover:border-slate-300 rounded-lg text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                    title="직접 날짜 선택"
                  />

                  <button
                    onClick={() => handleStepDate(1)}
                    className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg transition-colors"
                    title="다음 날짜"
                  >
                    <ChevronRight size={16} />
                  </button>

                  <button
                    onClick={handleResetToToday}
                    className="p-2 border border-amber-200 bg-amber-50/50 hover:bg-amber-100 text-amber-800 rounded-lg transition-all flex items-center gap-1 text-xs font-bold"
                    title="오늘로 이동"
                  >
                    <RotateCcw size={14} />
                    <span className="hidden sm:inline">오늘</span>
                  </button>
                </div>
              </div>

            </div>

            {/* Meals Status / Loading States */}
            {isLoadingMeals ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center shadow-sm flex flex-col items-center justify-center" id="meals-loading-indicator">
                <div className="w-12 h-12 rounded-full border-4 border-amber-200 border-t-amber-500 animate-spin mb-4" />
                <p className="text-sm font-semibold text-slate-600">나이스 급식 API에서 신선한 급식 정보를 전송받는 중...</p>
                <p className="text-xs text-slate-400 mt-1">학교 정보와 날짜를 기반으로 급식을 매칭하고 있습니다.</p>
              </div>
            ) : mealsError ? (
              <div className="bg-rose-50 border border-rose-100 rounded-2xl p-8 text-center" id="meals-error-indicator">
                <AlertCircle size={36} className="mx-auto mb-3 text-rose-500" />
                <p className="text-sm font-bold text-rose-800">식단을 불러오지 못했습니다</p>
                <p className="text-xs text-rose-600 mt-1.5 max-w-md mx-auto leading-relaxed">{mealsError}</p>
                <button 
                  onClick={() => setSelectedDate(getTodayString())}
                  className="mt-4 px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-bold rounded-lg transition-colors"
                >
                  오늘 날짜로 재시도
                </button>
              </div>
            ) : meals.length === 0 ? (
              <div className="bg-amber-50/30 border border-amber-100 border-dashed rounded-3xl p-12 text-center" id="meals-empty-indicator">
                <div className="w-14 h-14 bg-amber-100/60 text-amber-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <UtensilsCrossed size={24} />
                </div>
                <h4 className="font-extrabold text-slate-800 text-base sm:text-lg">오늘은 급식이 없는 날이에요! 😴</h4>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto leading-relaxed">
                  주말, 공휴일, 혹은 재량 휴업일과 방학일 수 있습니다. 다른 평일 날짜로 변경하여 식단을 검색해 보세요!
                </p>
                <div className="mt-6 flex justify-center gap-3 flex-wrap">
                  <button 
                    onClick={() => handleStepDate(-1)} 
                    className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-all shadow-sm"
                  >
                    이전 날짜 조회
                  </button>
                  <button 
                    onClick={() => handleStepDate(1)} 
                    className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-600 transition-all shadow-sm"
                  >
                    다음 날짜 조회
                  </button>
                </div>
              </div>
            ) : (
              /* MealDisplay holds Left menu grid and Right Gemini analyzer */
              <MealDisplay school={selectedSchool} meals={meals} selectedDate={selectedDate} />
            )}

          </div>
        )}

        {/* 3. Guide Accents Accordion */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6" id="faq-section">
          <div className="flex items-center gap-2 mb-4">
            <HelpCircle size={18} className="text-purple-600" />
            <h4 className="font-bold text-slate-800 text-sm sm:text-base">어떻게 이용하나요?</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs sm:text-sm text-slate-600">
            <div className="space-y-1.5">
              <span className="font-extrabold text-amber-600">1. 학교와 날짜 선택</span>
              <p className="text-xs leading-relaxed text-slate-500">
                상단의 검색바를 이용하여 급식을 조회하려는 본인의 학교를 검색해 등록하세요. 달력 아이콘을 누르면 원하는 날짜의 식단을 자유롭게 오갈 수 있습니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="font-extrabold text-purple-600">2. 식단 및 알레르기/원산지 분석</span>
              <p className="text-xs leading-relaxed text-slate-500">
                기본 메뉴 명칭 뒤의 복잡한 알레르기 지수 숫자를 깔끔하게 필터링해 먹기 편하게 제공합니다. 칼로리와 영양 성분, 원산지도 한 번에 열람하세요.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="font-extrabold text-emerald-600">3. 캐릭터 한줄평 받기</span>
              <p className="text-xs leading-relaxed text-slate-500">
                백평론가, 배고픈 초딩, 낭만 시인, 랩하는 힙합퍼, 헬창 트레이너 중 마음에 드는 성격을 택하고 감상평을 받아보세요. 같은 메뉴여도 캐릭터마다 완전히 다릅니다!
              </p>
            </div>
          </div>
        </div>

      </main>

      {/* 4. Footer */}
      <footer className="mt-16 border-t border-slate-100 pt-8 pb-12 bg-white/40" id="main-footer">
        <div className="max-w-6xl mx-auto px-4 text-center space-y-3">
          <p className="text-xs text-slate-400">
            본 사이트는 교육부 나이스(NEIS) 오픈 API의 공공데이터와 Google Gemini 3.5 Flash 대형 언어 모델을 활용하여 개발되었습니다.
          </p>
          <p className="text-[10px] text-slate-400">
            © 2026 나이스 급식 한줄평. Built for School Foodies. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
}

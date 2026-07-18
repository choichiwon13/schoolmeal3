import React, { useState, useEffect } from "react";
import { Search, School as SchoolIcon, MapPin, Sparkles, Navigation } from "lucide-react";
import { School } from "../types";

interface SchoolSearchProps {
  onSelectSchool: (school: School) => void;
  selectedSchool: School | null;
}

export default function SchoolSearch({ onSelectSchool, selectedSchool }: SchoolSearchProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  // Load a default or popular school suggestion if they haven't searched yet
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim().length < 2) {
      setMessage("학교 이름을 최소 2글자 이상 입력해주세요.");
      return;
    }

    setIsLoading(true);
    setMessage("");
    setHasSearched(true);

    try {
      const response = await fetch(`/api/school/search?name=${encodeURIComponent(searchTerm)}`);
      const data = await response.json();

      if (data.error) {
        setMessage(data.error);
        setSchools([]);
      } else if (data.schools && data.schools.length === 0) {
        setMessage(data.message || "검색된 학교가 없습니다. 정확한 이름을 입력해 주세요.");
        setSchools([]);
      } else {
        setSchools(data.schools || []);
      }
    } catch (err) {
      console.error(err);
      setMessage("학교 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-amber-100 shadow-sm p-6" id="school-search-card">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
          <SchoolIcon size={20} id="school-icon-svg" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-800" id="school-search-title">나의 학교 설정</h2>
          <p className="text-xs text-slate-500">급식을 조회할 학교를 검색하고 등록하세요.</p>
        </div>
      </div>

      {selectedSchool ? (
        <div className="mb-6 p-4 rounded-xl bg-amber-50/60 border border-amber-100/70 flex items-center justify-between" id="selected-school-box">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 p-1.5 bg-amber-100 rounded-lg text-amber-700">
              <Navigation size={15} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-800 text-sm md:text-base">{selectedSchool.schulNm}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-amber-200 text-amber-800 rounded">
                  {selectedSchool.schulKndScNm}
                </span>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin size={12} className="text-slate-400" />
                {selectedSchool.atptOfcdcScNm} | {selectedSchool.lctnScNm}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              // Reset
              setSearchTerm("");
              setSchools([]);
              setHasSearched(false);
              setMessage("");
              // Don't clear immediately from parent so they can search first
            }}
            className="text-xs text-amber-700 hover:text-amber-900 font-medium bg-amber-100/50 hover:bg-amber-100 px-2.5 py-1.5 rounded-lg transition-colors"
            id="change-school-btn"
          >
            변경하기
          </button>
        </div>
      ) : (
        <div className="mb-4 text-xs text-slate-500 bg-slate-50 border border-slate-100 p-3 rounded-xl flex items-center gap-2">
          <Sparkles size={14} className="text-amber-500 shrink-0" />
          <span>학교를 먼저 등록하면 매일 오늘의 급식 식단과 AI 한줄평을 바로 볼 수 있습니다!</span>
        </div>
      )}

      {/* Search Input Form */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="예: 대청중, 제주중앙고"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400 text-sm transition-all text-slate-800"
            id="school-search-input"
          />
          <Search size={18} className="absolute left-3.5 top-3 text-slate-400" />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-medium text-sm rounded-xl transition-all shadow-sm shadow-slate-900/10 hover:shadow-md disabled:bg-slate-400 disabled:cursor-not-allowed"
          id="school-search-submit-btn"
        >
          {isLoading ? "검색 중..." : "검색"}
        </button>
      </form>

      {/* Search Messages */}
      {message && (
        <p className="mt-3 text-xs text-amber-600 bg-amber-50 border border-amber-100 rounded-lg p-2.5" id="search-msg">
          {message}
        </p>
      )}

      {/* Search Results List */}
      {schools.length > 0 && (
        <div className="mt-4 max-h-60 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100 bg-slate-50/50 shadow-inner" id="school-results-list">
          {schools.map((school) => {
            const isCurrent = selectedSchool?.sdSchulCode === school.sdSchulCode;
            return (
              <button
                key={school.sdSchulCode}
                onClick={() => onSelectSchool(school)}
                className={`w-full text-left p-3.5 flex items-center justify-between transition-colors ${
                  isCurrent ? "bg-amber-50/80" : "hover:bg-white"
                }`}
                type="button"
              >
                <div className="flex-1 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 text-sm">{school.schulNm}</span>
                    <span className="px-1.5 py-0.5 text-[9px] font-medium bg-slate-200/70 text-slate-600 rounded">
                      {school.schulKndScNm}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 block mt-0.5">{school.atptOfcdcScNm} • {school.lctnScNm}</span>
                </div>
                <div className="shrink-0">
                  {isCurrent ? (
                    <span className="text-xs font-bold text-amber-600 bg-amber-100/60 px-2.5 py-1 rounded-full">선택됨</span>
                  ) : (
                    <span className="text-xs font-medium text-slate-500 hover:text-slate-800 border border-slate-200 bg-white px-2.5 py-1 rounded-full">선택</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {hasSearched && schools.length === 0 && !isLoading && !message && (
        <p className="mt-4 text-xs text-slate-500 text-center py-4 bg-slate-50 rounded-xl" id="no-search-results">
          검색된 학교가 없습니다. 정확한 이름을 입력해 줬는지 확인해주세요!
        </p>
      )}
    </div>
  );
}

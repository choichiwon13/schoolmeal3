export interface School {
  atptOfcdcScCode: string; // ATPT_OFCDC_SC_CODE (Office of Education Code)
  atptOfcdcScNm: string;   // ATPT_OFCDC_SC_NM (Office of Education Name)
  sdSchulCode: string;     // SD_SCHUL_CODE (School Code)
  schulNm: string;         // SCHUL_NM (School Name)
  schulKndScNm: string;    // SCHUL_KND_SC_NM (School Level, e.g., 고등학교)
  lctnScNm: string;        // LCTN_SC_NM (Location, e.g., 서울특별시)
}

export interface Meal {
  mealCode: string;        // MMEAL_SC_CODE (1: Breakfast, 2: Lunch, 3: Dinner)
  mealName: string;        // MMEAL_SC_NM (조식, 중식, 석식)
  date: string;            // MLSV_YMD (YYYYMMDD)
  dishes: string[];        // Cleaned dish names list
  rawDishes: string;       // Original DDISH_NM string from NEIS
  calories: string;        // CAL_INFO (e.g., 812.3 Kcal)
  nutrients: string[];     // NTR_INFO parsed as array
  originInfo: string[];    // ORPLC_INFO parsed as array
}

export type PersonalityId = 'critic' | 'child' | 'poet' | 'rapper' | 'fitness';

export interface Personality {
  id: PersonalityId;
  name: string;
  emoji: string;
  description: string;
  promptStyle: string;
}

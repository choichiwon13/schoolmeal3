import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in the Settings > Secrets panel.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Clean allergen numbers out of dish names (e.g., "순두부찌개  5.6.9.13." -> "순두부찌개")
function cleanDishName(dishStr: string): string {
  if (!dishStr) return "";
  let cleaned = dishStr.replace(/\s*\([\d.]+\)/g, '').trim(); // Remove parenthesized allergen numbers like (5.6.13)
  cleaned = cleaned.replace(/\s*[\d.]+\s*$/g, '').trim();    // Remove trailing dot-separated numbers like 5.6.9.13.18.
  cleaned = cleaned.replace(/\s*\*$/g, '').trim();           // Remove trailing asterisks
  return cleaned;
}

// 1. School search endpoint
app.get("/api/school/search", async (req, res) => {
  try {
    const name = req.query.name as string;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: "학교 이름을 2글자 이상 입력해주세요." });
    }

    const neisUrl = `https://open.neis.go.kr/hub/schoolInfo?Type=json&pIndex=1&pSize=20&SCHUL_NM=${encodeURIComponent(name)}`;
    const response = await fetch(neisUrl);
    const data: any = await response.json();

    if (!data.schoolInfo) {
      // Check if NEIS returned a specific error message or just empty
      const resultMsg = data.RESULT?.MESSAGE || "검색 결과가 없습니다.";
      return res.json({ schools: [], message: resultMsg });
    }

    const rawRows = data.schoolInfo[1].row;
    const schools = rawRows.map((row: any) => ({
      atptOfcdcScCode: row.ATPT_OFCDC_SC_CODE,
      atptOfcdcScNm: row.ATPT_OFCDC_SC_NM,
      sdSchulCode: row.SD_SCHUL_CODE,
      schulNm: row.SCHUL_NM,
      schulKndScNm: row.SCHUL_KND_SC_NM,
      lctnScNm: row.LCTN_SC_NM,
    }));

    res.json({ schools });
  } catch (error: any) {
    console.error("School search error:", error);
    res.status(500).json({ error: "학교 검색 중 서버 오류가 발생했습니다." });
  }
});

// 2. Meal fetch endpoint
app.get("/api/meals", async (req, res) => {
  try {
    const { officeCode, schoolCode, date } = req.query;
    if (!officeCode || !schoolCode || !date) {
      return res.status(400).json({ error: "교육청 코드, 학교 코드, 날짜가 모두 필요합니다." });
    }

    const neisUrl = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&ATPT_OFCDC_SC_CODE=${officeCode}&SD_SCHUL_CODE=${schoolCode}&MLSV_YMD=${date}`;
    const response = await fetch(neisUrl);
    const data: any = await response.json();

    if (!data.mealServiceDietInfo) {
      return res.json({ meals: [], message: "해당 날짜에 급식 식단 정보가 없습니다." });
    }

    const rawRows = data.mealServiceDietInfo[1].row;
    const meals = rawRows.map((row: any) => {
      // Split and clean dish names
      const rawDishes = row.DDISH_NM || "";
      const dishes = rawDishes
        .split("<br/>")
        .map((d: string) => d.trim())
        .filter((d: string) => d.length > 0)
        .map(cleanDishName);

      // Clean calories info
      const calories = row.CAL_INFO || "";

      // Clean nutrients info
      const rawNutrients = row.NTR_INFO || "";
      const nutrients = rawNutrients
        .split("<br/>")
        .map((n: string) => n.trim())
        .filter((n: string) => n.length > 0);

      // Clean origin info
      const rawOrigin = row.ORPLC_INFO || "";
      const originInfo = rawOrigin
        .split("<br/>")
        .map((o: string) => o.trim())
        .filter((o: string) => o.length > 0);

      return {
        mealCode: row.MMEAL_SC_CODE,
        mealName: row.MMEAL_SC_NM,
        date: row.MLSV_YMD,
        dishes,
        rawDishes,
        calories,
        nutrients,
        originInfo
      };
    });

    res.json({ meals });
  } catch (error: any) {
    console.error("Meal fetch error:", error);
    res.status(500).json({ error: "급식 식단을 불러오는 중 서버 오류가 발생했습니다." });
  }
});

// 3. Gemini school meal review endpoint
app.post("/api/gemini/review", async (req, res) => {
  try {
    const { schoolName, mealName, dishes, personalityId } = req.body;

    if (!dishes || !Array.isArray(dishes) || dishes.length === 0) {
      return res.status(400).json({ error: "급식 반찬 메뉴가 유효하지 않습니다." });
    }

    const personalityPrompts: Record<string, string> = {
      critic: "너는 매우 까칠하고 깐깐한 미식가 평론가(백종원이나 고든 램지 스타일)야. 다음 급식 메뉴를 보고 평론가답게 전문적이면서도 유머러스하게 까칠한 평가와 함께 마지막에 위트 있는 점수(10점 만점)를 매겨줘. 비아냥과 애정이 섞인 솔직 담백하고 깐깐한 한줄평을 작성해줘. 한국어 어조(~하쥬, ~구만, ~네요)를 사용해줘.",
      child: "너는 오늘 급식이 너무 맛있어서 잔뜩 흥분해 눈이 뒤집힌 초등학생이야. 맞춤법도 가끔 귀엽게 틀리고 짤막한 초딩 유행어와 물음표, 느낌표를 대량 남발하는 신나고 하이텐션 어조로 급식에 대한 미칠듯한 기대감과 찬사를 보내줘! 극도의 긍정적인 초딩 말투(~다옹, ~개꿀맛, ~미쳤다!, 레알 밥도둑)를 활용해줘.",
      poet: "너는 급식 반찬 한 조각에서도 삶의 비애와 온 우주의 낭만을 노래하는 감성 충만한 문학시인이야. 다음 급식 메뉴의 반찬들을 아련하고 서정적인 비유로 포장해서 한 편의 가슴 뭉클한 시적인 한줄평으로 승화시켜줘. 문학 작가 풍의 말투(~였던가, ~하노라, ~에 깃든 그리움)를 사용해줘.",
      rapper: "너는 급식을 주제로 라임을 맞춰 프리스타일 랩을 뱉는 힙합 래퍼야. 다음 급식 메뉴에 나오는 단어들을 교묘하게 활용해서 비트감이 넘치고 라임이 찰지게 맞아떨어지는 플로우의 랩 가사 한 구절(2줄 이내)을 적어줘. Yo!, Drop the beat!, Swag!, 가보자고! 같은 추임새를 자연스럽게 섞어줘.",
      fitness: "너는 3대 운동 500kg 치는 근육과 득근에 미쳐버린 열정 충만 헬스 헬창 트레이너야. 다음 급식 메뉴를 스포츠 영양학적 측면에서 분석하면서 단백질 함량에 광분하거나 탄수화물/지방 밸런스를 보며 근손실을 필사적으로 막으려는 열정 가득한 한줄평을 써줘. '득근', '근손실', '프로틴', '벌크업', '데드리프트' 같은 단어를 듬뿍 섞어 강인한 수탉처럼 울부짖는 파이팅 넘치는 말투(~헬창!, ~득근하자!)로 소리쳐줘."
    };

    const activePrompt = personalityPrompts[personalityId] || personalityPrompts.critic;

    const systemInstruction = `
      너는 학교 급식 메뉴를 감상하고 유쾌한 한줄평을 남겨주는 전문 리뷰어봇이야.
      주어진 스타일 가이드에 완벽하게 몰입해서 아주 재미있고 공감 가는 한국어 '급식 한줄평'을 딱 1줄(최대 2줄)로 적어줘.
      절대 서론이나 설명은 적지 말고 오직 그 인물의 캐릭터 대사나 랩 구절만 출력해야 해.
      사용자가 제공하는 학교명과 식사구분을 참고해서 센스 있게 말해줘.
    `;

    const contents = `
      학교명: ${schoolName}
      식사구분: ${mealName}
      식단 메뉴: ${dishes.join(", ")}
    `;

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 1.0,
      }
    });

    const reviewText = response.text?.trim() || "급식 냄새만 맡아도 기절할 것 같아서 평론을 거부합니다.";
    res.json({ review: reviewText });
  } catch (error: any) {
    console.error("Gemini review generation error:", error);
    res.status(500).json({ error: error.message || "한줄평을 생성하는 중 오류가 발생했습니다." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

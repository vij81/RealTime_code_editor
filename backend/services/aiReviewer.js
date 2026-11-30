const { GoogleGenAI } = require('@google/genai');

const reviewCode = async ({ code, language, fileName }) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_gemini_api_key_here') {
    return {
      success: false,
      error: 'GEMINI_API_KEY is not configured in backend/.env. Please configure your Gemini API key.',
    };
  }

  const candidateModels = [
    ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
    'gemini-flash-latest',
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash-lite',
  ];
  const uniqueModels = [...new Set(candidateModels)];

  const prompt = `
You are a senior software architect doing an intelligent code review for CodeSync.
Analyze the following ${language || 'code'} file (${fileName || 'source file'}):

\`\`\`${language || 'text'}
${code}
\`\`\`

Return ONLY a valid JSON object (no markdown fences, no surrounding text). Use this exact schema:
{
  "score": <number 1-10>,
  "status": "<needs_fix | needs_polish | clean>",
  "verdict": "<1-2 sentence assessment of code health, compilability, and logic correctness>",
  "timeComplexity": "<Big-O notation like O(N), O(1), O(N log N)>",
  "timeExplanation": "<1 concise sentence explaining algorithmic runtime>",
  "spaceComplexity": "<Big-O notation>",
  "spaceExplanation": "<1 concise sentence explaining auxiliary memory usage>",
  "issues": [
    {
      "line": <number or null>,
      "severity": "<error | warning | info>",
      "title": "<Short issue title>",
      "description": "<1-2 sentence pinpointed explanation of what is wrong and how to fix it>"
    }
  ],
  "optimizations": [
    "<1-sentence actionable best practice or performance recommendation>"
  ],
  "refactoredCode": "<Clean corrected code as a single string with \\n for newlines. If original code is already optimal, return the original formatted cleanly>"
}

Rules:
- score: 1-3 for broken/critical issues, 4-6 for issues needing polish, 7-9 for mostly clean, 10 for perfect.
- status: "needs_fix" (score 1-4), "needs_polish" (score 5-7), "clean" (score 8-10).
- issues array: list ALL bugs, syntax errors, edge cases, and bad practices. Empty array [] if no issues.
- optimizations: 2-4 concise, actionable bullets. Empty array [] if already optimal.
- refactoredCode: always provide a clean version of the code with fixes applied.
- Return ONLY the JSON. No markdown, no explanation outside the JSON.
`;

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  let lastError = null;

  for (const modelName of uniqueModels) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
      });

      const rawText = response.text;

      if (rawText) {
        // Strip any markdown code fences the model might add
        const cleaned = rawText
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        try {
          const parsed = JSON.parse(cleaned);
          return {
            success: true,
            review: parsed,
          };
        } catch (parseErr) {
          // JSON parse failed — return raw text as markdown fallback
          console.warn(`Model ${modelName} returned non-JSON, using markdown fallback`);
          return {
            success: true,
            review: rawText,
          };
        }
      }
    } catch (error) {
      lastError = error;
      console.warn(`Model ${modelName} attempt failed:`, error.message);
    }
  }

  console.error('All Gemini AI review attempts failed:', lastError);
  let errorMsg = lastError?.message || 'Failed to generate AI code review. Please verify your GEMINI_API_KEY in backend/.env.';
  try {
    const parsed = JSON.parse(errorMsg);
    if (parsed?.error?.message) {
      errorMsg = parsed.error.message;
    }
  } catch (e) {
    // not JSON formatted error, use errorMsg as is
  }

  return {
    success: false,
    error: errorMsg,
  };
};

module.exports = {
  reviewCode,
};

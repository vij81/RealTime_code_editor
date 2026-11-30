const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  const code = `#include <bits/stdc++.h>
using namespace std;

int main() {
  string name;
  cin >> name;
  cout << name << endl;
  cout << "HELLO WORLD" << endl;
  cout < "LOKKS GOOD" << endl;
  return 0;
}`;

  const prompt = `
You are a senior software architect doing an intelligent code review for CodeSync.
Analyze the following cpp code (1.cpp):

\`\`\`cpp
${code}
\`\`\`

Return a valid JSON object strictly adhering to this JSON schema (no markdown outside the JSON, return ONLY JSON):
{
  "score": 3,
  "status": "needs_fix",
  "verdict": "Critical syntax error on line 9 prevents compilation, along with non-portable headers.",
  "timeComplexity": "O(N)",
  "timeExplanation": "Linear time proportional to string length read from stdin.",
  "spaceComplexity": "O(N)",
  "spaceExplanation": "Allocates dynamic memory for the input string.",
  "issues": [
    {
      "line": 9,
      "severity": "error",
      "title": "Syntax Error & Typo",
      "description": "cout < \\"LOKKS GOOD\\" uses '<' instead of '<<' and misspells 'LOOKS'."
    },
    {
      "line": 6,
      "severity": "warning",
      "title": "Whitespace Input Truncation",
      "description": "cin >> name only captures up to the first whitespace character."
    }
  ],
  "optimizations": [
    "Replace <bits/stdc++.h> with explicit headers <iostream> and <string>.",
    "Prefer '\\n' over std::endl to avoid unnecessary buffer flushes."
  ],
  "refactoredCode": "#include <iostream>\\n#include <string>\\n\\nint main() {\\n    std::ios_base::sync_with_stdio(false);\\n    std::cin.tie(nullptr);\\n\\n    std::string name;\\n    if (std::cin >> name) {\\n        std::cout << name << '\\\\n';\\n        std::cout << \\\"HELLO WORLD\\\\n\\\";\\n        std::cout << \\\"LOOKS GOOD\\\\n\\\";\\n    }\\n    return 0;\\n}"
}
`;

  const models = ['gemini-3.5-flash', 'gemini-3.6-flash', 'gemini-3.7-flash', 'gemini-flash-latest', 'gemini-3.1-flash-lite'];

  for (const m of models) {
    try {
      const res = await ai.models.generateContent({
        model: m,
        contents: prompt,
      });
      console.log('Model SUCCESS:', m);
      console.log(res.text);
      const cleaned = res.text.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      console.log('--- PARSED SUCCESSFULLY ---');
      console.log('Score:', parsed.score);
      console.log('Verdict:', parsed.verdict);
      console.log('Issues:', parsed.issues);
      break;
    } catch (err) {
      console.log('Model FAILED:', m, err.message);
    }
  }
}

test();

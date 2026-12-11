/**
 * Exam blueprints are data, not code paths. Every timing, count and pass mark
 * lives here (and in the database) so content can change without touching the
 * examination engine.
 *
 * Official timings and pass marks are recorded from:
 * - https://www.jlpt.jp/e/guideline/testsections.html
 * - https://www.jlpt.jp/e/guideline/results.html
 * - https://www.jpf.go.jp/jft-basic/e/
 * - https://www.ssw.go.jp/en/about/sswv/exam/
 *
 * The question counts below describe this practice product's assembled papers.
 * JLPT does not publish a fixed question count, so these are deliberately not
 * presented as official counts. Scaled scores are simulated.
 */
export const OFFICIAL_SOURCES = {
  jlptSections: "https://www.jlpt.jp/e/guideline/testsections.html",
  jlptScoring: "https://www.jlpt.jp/e/guideline/results.html",
  jftBasic: "https://www.jpf.go.jp/jft-basic/e/",
  sswRequirements: "https://www.ssw.go.jp/en/about/step/",
  sswExams: "https://www.ssw.go.jp/en/about/sswv/exam/",
  irodori: "https://www.irodori.jpf.go.jp/en/",
};

export const SOURCE_RETRIEVED_AT = "2026-12-10";

const JLPT_LEVELS = {
  N5: {
    duration: 90,
    sections: [
      {
        id: "vocabulary",
        title: "Vocabulary · 文字・語彙",
        sectionType: "vocabulary",
        durationMinutes: 20,
        composition: [{ type: "vocabulary", count: 20 }],
        instructions:
          "Choose the best reading, written form or word for each question.",
      },
      {
        id: "grammar-reading",
        title: "Grammar & Reading · 文法・読解",
        sectionType: "grammar-reading",
        durationMinutes: 40,
        composition: [
          { type: "grammar", count: 12 },
          { type: "reading", count: 6 },
        ],
        instructions:
          "Read each passage carefully. You may move freely within this section.",
      },
      {
        id: "listening",
        title: "Listening · 聴解",
        sectionType: "listening",
        durationMinutes: 30,
        composition: [{ type: "listening", count: 8 }],
        instructions:
          "Each recording plays once in examination mode. The transcript is shown only after submission.",
      },
    ],
    passMark: 80,
    scaling: [
      {
        id: "language-reading",
        title: "Language Knowledge & Reading",
        maxScore: 120,
        minScore: 38,
        types: ["vocabulary", "grammar", "reading"],
      },
      {
        id: "listening",
        title: "Listening",
        maxScore: 60,
        minScore: 19,
        types: ["listening"],
      },
    ],
  },
  N4: {
    duration: 115,
    sections: [
      {
        id: "vocabulary",
        title: "Vocabulary · 文字・語彙",
        sectionType: "vocabulary",
        durationMinutes: 25,
        composition: [{ type: "vocabulary", count: 22 }],
        instructions:
          "Choose the best reading, written form or word for each question.",
      },
      {
        id: "grammar-reading",
        title: "Grammar & Reading · 文法・読解",
        sectionType: "grammar-reading",
        durationMinutes: 55,
        composition: [
          { type: "grammar", count: 14 },
          { type: "reading", count: 6 },
        ],
        instructions:
          "Read each passage carefully. You may move freely within this section.",
      },
      {
        id: "listening",
        title: "Listening · 聴解",
        sectionType: "listening",
        durationMinutes: 35,
        composition: [{ type: "listening", count: 10 }],
        instructions:
          "Each recording plays once in examination mode. The transcript is shown only after submission.",
      },
    ],
    passMark: 90,
    scaling: [
      {
        id: "language-reading",
        title: "Language Knowledge & Reading",
        maxScore: 120,
        minScore: 38,
        types: ["vocabulary", "grammar", "reading"],
      },
      {
        id: "listening",
        title: "Listening",
        maxScore: 60,
        minScore: 19,
        types: ["listening"],
      },
    ],
  },
  N3: {
    duration: 140,
    sections: [
      {
        id: "vocabulary",
        title: "Vocabulary · 文字・語彙",
        sectionType: "vocabulary",
        durationMinutes: 30,
        composition: [{ type: "vocabulary", count: 20 }],
        instructions:
          "Choose the best reading, written form or word for each question.",
      },
      {
        id: "grammar-reading",
        title: "Grammar & Reading · 文法・読解",
        sectionType: "grammar-reading",
        durationMinutes: 70,
        composition: [
          { type: "grammar", count: 14 },
          { type: "reading", count: 6 },
        ],
        instructions:
          "Read each passage carefully. You may move freely within this section.",
      },
      {
        id: "listening",
        title: "Listening · 聴解",
        sectionType: "listening",
        durationMinutes: 40,
        composition: [{ type: "listening", count: 10 }],
        instructions:
          "Each recording plays once in examination mode. The transcript is shown only after submission.",
      },
    ],
    passMark: 95,
    scaling: [
      {
        id: "language-knowledge",
        title: "Language Knowledge (Vocabulary/Grammar)",
        maxScore: 60,
        minScore: 19,
        types: ["vocabulary", "grammar"],
      },
      {
        id: "reading",
        title: "Reading",
        maxScore: 60,
        minScore: 19,
        types: ["reading"],
      },
      {
        id: "listening",
        title: "Listening",
        maxScore: 60,
        minScore: 19,
        types: ["listening"],
      },
    ],
  },
  N2: {
    duration: 155,
    sections: [
      {
        id: "language-reading",
        title: "Language Knowledge & Reading · 言語知識・読解",
        sectionType: "language-reading",
        durationMinutes: 105,
        composition: [
          { type: "vocabulary", count: 12 },
          { type: "grammar", count: 10 },
          { type: "reading", count: 6 },
        ],
        instructions:
          "This section combines vocabulary, grammar and reading. You may move freely within it.",
      },
      {
        id: "listening",
        title: "Listening · 聴解",
        sectionType: "listening",
        durationMinutes: 50,
        composition: [{ type: "listening", count: 10 }],
        instructions:
          "Each recording plays once in examination mode. The transcript is shown only after submission.",
      },
    ],
    passMark: 90,
    scaling: [
      {
        id: "language-knowledge",
        title: "Language Knowledge (Vocabulary/Grammar)",
        maxScore: 60,
        minScore: 19,
        types: ["vocabulary", "grammar"],
      },
      {
        id: "reading",
        title: "Reading",
        maxScore: 60,
        minScore: 19,
        types: ["reading"],
      },
      {
        id: "listening",
        title: "Listening",
        maxScore: 60,
        minScore: 19,
        types: ["listening"],
      },
    ],
  },
  N1: {
    duration: 165,
    sections: [
      {
        id: "language-reading",
        title: "Language Knowledge & Reading · 言語知識・読解",
        sectionType: "language-reading",
        durationMinutes: 110,
        composition: [
          { type: "vocabulary", count: 12 },
          { type: "grammar", count: 10 },
          { type: "reading", count: 6 },
        ],
        instructions:
          "This section combines vocabulary, grammar and reading. You may move freely within it.",
      },
      {
        id: "listening",
        title: "Listening · 聴解",
        sectionType: "listening",
        durationMinutes: 55,
        composition: [{ type: "listening", count: 10 }],
        instructions:
          "Each recording plays once in examination mode. The transcript is shown only after submission.",
      },
    ],
    passMark: 100,
    scaling: [
      {
        id: "language-knowledge",
        title: "Language Knowledge (Vocabulary/Grammar)",
        maxScore: 60,
        minScore: 19,
        types: ["vocabulary", "grammar"],
      },
      {
        id: "reading",
        title: "Reading",
        maxScore: 60,
        minScore: 19,
        types: ["reading"],
      },
      {
        id: "listening",
        title: "Listening",
        maxScore: 60,
        minScore: 19,
        types: ["listening"],
      },
    ],
  },
};

const JLPT_READING_GUIDE = {
  N5: "Short notices, everyday messages and simple sentences.",
  N4: "Everyday announcements, emails and short passages.",
  N3: "Medium-length articles, explanations and practical documents.",
  N2: "Editorials, reports, arguments and complex documents.",
  N1: "Abstract arguments, critical analysis and complex texts.",
};

export function buildJlptBlueprints() {
  return Object.entries(JLPT_LEVELS).map(([level, config]) => ({
    id: `jlpt-${level.toLowerCase()}-mock`,
    examType: "JLPT",
    level,
    industryId: null,
    typeNumber: 1,
    title: `JLPT ${level} Full Mock Examination`,
    description: `A full-length, timed ${level} simulation: vocabulary, grammar, reading and listening. ${JLPT_READING_GUIDE[level]}`,
    durationMinutes: config.duration,
    config: {
      strictSections: true,
      sectionTiming: true,
      overallTiming: true,
      feedback: "after-submit",
      allowReference: false,
      audioReplays: 0,
      transcript: "after-submit",
      estimatedScoring: true,
      officialFormat: false,
      modes: [
        "full-mock",
        "section-practice",
        "topic-practice",
        "timed-practice",
        "untimed-practice",
        "adaptive",
        "diagnostic",
        "review",
        "daily-challenge",
        "weekly-challenge",
      ],
      scoringDisclaimer:
        "Scores are simulated estimates. JLPT uses scaled scores and does not publish a scoring formula; this simulation is not an official JLPT result.",
    },
    scoring: {
      totalMax: 180,
      passMark: config.passMark,
      estimated: true,
      officialFormat: false,
      sections: config.scaling.map((section, index) => ({
        ...section,
        orderIndex: index,
      })),
    },
    sections: config.sections.map((section, index) => ({
      ...section,
      orderIndex: index,
    })),
    sourceUrl: OFFICIAL_SOURCES.jlptSections,
    sourceRevisedAt: `Official pages retrieved ${SOURCE_RETRIEVED_AT}; pass marks cross-checked at ${OFFICIAL_SOURCES.jlptScoring}`,
    status: "published",
  }));
}

export function buildJftBlueprint() {
  return {
    id: "jft-basic-mock",
    examType: "JFT",
    level: null,
    industryId: null,
    typeNumber: 1,
    title: "JFT-Basic Preparation Test",
    description:
      "An independent, computer-based Japanese communication test for everyday life and work. This is preparation for JFT-Basic, not a JLPT N4 mock. The practice paper uses a 60-minute overall limit and manual section transitions, mirroring the published no-per-section-limit rule.",
    durationMinutes: 60,
    config: {
      strictSections: true,
      sectionTiming: false,
      overallTiming: true,
      feedback: "after-submit",
      allowReference: false,
      audioReplays: 0,
      transcript: "after-submit",
      estimatedScoring: true,
      officialFormat: false,
      interface: "cbt",
      modes: [
        "full-mock",
        "section-practice",
        "topic-practice",
        "timed-practice",
        "untimed-practice",
        "adaptive",
        "diagnostic",
        "review",
        "daily-challenge",
        "weekly-challenge",
      ],
      scoringDisclaimer:
        "This preparation test uses a simulated 250-point scale. It does not reproduce the secure JFT-Basic item bank or official scaled scoring.",
    },
    scoring: {
      totalMax: 250,
      passMark: 200,
      estimated: true,
      officialFormat: false,
      sections: [
        {
          id: "communication",
          title: "Communication & Comprehension",
          maxScore: 250,
          minScore: 0,
          types: ["script-vocabulary", "conversation", "listening", "reading"],
          orderIndex: 0,
        },
      ],
    },
    sections: [
      {
        id: "script-vocabulary",
        title: "Script & Vocabulary",
        sectionType: "script-vocabulary",
        orderIndex: 0,
        durationMinutes: 0,
        composition: [{ type: "script-vocabulary", count: 8 }],
        instructions:
          "Everyday script, vocabulary and expressions used at work and in daily life.",
      },
      {
        id: "conversation",
        title: "Conversation & Expression",
        sectionType: "conversation",
        orderIndex: 1,
        durationMinutes: 0,
        composition: [{ type: "conversation", count: 8 }],
        instructions:
          "Choose the most natural response in a practical situation.",
      },
      {
        id: "listening",
        title: "Listening",
        sectionType: "listening",
        orderIndex: 2,
        durationMinutes: 0,
        composition: [{ type: "listening", count: 8 }],
        instructions:
          "Listen for the action, request or key information. Each recording plays once.",
      },
      {
        id: "reading",
        title: "Reading",
        sectionType: "reading",
        orderIndex: 3,
        durationMinutes: 0,
        composition: [{ type: "reading", count: 8 }],
        instructions:
          "Read notices, messages and workplace instructions.",
      },
    ],
    scoringNote:
      "Pass mark is modelled on the published JFT-Basic pass standard (200/250). Counts and scaled scores are this product's practice simulation.",
    sourceUrl: OFFICIAL_SOURCES.jftBasic,
    sourceRevisedAt: `Official page retrieved ${SOURCE_RETRIEVED_AT}`,
    status: "published",
  };
}

export const SSW_BLUEPRINT_SECTIONS = [
  {
    id: "workplace-japanese",
    title: "Workplace Japanese",
    sectionType: "workplace-japanese",
    orderIndex: 0,
    durationMinutes: 15,
    composition: [
      { type: "workplace-japanese", count: 8, scope: "shared" },
    ],
    instructions:
      "Instructions, greetings, requests and workplace communication in Japanese.",
  },
  {
    id: "technical-skills",
    title: "Industry Technical Skills",
    sectionType: "technical-skills",
    orderIndex: 1,
    durationMinutes: 30,
    composition: [
      { type: "technical-skills", count: 4, scope: "industry" },
    ],
    instructions:
      "Terminology, procedures, equipment and situational judgement for the selected field.",
  },
  {
    id: "safety",
    title: "Safety & Hazard Awareness",
    sectionType: "safety",
    orderIndex: 2,
    durationMinutes: 15,
    composition: [
      { type: "safety", count: 2, scope: "industry" },
      { type: "safety", count: 2, scope: "shared" },
    ],
    instructions:
      "Identify hazards, follow safety rules and choose the safest action.",
  },
  {
    id: "listening",
    title: "Workplace Listening",
    sectionType: "listening",
    orderIndex: 3,
    durationMinutes: 15,
    composition: [
      { type: "listening", count: 3, scope: "shared" },
      { type: "listening", count: 2, scope: "industry" },
    ],
    instructions:
      "Listen to supervisor instructions and workplace conversations. Each recording plays once.",
  },
];

export function buildSswBlueprint(industry, typeNumber = 1) {
  const type2 = typeNumber === 2;
  const id = type2 ? `ssw-${industry.id}-type2-mock` : `ssw-${industry.id}-mock`;
  return {
    id,
    examType: "SSW",
    level: industry.recommendedJlptLevel || "N4",
    industryId: industry.id,
    typeNumber,
    title: `SSW ${industry.name} ${type2 ? "Type 2" : "Type 1"} Skills Simulation`,
    description: type2
      ? `${industry.description} A Type 2 practice simulation using the same sector competency bank. Official Type 2 eligibility, experience and examination rules are separate and must be verified.`
      : `${industry.description} Includes workplace Japanese, ${industry.name.toLowerCase()} technical skills and safety.`,
    durationMinutes: 75,
    config: {
      strictSections: true,
      sectionTiming: true,
      overallTiming: true,
      feedback: "after-submit",
      allowReference: false,
      audioReplays: 0,
      transcript: "after-submit",
      estimatedScoring: true,
      officialFormat: false,
      interface: "skills",
      typeNumber,
      languageRequirement: industry.languageRequirement,
      modes: [
        "full-mock",
        "section-practice",
        "topic-practice",
        "timed-practice",
        "untimed-practice",
        "adaptive",
        "diagnostic",
        "review",
        "daily-challenge",
        "weekly-challenge",
      ],
      scoringDisclaimer: type2
        ? "This Type 2 practice simulation is not an official SSW Type 2 examination. Type 2 eligibility and sector examination rules must be verified with the official SSW portal."
        : "Sector skills tests are administered by different testing bodies and formats vary. This score is a Gemini Japanese practice simulation, not an official SSW skills-test result.",
      type2Note: type2
        ? "Uses the same independently authored competency bank; it is not evidence of the official Type 2 experience or examination requirement."
        : "Type 1 practice. Type 2 has separate eligibility and examination requirements.",
    },
    scoring: {
      totalMax: 100,
      passMark: 70,
      estimated: true,
      officialFormat: false,
      sections: [
        {
          id: "skills",
          title: "Practice Skills Score",
          maxScore: 100,
          minScore: 0,
          types: [
            "workplace-japanese",
            "technical-skills",
            "safety",
            "listening",
          ],
          orderIndex: 0,
        },
      ],
    },
    sections: SSW_BLUEPRINT_SECTIONS.map((section) => ({ ...section })),
    sourceUrl: OFFICIAL_SOURCES.sswExams,
    sourceRevisedAt: `Official page retrieved ${SOURCE_RETRIEVED_AT}`,
    status: "published",
  };
}

export const EXAM_MODES = {
  "full-mock": {
    label: "Full mock examination",
    description: "Official section timing, strict navigation, no feedback until submission.",
    timed: true,
    strict: true,
    feedback: "after-submit",
  },
  "section-practice": {
    label: "Section practice",
    description: "One examination section with a focused time allowance.",
    timed: true,
    strict: false,
    feedback: "after-submit",
    requiresSection: true,
  },
  "topic-practice": {
    label: "Topic practice",
    description: "Focused questions on one topic, with an explanation after each answer.",
    timed: false,
    strict: false,
    feedback: "immediate",
    requiresTopic: true,
  },
  "timed-practice": {
    label: "Timed practice",
    description: "The whole paper against the clock, with free navigation.",
    timed: true,
    strict: false,
    feedback: "after-submit",
  },
  "untimed-practice": {
    label: "Untimed practice",
    description: "The whole paper without a clock, with explanations after each answer.",
    timed: false,
    strict: false,
    feedback: "after-submit",
  },
  adaptive: {
    label: "Adaptive examination",
    description: "Fifteen questions selected from your weakest recorded topics.",
    timed: true,
    strict: false,
    feedback: "after-submit",
    minutes: 25,
    count: 15,
  },
  diagnostic: {
    label: "Diagnostic examination",
    description: "Twenty mixed questions to establish current proficiency.",
    timed: true,
    strict: false,
    feedback: "after-submit",
    minutes: 30,
    count: 20,
  },
  review: {
    label: "Review examination",
    description: "Reattempt questions you answered incorrectly.",
    timed: false,
    strict: false,
    feedback: "after-submit",
    count: 20,
  },
  "daily-challenge": {
    label: "Daily challenge",
    description: "Ten mixed questions chosen for today.",
    timed: true,
    strict: false,
    feedback: "after-submit",
    minutes: 15,
    count: 10,
  },
  "weekly-challenge": {
    label: "Weekly challenge",
    description: "A twenty-question mixed mock challenge.",
    timed: true,
    strict: false,
    feedback: "after-submit",
    minutes: 30,
    count: 20,
  },
};

export function buildAllSeedBlueprints(industries) {
  return [
    ...buildJlptBlueprints(),
    buildJftBlueprint(),
    ...industries.flatMap((industry) => [
      buildSswBlueprint(industry, 1),
      ...(industry.type2 ? [buildSswBlueprint(industry, 2)] : []),
    ]),
  ];
}
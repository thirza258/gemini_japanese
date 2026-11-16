import { JLPT_COURSES, type CourseQuestion } from "../courses";
import { KANJI, PARTICLES, READINGS, type Level, type ParticleQuestion, type KanjiCard } from "../curriculum";
import type { SkillType } from "./learnerModel";

export interface ConceptNode {
  id: string; // e.g. "grammar-n3-conditional-ba"
  title: string;
  skill: SkillType;
  level: Level;
  subskill: string;
  pattern?: string;
  explanation: string;
  examples: { jp: string; en: string }[];
  relatedConceptIds: string[];
  questions: CourseQuestion[];
  kanji?: KanjiCard[];
  particles?: ParticleQuestion[];
}

export interface ConnectedMaterial {
  concept: ConceptNode;
  relatedConcepts: ConceptNode[];
  questions: CourseQuestion[];
  vocabulary: { word: string; reading: string; meaning: string }[];
  examples: { jp: string; en: string }[];
  readings: { title: string; text: string; translation: string }[];
}

// In-memory indexed Content Graph
let graphCache: Map<string, ConceptNode> | null = null;

function buildContentGraph(): Map<string, ConceptNode> {
  const map = new Map<string, ConceptNode>();

  // 1. Index Grammar Points & Course materials from JLPT_COURSES
  for (const course of JLPT_COURSES) {
    for (const [gIdx, grammar] of course.grammar.entries()) {
      const slug = grammar.pattern.replace(/[^a-zA-Z0-9\u3040-\u309f\u30a0-\u30ff\u4e00-\u9faf]/g, "-").slice(0, 30);
      const conceptId = `concept-${course.level.toLowerCase()}-grammar-${course.slug}-${slug || gIdx}`;

      // Associated questions from grammar lessons and checkpoints
      const questions: CourseQuestion[] = [];
      const grammarLesson = course.lessons.find((l) => l.kind === "grammar");
      if (grammarLesson) {
        questions.push(...grammarLesson.questions);
      }
      const reviewLesson = course.lessons.find((l) => l.kind === "review");
      if (reviewLesson) {
        questions.push(...reviewLesson.questions.filter((q) => q.prompt.includes(grammar.pattern) || q.explanation.includes(grammar.pattern)));
      }

      // Determine subskill
      let subskill = "general_grammar";
      const pat = grammar.pattern;
      if (/ば|たら|なら|と/.test(pat)) subskill = "conditionals";
      else if (/れる|られる/.test(pat)) subskill = "passive";
      else if (/せる|させる/.test(pat)) subskill = "causative";
      else if (/て|で/.test(pat)) subskill = "te-form";
      else if (/です|ます|ございます|拝見|いらっしゃる/.test(pat)) subskill = "keigo";

      const node: ConceptNode = {
        id: conceptId,
        title: grammar.pattern,
        skill: "grammar",
        level: course.level,
        subskill,
        pattern: grammar.pattern,
        explanation: grammar.explanation,
        examples: [
          {
            jp: grammar.example,
            en: grammar.translation,
          },
        ],
        relatedConceptIds: [],
        questions: questions.slice(0, 6),
      };

      map.set(conceptId, node);
      // Also register clean alias by pattern name
      map.set(grammar.pattern, node);
    }
  }

  // 2. Index Particles by level
  for (const level of ["N5", "N4", "N3", "N2", "N1"] as Level[]) {
    const levelParticles = PARTICLES.filter((p) => p.level === level);
    // Group particles by particle answer (e.g. に, で, を, は)
    const particleGroups = new Map<string, ParticleQuestion[]>();
    for (const p of levelParticles) {
      const list = particleGroups.get(p.answer) || [];
      list.push(p);
      particleGroups.set(p.answer, list);
    }

    for (const [particle, questions] of particleGroups.entries()) {
      const conceptId = `concept-${level.toLowerCase()}-particle-${particle}`;
      const courseQuestions: CourseQuestion[] = questions.map((pq, i) => ({
        id: `pq-${level}-${particle}-${i}`,
        prompt: `Choose the correct particle: ${pq.sentence}`,
        options: pq.options,
        answer: pq.answer,
        explanation: pq.explanation,
        translation: pq.translation,
      }));

      const node: ConceptNode = {
        id: conceptId,
        title: `Particle ${particle} (${level})`,
        skill: "grammar",
        level,
        subskill: "particles",
        pattern: particle,
        explanation: questions[0]?.explanation || `Use of particle ${particle} at ${level} level.`,
        examples: questions.slice(0, 3).map((q) => ({
          jp: q.sentence.replace("_____", q.answer),
          en: q.translation,
        })),
        relatedConceptIds: [],
        questions: courseQuestions,
        particles: questions,
      };

      map.set(conceptId, node);
      map.set(`particle-${particle}-${level}`, node);
    }
  }

  // 3. Index Kanji cards
  for (const card of KANJI) {
    const conceptId = `concept-${card.level.toLowerCase()}-kanji-${card.character}`;
    const courseQuestions: CourseQuestion[] = [
      {
        id: `kq-reading-${card.character}`,
        prompt: `How is the kanji ${card.character} read?`,
        options: [card.reading || "", "あめ", "みず", "ひと"].filter(Boolean),
        answer: card.reading || "",
        explanation: `${card.character} means “${card.meaning}”. Onyomi: ${card.onyomi}, Kunyomi: ${card.kunyomi}. Word example: ${card.word} (${card.reading}) — ${card.translation}`,
      },
      {
        id: `kq-meaning-${card.character}`,
        prompt: `What does the kanji ${card.character} mean?`,
        options: [card.meaning, "water", "mountain", "tree"],
        answer: card.meaning,
        explanation: `${card.character} means “${card.meaning}”.`,
      },
    ];

    const node: ConceptNode = {
      id: conceptId,
      title: `${card.character} (${card.meaning})`,
      skill: "kanji",
      level: card.level,
      subskill: "recognition",
      pattern: card.character,
      explanation: `${card.character} means “${card.meaning}”. Onyomi: ${card.onyomi}, Kunyomi: ${card.kunyomi}.`,
      examples: [
        {
          jp: `${card.word} (${card.reading})`,
          en: card.translation,
        },
      ],
      relatedConceptIds: [],
      questions: courseQuestions,
      kanji: [card],
    };

    map.set(conceptId, node);
    map.set(card.character, node);
  }

  // Cross-link concepts by pattern or similarity
  for (const [, node] of map.entries()) {
    if (node.subskill === "conditionals") {
      const otherConds = [...map.values()]
        .filter((n) => n.subskill === "conditionals" && n.id !== node.id)
        .map((n) => n.id);
      node.relatedConceptIds.push(...otherConds.slice(0, 3));
    }
    if (node.subskill === "particles") {
      const otherParticles = [...map.values()]
        .filter((n) => n.subskill === "particles" && n.id !== node.id && n.level === node.level)
        .map((n) => n.id);
      node.relatedConceptIds.push(...otherParticles.slice(0, 3));
    }
  }

  return map;
}

export function getContentGraph(): Map<string, ConceptNode> {
  if (!graphCache) {
    graphCache = buildContentGraph();
  }
  return graphCache;
}

/**
 * Given a concept ID or pattern (e.g. "〜わけではない" or "concept-n3-conditional-ba"),
 * finds all connected learning material across grammar, vocabulary, sentences, readings, and questions.
 */
export function getConceptConnectedMaterial(conceptKey: string): ConnectedMaterial | null {
  const graph = getContentGraph();
  let node = graph.get(conceptKey);

  if (!node) {
    // Search by partial match
    for (const [key, val] of graph.entries()) {
      if (key.includes(conceptKey) || val.title.includes(conceptKey)) {
        node = val;
        break;
      }
    }
  }

  if (!node) return null;

  // Find related concepts
  const relatedConcepts: ConceptNode[] = [];
  for (const relId of node.relatedConceptIds) {
    const relNode = graph.get(relId);
    if (relNode && !relatedConcepts.some((r) => r.id === relNode.id)) {
      relatedConcepts.push(relNode);
    }
  }

  // Find relevant courses and vocabulary
  const vocabulary: { word: string; reading: string; meaning: string }[] = [];
  const examples = [...node.examples];
  const readings: { title: string; text: string; translation: string }[] = [];

  for (const course of JLPT_COURSES) {
    if (course.level === node.level) {
      for (const vocab of course.vocabulary) {
        if (vocab.word.includes(node.pattern || "") || vocab.meaning.toLowerCase().includes(node.subskill.toLowerCase())) {
          vocabulary.push(vocab);
        }
      }
      if (course.grammar.some((g) => g.pattern === node.pattern)) {
        vocabulary.push(...course.vocabulary.slice(0, 4));
        readings.push({
          title: course.reading.title,
          text: course.reading.text,
          translation: course.reading.translation,
        });
      }
    }
  }

  // Check READINGS
  for (const passage of READINGS) {
    if (passage.level === node.level) {
      readings.push({
        title: passage.title,
        text: passage.text,
        translation: passage.translation,
      });
    }
  }

  return {
    concept: node,
    relatedConcepts,
    questions: node.questions,
    vocabulary: vocabulary.slice(0, 6),
    examples,
    readings: readings.slice(0, 2),
  };
}

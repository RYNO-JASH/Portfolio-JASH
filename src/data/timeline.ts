export type TimelineEntry =
  | PublicThematicChapter
  | ApprovedDatedMilestone
  | UnapprovedDraftMilestone;

export interface PublicThematicChapter {
  kind: "public-thematic-chapter";
  id: string;
  chapterNumber: number;
  displayCode: string; // e.g. "01"
  kicker: string;
  title: string;
  contextLabel: string;
  points: readonly string[];
  ambientC1: string;
  ambientC2: string;
}

export interface ApprovedDatedMilestone {
  kind: "approved-dated-milestone";
  id: string;
  year: number;
  periodLabel: string;
  title: string;
  contextLabel: string;
  points: readonly string[];
  ambientC1: string;
  ambientC2: string;
}

export interface UnapprovedDraftMilestone {
  kind: "unapproved-draft";
  id: string;
  draftNote: string;
  proposedTitle: string;
}

export const JOURNEY_EDITORIAL_INTRO = {
  eyebrow: "MY JOURNEY",
  heading: "My journey.",
  supportingCopy:
    "A collection of the disciplines I explore through learning, experimentation and building.",
} as const;

/**
 * Approved public thematic chapters (presentation order only — not chronological).
 * Milestone years remain unconfirmed and are intentionally omitted from public UI.
 */
export const PUBLIC_JOURNEY_CHAPTERS: readonly PublicThematicChapter[] = [
  {
    kind: "public-thematic-chapter",
    id: "chapter-01-foundations",
    chapterNumber: 1,
    displayCode: "01",
    kicker: "CHAPTER 01 · FOUNDATIONS",
    title: "Programming & Academic Foundations",
    contextLabel: "B.Tech Computer Science and Engineering · AI/ML Specialisation",
    points: [
      "Building core software-engineering fundamentals alongside reported B.Tech CSE (AI/ML) academic study.",
      "Developing structured problem-solving habits across programming, data structures, and software design.",
    ],
    ambientC1: "226, 178, 70",
    ambientC2: "178, 142, 132",
  },
  {
    kind: "public-thematic-chapter",
    id: "chapter-02-fullstack",
    chapterNumber: 2,
    displayCode: "02",
    kicker: "CHAPTER 02 · WEB SYSTEMS",
    title: "Full Stack Application Development",
    contextLabel: "Estate Atelier (Phase 1 Reported) · React & FastAPI Exposure",
    points: [
      "Frontend web application development in Estate Atelier alongside planned backend architecture exploration.",
      "Connecting React interfaces, FastAPI services, and database planning through Smart Waste Digital Twin.",
    ],
    ambientC1: "148, 98, 126",
    ambientC2: "92, 132, 202",
  },
  {
    kind: "public-thematic-chapter",
    id: "chapter-03-ai-rag",
    chapterNumber: 3,
    displayCode: "03",
    kicker: "CHAPTER 03 · APPLIED AI",
    title: "AI & Retrieval-System Exploration",
    contextLabel: "CivicSync (SIH-Oriented RAG) · Conversational Concepts",
    points: [
      "Recorded CivicSync development covering PDF processing, document chunking, embeddings, Supabase tables, and local LLM exploration.",
      "Exploring conversational admissions support concepts through the DEPSTAR Admissions Chatbot project.",
    ],
    ambientC1: "92, 132, 202",
    ambientC2: "226, 122, 58",
  },
  {
    kind: "public-thematic-chapter",
    id: "chapter-04-automation-engineering",
    chapterNumber: 4,
    displayCode: "04",
    kicker: "CHAPTER 04 · SYSTEMS & HARDWARE",
    title: "Automation & Engineering",
    contextLabel: "Smart Waste Digital Twin · Odoo TransitOps · Solar Panel Cleaner Design",
    points: [
      "Exploring 3D digital-twin concepts with React and FastAPI, plus three-person team exposure to Odoo TransitOps.",
      "Planning Arduino-based mechanical and component layouts through the two-student Solar Panel Cleaner design.",
    ],
    ambientC1: "132, 174, 104",
    ambientC2: "226, 122, 58",
  },
  {
    kind: "public-thematic-chapter",
    id: "chapter-05-experimentation",
    chapterNumber: 5,
    displayCode: "05",
    kicker: "CHAPTER 05 · ONGOING CURIOSITY",
    title: "Ongoing Technical Experimentation",
    contextLabel: "CareerForge AI Concept · Tactile Web Studies · Space & Navigation Interests",
    points: [
      "Exploring product concepts like CareerForge AI alongside CSS 3D mechanical interfaces and Canvas Verlet rope physics built via an AI-assisted workflow.",
      "Sustaining long-term technical interests in astronomy, space technology, intelligent navigation systems, and AI in physical engineering.",
    ],
    ambientC1: "226, 122, 58",
    ambientC2: "92, 132, 202",
  },
];

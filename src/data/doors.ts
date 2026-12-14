import type { ApprovalStatus } from "./siteConfig";

export type DisciplineSlug =
  | "ai-ml"
  | "full-stack"
  | "automation-systems"
  | "hardware-engineering"
  | "experimental-lab";

export interface ProjectContextNote {
  name: string;
  context: string;
  approvalStatus: ApprovalStatus;
}

export interface DisciplineDoor {
  id: DisciplineSlug;
  order: number;
  hidden?: boolean;
  plaqueTitle: string;
  title: string;
  slug: `/${DisciplineSlug}`;
  color: string;
  colorDark: string;
  cssVar: string;
  eyebrow: string;
  summary: string;
  capabilities: readonly string[];
  techLabels: readonly string[];
  technicalInterests: readonly string[];
  contextNotes: readonly ProjectContextNote[];
}

export const DISCIPLINE_DOORS: readonly DisciplineDoor[] = [
  {
    id: "ai-ml",
    order: 1,
    plaqueTitle: "AI & MACHINE LEARNING",
    title: "AI & Machine Learning",
    slug: "/ai-ml",
    color: "#22304A",
    colorDark: "#1C2840",
    cssVar: "var(--door-ai)",
    eyebrow: "INTELLIGENT SYSTEMS & RAG",
    summary:
      "Exploring applied AI workflows, document chunking, embeddings, and retrieval-augmented generation grounded in real software.",
    capabilities: [
      "Document processing, text chunking, and 768-d embeddings",
      "Retrieval-augmented generation (RAG) setup and vector tables",
      "Supabase configuration and local LLM runtime exploration",
      "Conversational interface concepts for scoped domains",
    ],
    techLabels: ["RAG", "Embeddings", "Python 3.13", "Supabase", "Ollama"],
    technicalInterests: [
      "Grounded retrieval architectures",
      "Human-in-the-loop AI interfaces",
      "AI applications in physical engineering",
    ],
    contextNotes: [
      {
        name: "CivicSync",
        context:
          "AI-assisted Indian civic and legal-awareness RAG project (SIH-oriented context).",
        approvalStatus: "approved-context",
      },
      {
        name: "DEPSTAR Admissions Chatbot",
        context:
          "Admissions-support chatbot project intended for conversational admissions access.",
        approvalStatus: "approved-context",
      },
    ],
  },
  {
    id: "full-stack",
    order: 2,
    plaqueTitle: "FULL STACK DEVELOPMENT",
    title: "Full Stack Development",
    slug: "/full-stack",
    color: "#4A3540",
    colorDark: "#3F2D37",
    cssVar: "var(--door-fullstack)",
    eyebrow: "END-TO-END WEB APPLICATIONS",
    summary:
      "Designing and building web applications from responsive frontend interfaces to FastAPI services and structured data planning.",
    capabilities: [
      "Frontend web application development and editorial UI",
      "FastAPI backend services and API boundary planning",
      "Database configuration and planned schema modeling",
      "Connecting AI and 3D views into web workflows",
    ],
    techLabels: ["React", "FastAPI", "TypeScript", "Databases", "APIs"],
    technicalInterests: [
      "Tactile, craft-driven web interfaces",
      "Clean end-to-end API boundaries",
      "Performance and responsive architecture",
    ],
    contextNotes: [
      {
        name: "Estate Atelier",
        context:
          "Brokerage-oriented real-estate web development (Phase 1 reported; backend planned).",
        approvalStatus: "approved-context",
      },
      {
        name: "CivicSync",
        context:
          "Supabase configuration and retrieval workflow backing an AI legal-awareness project.",
        approvalStatus: "approved-context",
      },
    ],
  },
  {
    id: "automation-systems",
    order: 3,
    plaqueTitle: "AUTOMATION & SYSTEMS",
    title: "Automation & Systems",
    slug: "/automation-systems",
    color: "#7A8670",
    colorDark: "#66705D",
    cssVar: "var(--door-automation)",
    eyebrow: "WORKFLOWS, OPS & DIGITAL TWINS",
    summary:
      "Structuring operational workflows, Odoo transit concepts, and 3D digital-twin prototypes across connected modules.",
    capabilities: [
      "Operational workflow modeling across fleet and transit",
      "Team-based Odoo operations and analytics exposure",
      "Digital twin prototyping with React, FastAPI, and 3D views",
      "Designing clear, maintainable system boundaries",
    ],
    techLabels: ["Odoo", "FastAPI", "React", "3D Visualisation"],
    technicalInterests: [
      "Operational tooling and workflow structure",
      "Intelligent navigation systems",
      "Digital twin system coordination",
    ],
    contextNotes: [
      {
        name: "Smart Waste Digital Twin",
        context:
          "React, FastAPI, local database, and 3D visualisation paired with a waste-segregation demo.",
        approvalStatus: "approved-context",
      },
      {
        name: "Odoo TransitOps",
        context:
          "Three-person team Odoo transit operations project (fleet, operations, analytics).",
        approvalStatus: "approved-context",
      },
    ],
  },
  {
    id: "hardware-engineering",
    order: 4,
    plaqueTitle: "HARDWARE & ENGINEERING",
    title: "Hardware & Engineering",
    slug: "/hardware-engineering",
    color: "#A4552C",
    colorDark: "#8C4826",
    cssVar: "var(--door-hardware)",
    eyebrow: "PROTOTYPE DESIGN & PHYSICAL SYSTEMS",
    summary:
      "Exploring Arduino control planning, budget-conscious mechanical design, and 3D spatial concepts for physical systems.",
    capabilities: [
      "Microcontroller selection and control-flow planning",
      "Rail-based mechanical and blower cleaning design",
      "Budget-conscious component reuse planning",
      "Spatial 3D visualization for physical concepts",
    ],
    techLabels: ["Arduino (Design)", "Rail Concept", "TT Motors", "3D Visualisation"],
    technicalInterests: [
      "Physical engineering and automation",
      "AI applications in physical engineering",
      "Astronomy and space technology",
    ],
    contextNotes: [
      {
        name: "Arduino Solar Panel Cleaner",
        context:
          "Two-student hardware design & prototype plan (Arduino, rail, blower, TT motors).",
        approvalStatus: "approved-context",
      },
      {
        name: "Smart Waste Digital Twin",
        context:
          "Physical waste-segregation demonstration paired with 3D spatial visualisation.",
        approvalStatus: "approved-context",
      },
    ],
  },
  {
    id: "experimental-lab",
    order: 5,
    hidden: true,
    plaqueTitle: "EXPERIMENTAL LAB",
    title: "Experimental Lab",
    slug: "/experimental-lab",
    color: "#171616",
    colorDark: "#0F0E0E",
    cssVar: "var(--door-lab)",
    eyebrow: "CONCEPTS, SKETCHES & CURIOSITY",
    summary:
      "A quiet room behind the fifth door for product concepts, tactile web studies, and cross-disciplinary curiosity.",
    capabilities: [
      "AI application architecture exploration",
      "CSS 3D mechanical interfaces and Canvas physics studies",
      "Software and hardware prototyping interests",
      "Space technology and intelligent navigation curiosity",
    ],
    techLabels: ["Canvas 2D", "CSS 3D", "Architecture", "Prototyping"],
    technicalInterests: [
      "Astronomy and space technology",
      "Intelligent navigation systems",
      "Tactile digital interfaces",
    ],
    contextNotes: [
      {
        name: "CareerForge AI",
        context:
          "Product concept and architecture exploration (Vite, FastAPI, MySQL, Redis proposed).",
        approvalStatus: "approved-context",
      },
    ],
  },
];

export function getDoorBySlug(slug: DisciplineSlug): DisciplineDoor {
  const found = DISCIPLINE_DOORS.find((door) => door.id === slug);
  if (!found) {
    throw new Error(`Unknown discipline door slug: ${slug}`);
  }
  return found;
}

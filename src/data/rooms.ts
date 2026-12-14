import { getDoorBySlug, type DisciplineDoor, type DisciplineSlug } from "./doors";

export interface RoomCapability {
  id: string;
  code: string;
  title: string;
  whatItInvolves: string;
  approach: string;
  technologies: readonly string[];
  projectContext?: string;
}

export interface RoomExperienceNote {
  name: string;
  stageLabel: string;
  summary: string;
  recordedActivities?: readonly string[];
  implementedDetails?: readonly string[];
  plannedOrConceptual?: readonly string[];
  disclaimer?: string;
}

export interface RoomSpecification {
  slug: DisciplineSlug;
  door: DisciplineDoor;
  studioName: string;
  heroTagline: string;
  editorialIntro: string;
  visualCaption: string;
  visualKind:
    | "ai-pipeline"
    | "fullstack-layers"
    | "automation-control"
    | "hardware-blueprint"
    | "lab-notebook";
  capabilitiesIntro: string;
  capabilities: readonly RoomCapability[];
  experienceHeading: string;
  experienceNotes: readonly RoomExperienceNote[];
  nextDisciplineSlug: DisciplineSlug;
}

export const ROOM_SPECIFICATIONS: Record<DisciplineSlug, RoomSpecification> = {
  "ai-ml": {
    slug: "ai-ml",
    door: getDoorBySlug("ai-ml"),
    studioName: "Intelligent Systems Laboratory",
    heroTagline:
      "Document processing, retrieval pipelines, and grounded AI software exploration.",
    editorialIntro:
      "Pursuing B.Tech Computer Science and Engineering with an AI/ML specialisation, I explore how document chunking, embeddings, and retrieval workflows can make AI software inspectable and useful.",
    visualCaption: "Illustrative Architecture — Conceptual RAG & LLM Processing Pipeline",
    visualKind: "ai-pipeline",
    capabilitiesIntro:
      "Recorded development activities and technical areas explored across AI and retrieval workflows.",
    capabilities: [
      {
        id: "rag",
        code: "01",
        title: "Document Processing, Chunking & RAG Setup",
        whatItInvolves:
          "Splitting source PDFs into structured text chunks, generating vector embeddings, and configuring retrieval tables.",
        approach:
          "Focusing on traceable retrieval stages and schema clarity before scaling to full end-to-end orchestration.",
        technologies: ["Python 3.13", "RAG", "768-d Embeddings", "Supabase"],
        projectContext: "CivicSync",
      },
      {
        id: "llm-runtimes",
        code: "02",
        title: "Local LLM Runtimes & Database Integration",
        whatItInvolves:
          "Testing connectivity between relational/vector storage and local model execution environments.",
        approach:
          "Validating individual infrastructure pieces—such as database connectivity and local runtimes—step by step.",
        technologies: ["Ollama", "Supabase", "Vector Tables", "Python"],
        projectContext: "CivicSync",
      },
      {
        id: "conversational",
        code: "03",
        title: "Conversational Support Concepts",
        whatItInvolves:
          "Designing scoped question-answering concepts to help users access domain information conversationally.",
        approach:
          "Keeping scope clear and realistic around what conversational interfaces are intended to answer.",
        technologies: ["Conversational UX", "Scoped Q&A"],
        projectContext: "DEPSTAR Admissions Chatbot",
      },
    ],
    experienceHeading: "Contextual AI Experience",
    experienceNotes: [
      {
        name: "CivicSync",
        stageLabel: "Recorded Development Activity · SIH Context",
        summary:
          "An AI-assisted Indian civic and legal-awareness project explored in a Smart India Hackathon-oriented context using a RAG architecture.",
        recordedActivities: [
          "Processed six PDF source documents into 358 reported chunks with 768-dimensional embeddings in a Python 3.13 environment.",
          "Configured Supabase with documents, chunks, and embeddings tables (connectivity testing reported) and explored local LLM runtime execution via Ollama.",
        ],
        plannedOrConceptual: [
          "Full end-to-end RAG completion, multilingual functionality, voice assistance, and public deployment remain unverified / unimplemented.",
        ],
        disclaimer:
          "Development activity only—does not provide production-ready legal guidance or verified legal accuracy.",
      },
      {
        name: "DEPSTAR Admissions Chatbot",
        stageLabel: "Project Concept · Details Unconfirmed",
        summary:
          "An admissions-support chatbot project intended to help users access admissions-related information through a conversational interface.",
        recordedActivities: [
          "Scoped conceptually around conversational access to admissions-related information.",
        ],
        disclaimer:
          "Implementation stack, database details, and deployment status remain unconfirmed; no institutional endorsement or usage metrics are claimed.",
      },
    ],
    nextDisciplineSlug: "full-stack",
  },
  "full-stack": {
    slug: "full-stack",
    door: getDoorBySlug("full-stack"),
    studioName: "Software Engineering Studio",
    heroTagline:
      "Frontend application development, FastAPI services, and clear backend planning.",
    editorialIntro:
      "I build full-stack web applications with attention to interface craft and modular backend boundaries—distinguishing clearly between shipped frontend stages and planned server architecture.",
    visualCaption: "Illustrative Architecture — Layered Frontend, API & Data Flow",
    visualKind: "fullstack-layers",
    capabilitiesIntro:
      "How I approach web application development across user interfaces, API services, and planned persistence.",
    capabilities: [
      {
        id: "frontend-ui",
        code: "01",
        title: "Frontend Web Development",
        whatItInvolves:
          "Building responsive, structured web interfaces for product and brokerage-oriented workflows.",
        approach:
          "Focusing on clean layout hierarchy, accessible navigation, and maintainable component structure.",
        technologies: ["React", "TypeScript", "CSS Modules", "Responsive UI"],
        projectContext: "Estate Atelier",
      },
      {
        id: "api-backend",
        code: "02",
        title: "Backend Services & API Planning",
        whatItInvolves:
          "Developing local API endpoints and planning typed server validation and persistence layers.",
        approach:
          "Separating recorded FastAPI development from planned Node/TypeScript backend expansions.",
        technologies: ["FastAPI", "REST APIs", "Fastify v5 (Planned)", "Zod (Planned)"],
        projectContext: "Estate Atelier · Smart Waste Digital Twin",
      },
      {
        id: "data-modeling",
        code: "03",
        title: "Database Configuration & Schema Planning",
        whatItInvolves:
          "Configuring hosted or local databases and planning relational schemas and test suites.",
        approach:
          "Verifying database connectivity early while keeping planned ORM and testing tooling explicitly scoped.",
        technologies: ["Supabase", "Local DB", "Prisma (Planned)", "Vitest (Planned)"],
        projectContext: "CivicSync · Estate Atelier",
      },
    ],
    experienceHeading: "Contextual Application Experience",
    experienceNotes: [
      {
        name: "Estate Atelier",
        stageLabel: "Phase 1 Reported · Backend Planned",
        summary:
          "A brokerage-oriented real-estate website development project with a Phase 1 milestone reported and backend expansion planned.",
        implementedDetails: [
          "Completed Phase 1 frontend development for brokerage-oriented property presentation.",
        ],
        plannedOrConceptual: [
          "Planned backend expansion using Fastify v5, Prisma, Zod, and Vitest.",
        ],
        disclaimer:
          "Backend functionality, authentication, and database schemas are planned rather than implemented.",
      },
      {
        name: "CivicSync (Data & Backend Layer)",
        stageLabel: "Configuration & Connectivity Tested",
        summary:
          "Database and retrieval storage setup supporting an AI-assisted civic and legal-awareness project.",
        recordedActivities: [
          "Configured Supabase documents, chunks, and embeddings tables with connectivity testing reported.",
        ],
      },
    ],
    nextDisciplineSlug: "automation-systems",
  },
  "automation-systems": {
    slug: "automation-systems",
    door: getDoorBySlug("automation-systems"),
    studioName: "Digital Control Room",
    heroTagline:
      "Operational workflows, team ERP exposure, and 3D digital-twin prototypes.",
    editorialIntro:
      "I enjoy organizing operational flows and connecting web interfaces with backend services and 3D visualization—while keeping system boundaries clear and realistic.",
    visualCaption:
      "Illustrative System Diagram — Conceptual Workflow & Digital Twin Coordination",
    visualKind: "automation-control",
    capabilitiesIntro:
      "Focusing on operational structure, multi-module collaboration, and digital-twin prototyping.",
    capabilities: [
      {
        id: "digital-twins",
        code: "01",
        title: "Digital Twin Prototyping",
        whatItInvolves:
          "Connecting a React frontend, FastAPI backend, local database, and 3D visualization around physical concepts.",
        approach:
          "Pairing local API and database workflows with 3D spatial views to demonstrate system state.",
        technologies: ["React", "FastAPI", "Local DB", "3D Visualisation"],
        projectContext: "Smart Waste Digital Twin",
      },
      {
        id: "erp-exposure",
        code: "02",
        title: "Odoo & Transit Operations Context",
        whatItInvolves:
          "Working within a three-person team on Odoo-based transit operations across fleet, operations, and analytics.",
        approach:
          "Understanding how fleet, operational, and analytical views fit together in an ERP context.",
        technologies: ["Odoo", "Fleet", "Operations", "Analytics"],
        projectContext: "Odoo TransitOps",
      },
      {
        id: "workflow-boundaries",
        code: "03",
        title: "Local Development Workflows",
        whatItInvolves:
          "Structuring local services, databases, and frontend views into reproducible development setups.",
        approach:
          "Keeping prototypes honest about what runs locally versus what requires physical telemetry.",
        technologies: ["Python", "FastAPI", "Local Workflows"],
      },
    ],
    experienceHeading: "Contextual Systems Experience",
    experienceNotes: [
      {
        name: "Smart Waste Digital Twin",
        stageLabel: "Prototype & Physical Demonstration",
        summary:
          "A smart waste management prototype combining a React frontend, FastAPI backend, local database, and 3D visualisation with a physical waste-segregation demonstration.",
        implementedDetails: [
          "Built with React frontend, FastAPI backend, local database, and 3D spatial visualisation.",
          "Paired with a physical waste-segregation demonstration.",
        ],
        disclaimer:
          "No live telemetry, real-time hardware synchronization, computer vision, AI waste classification, or municipal deployment is claimed; prior Vercel URL status is not assumed live.",
      },
      {
        name: "Odoo TransitOps",
        stageLabel: "Three-Person Team Project",
        summary:
          "An Odoo-based transit operations project developed in a three-person team context covering fleet, operations, and analytics.",
        recordedActivities: [
          "Explored transit operations across fleet, operations, and analytics within an Odoo team project.",
        ],
        disclaimer:
          "Individual module ownership remains unconfirmed; team responsibilities are not attributed solely to Jash, and production adoption is not claimed.",
      },
    ],
    nextDisciplineSlug: "hardware-engineering",
  },
  "hardware-engineering": {
    slug: "hardware-engineering",
    door: getDoorBySlug("hardware-engineering"),
    studioName: "Engineering Workshop",
    heroTagline:
      "Hardware design planning, microcontroller selection, and physical-system concepts.",
    editorialIntro:
      "I am interested in how microcontrollers, mechanical arrangements, and software connect—approaching hardware through practical component planning and spatial visualization.",
    visualCaption:
      "Illustrative Design Concept — Planned Rail, Blower & Arduino Arrangement (Not a Manufactured Schematic)",
    visualKind: "hardware-blueprint",
    capabilitiesIntro:
      "Hardware design planning, component reuse considerations, and physical-to-digital concepts.",
    capabilities: [
      {
        id: "controller-planning",
        code: "01",
        title: "Microcontroller & Control Planning",
        whatItInvolves:
          "Selecting microcontroller platforms such as Arduino and planning control sequences for mechanical assemblies.",
        approach:
          "Keeping control architectures straightforward and grounded in available components.",
        technologies: ["Arduino (Selected)", "Control Planning"],
        projectContext: "Arduino Solar Panel Cleaner",
      },
      {
        id: "mechanical-design",
        code: "02",
        title: "Budget-Conscious Mechanical Design",
        whatItInvolves:
          "Planning rail-based movement, blower-assisted cleaning, and reuse of existing TT motors and 12V adapters.",
        approach:
          "Evaluating existing motors and power adapters early to keep prototype designs practical.",
        technologies: ["Rail Concept", "Blower Design", "TT Motors (Reuse Plan)", "12V Adapter"],
        projectContext: "Arduino Solar Panel Cleaner",
      },
      {
        id: "physical-digital",
        code: "03",
        title: "Physical-to-Digital Visualization",
        whatItInvolves:
          "Pairing physical system demonstrations with 3D spatial software views.",
        approach:
          "Using 3D visualization to make physical workflows easier to inspect conceptually.",
        technologies: ["3D Visualisation", "Physical Demo Context"],
        projectContext: "Smart Waste Digital Twin",
      },
    ],
    experienceHeading: "Contextual Engineering Notes",
    experienceNotes: [
      {
        name: "Arduino Solar Panel Cleaner",
        stageLabel: "Design & Prototype Planning (2 Students)",
        summary:
          "A two-student engineering project planning an Arduino-controlled, rail-based, blower-assisted solar panel cleaning design.",
        recordedActivities: [
          "Selected Arduino control, rail-based movement, and a blower-assisted cleaning design.",
          "Considered budget-conscious reuse of existing TT motors and an existing 12V adapter.",
        ],
        plannedOrConceptual: [
          "Physical assembly, firmware testing, and operational validation remain planned rather than completed.",
        ],
        disclaimer:
          "Design and prototype planning only; completed assembly, tested firmware, autonomous operation, battery life, and cleaning efficiency are not claimed.",
      },
    ],
    nextDisciplineSlug: "experimental-lab",
  },
  "experimental-lab": {
    slug: "experimental-lab",
    door: getDoorBySlug("experimental-lab"),
    studioName: "Experimental Technology Playground",
    heroTagline:
      "Product concepts, tactile web studies, and curiosity across software, AI, and space.",
    editorialIntro:
      "Behind the fifth door sits a space for architecture concepts, interactive UI studies, and long-term curiosity spanning astronomy, space technology, and intelligent navigation systems.",
    visualCaption: "Illustrative Notebook — Exploratory Kinematics, Physics & Architecture Studies",
    visualKind: "lab-notebook",
    capabilitiesIntro:
      "Conceptual explorations, AI-assisted engineering studies, and cross-disciplinary interests.",
    capabilities: [
      {
        id: "architecture-concepts",
        code: "01",
        title: "AI Application Architecture Exploration",
        whatItInvolves:
          "Sketching full-stack + AI system topologies and evaluating candidate backend and caching stacks.",
        approach:
          "Separating proposed architecture stacks from verified, implemented software.",
        technologies: ["Vite (Proposed)", "FastAPI (Proposed)", "MySQL (Proposed)", "Redis (Proposed)"],
        projectContext: "CareerForge AI",
      },
      {
        id: "tactile-physics",
        code: "02",
        title: "Interactive Web & Physics Studies",
        whatItInvolves:
          "Studying CSS 3D mechanical interfaces and Canvas 2D Verlet rope physics for tactile web experiences.",
        approach:
          "Developed through an AI-assisted engineering workflow with deterministic state machines and reduced-motion fallbacks.",
        technologies: ["CSS 3D", "Canvas 2D", "Verlet Physics"],
      },
      {
        id: "long-term-interests",
        code: "03",
        title: "Engineering, Space & Navigation Curiosity",
        whatItInvolves:
          "Long-term technical interests in astronomy, space technology, intelligent navigation systems, and AI in physical engineering.",
        approach:
          "Exploring ideas through reading, software/hardware prototyping interests, and disciplined curiosity.",
        technologies: ["Astronomy", "Space Tech", "Intelligent Navigation", "Prototyping"],
      },
    ],
    experienceHeading: "Concepts & Notebook Studies",
    experienceNotes: [
      {
        name: "CareerForge AI",
        stageLabel: "Product Concept & Architecture Exploration",
        summary:
          "A product concept and system architecture exploration for a career-oriented AI application.",
        recordedActivities: [
          "Explored conceptual architecture pairing a web frontend with API, relational, and cache layers.",
        ],
        plannedOrConceptual: [
          "Proposed stack includes Vite, FastAPI, MySQL, and Redis (not claimed as implemented).",
        ],
        disclaimer:
          "Product concept and architecture exploration only; not a functioning AI product or recruitment suite.",
      },
      {
        name: "Portfolio Mechanical & Physics Studies",
        stageLabel: "AI-Assisted Engineering Workflow",
        summary:
          "Tactile CSS 3D spiral-calendar and door-hinge mechanics paired with Canvas 2D Verlet rope physics built for this portfolio.",
        implementedDetails: [
          "Built through an AI-assisted engineering workflow with deterministic state guards and accessible fallbacks.",
        ],
      },
    ],
    nextDisciplineSlug: "ai-ml",
  },
};

export function getRoomSpec(slug: DisciplineSlug): RoomSpecification {
  return ROOM_SPECIFICATIONS[slug];
}

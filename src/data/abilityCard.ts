import type { ApprovalStatus } from "./siteConfig";

export interface AbilityCategory {
  id: string;
  label: string;
  techTags: readonly string[];
  interest: string;
}

export interface AbilityCardData {
  name: string;
  identity: string;
  categories: readonly AbilityCategory[];
  interests: readonly string[];
  cardMeta: readonly {
    label: string;
    value: string;
    approvalStatus: ApprovalStatus;
  }[];
}

/**
 * Editable Ability Card content.
 * Intentionally omits numeric skill ratings (e.g. 90/100), guaranteed response
 * SLAs, and unverified availability claims.
 */
export const ABILITY_CARD_DATA: AbilityCardData = {
  name: "Jash",
  identity: "AI + Full Stack Developer",
  categories: [
    {
      id: "ai-ml",
      label: "Artificial Intelligence",
      techTags: ["RAG", "Embeddings", "Document processing"],
      interest: "Grounded retrieval & conversational workflows",
    },
    {
      id: "full-stack",
      label: "Full Stack Development",
      techTags: ["React", "FastAPI", "APIs", "Databases"],
      interest: "End-to-end intelligent web applications",
    },
    {
      id: "automation-systems",
      label: "Automation & Systems",
      techTags: ["Odoo exposure", "Digital twin concepts"],
      interest: "Operational tooling & digital twins",
    },
    {
      id: "hardware-engineering",
      label: "Hardware & Engineering",
      techTags: ["Arduino design", "Component planning"],
      interest: "Physical engineering & spatial systems",
    },
  ],
  interests: [
    "Applied AI & RAG",
    "Full-Stack Product Craft",
    "Astronomy & Space Technology",
    "Intelligent Navigation Systems",
  ],
  cardMeta: [
    {
      label: "study",
      value: "B.Tech CSE (AI/ML)",
      approvalStatus: "approved-context",
    },
    {
      label: "craft",
      value: "Software · AI · Eng",
      approvalStatus: "approved",
    },
    {
      label: "note",
      value: "Editable Card",
      approvalStatus: "needs-approval",
    },
  ],
};

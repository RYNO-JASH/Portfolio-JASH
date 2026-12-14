export type ApprovalStatus = "approved" | "approved-context" | "needs-approval";

export interface NavItem {
  id: string;
  label: string;
  href: string;
  kind: "section" | "route" | "modal";
}

export interface SectionRouteResolution {
  path: string;
  resolvesTo: string;
  anchorId: string;
  note: string;
}

export interface SiteConfig {
  name: string;
  signature: string;
  identity: string;
  fullIdentity: string;
  positioning: string;
  timezone: string;
  calendarRoles: readonly [string, string, string, string, string];
  navigation: readonly NavItem[];
  sectionRoutes: readonly SectionRouteResolution[];
  unconfirmedFields: readonly {
    field: string;
    status: ApprovalStatus;
    note: string;
  }[];
}

export const SITE_CONFIG: SiteConfig = {
  name: "Jash",
  signature: "Jash",
  identity: "AI + Full Stack Developer",
  fullIdentity: "Jash — AI + Full Stack Developer",
  positioning: "Building intelligent products through software, AI and engineering.",
  timezone: "Asia/Kolkata",
  calendarRoles: [
    "AI Developer",
    "Full Stack Developer",
    "Product Builder",
    "Software Developer",
    "Tech Explorer",
  ],
  navigation: [
    { id: "home", label: "Home", href: "/home", kind: "section" },
    { id: "ai-ml", label: "AI & ML", href: "/ai-ml", kind: "route" },
    { id: "full-stack", label: "Full Stack", href: "/full-stack", kind: "route" },
    {
      id: "automation-systems",
      label: "Automation",
      href: "/automation-systems",
      kind: "route",
    },
    {
      id: "hardware-engineering",
      label: "Hardware",
      href: "/hardware-engineering",
      kind: "route",
    },
    { id: "journey", label: "My journey", href: "/journey", kind: "section" },
    { id: "contact", label: "Contact", href: "#contact", kind: "modal" },
  ],
  sectionRoutes: [
    {
      path: "/doors",
      resolvesTo: "/home#works",
      anchorId: "works",
      note: "Resolves to the Skill Doors section on the canonical homepage.",
    },
    {
      path: "/journey",
      resolvesTo: "/home#about",
      anchorId: "about",
      note: "Resolves to the Journey Timeline section on the canonical homepage.",
    },
  ],
  unconfirmedFields: [
    {
      field: "Hero portrait image",
      status: "needs-approval",
      note: "Provide monochrome cutout portrait asset in public/images/ when ready.",
    },
    {
      field: "Local timezone & city",
      status: "needs-approval",
      note: "Confirm timezone/display preference for the live header clock.",
    },
    {
      field: "Timeline milestones & years",
      status: "needs-approval",
      note: "Supply verified personal milestones and dates before Phase 05.",
    },
    {
      field: "Contact email & submission endpoint",
      status: "needs-approval",
      note: "Confirm preferred contact destination before Phase 07.",
    },
  ],
};

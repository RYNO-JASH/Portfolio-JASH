export const CONTACT_PURPOSES = [
  { label: "Internship opportunity", topics: ["AI or machine learning role", "Software development role", "Engineering role", "Other role"] },
  { label: "Technical collaboration", topics: ["AI and machine learning", "Full stack development", "Automation and systems", "Hardware and engineering", "Experimental technologies", "Other"] },
  { label: "Hackathon or team project", topics: ["Forming a team", "Joining an existing team", "Discussing a project idea"] },
  { label: "Research and experimentation", topics: ["Applied AI", "Intelligent systems", "Physical computing", "Other"] },
  { label: "Freelance project", topics: ["Web application", "AI workflow", "Automation", "Other"] },
  { label: "Professional networking", topics: [] },
  { label: "General enquiry", topics: [] },
] as const;

interface ContactDelivery {
  email?: string;
  profiles: readonly { label: string; url: string }[];
}

export const contactDelivery: ContactDelivery = { profiles: [] };

export const validEmail = (value: string) => /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/u.test(value);
export function emailDraft(recipient: string | undefined, purpose: string, body: string) {
  if (!recipient || !validEmail(recipient)) return undefined;
  const subject = ("Portfolio enquiry — " + purpose).replace(/[\r\n]/g, " ");
  return "mailto:" + encodeURIComponent(recipient) + "?subject=" +
    encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
}

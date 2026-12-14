"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";
import { CONTACT_PURPOSES, contactDelivery, emailDraft, validEmail } from "@/data/contactSteps";
import styles from "./ContactPlaceholderModal.module.css";

type Step = "purpose" | "context" | "message" | "details" | "review";
const questions: Record<Step, string> = {
  purpose: "What brings you here?",
  context: "What would you like to discuss?",
  message: "Tell me a little more.",
  details: "How can I reach you?",
  review: "Ready to connect?",
};

function ContactWizard() {
  const [step, setStep] = useState<Step>("purpose");
  const [draft, setDraft] = useState({ purpose: "", context: "", message: "", name: "", email: "", organisation: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const fallback = useRef<HTMLTextAreaElement>(null);
  const topics = CONTACT_PURPOSES.find(item => item.label === draft.purpose)?.topics ?? [];
  const steps: Step[] = topics.length
    ? ["purpose", "context", "message", "details", "review"]
    : ["purpose", "message", "details", "review"];
  const index = steps.indexOf(step);
  const rows = [
    ["Purpose", draft.purpose], ["Discussion", draft.context], ["Name", draft.name],
    ["Email", draft.email], ["Organisation or team", draft.organisation],
    ["Website", draft.website], ["Message", draft.message],
  ].filter(([, value]) => value?.trim());
  const enquiry = rows.map(([label, value]) => label + ": " + value?.trim()).join("\n\n");
  const href = emailDraft(contactDelivery.email, draft.purpose, enquiry);

  const previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus();
    previousStep.current = step;
  }, [step]);

  function update(key: keyof typeof draft, value: string) {
    setDraft(current => ({ ...current, [key]: value,
      ...(key === "purpose" && current.purpose !== value ? { context: "" } : {}) }));
    setErrors(current => ({ ...current, [key]: "" }));
  }

  function go(next: Step) {
    setErrors({});
    setFeedback("");
    setStep(next);
  }

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (step === "purpose" && !draft.purpose) next.purpose = "Choose a purpose to continue.";
    if (step === "context" && !topics.some(topic => topic === draft.context)) next.context = "Choose a topic to continue.";
    if (step === "message" && !draft.message.trim()) next.message = "Write a message to continue.";
    if (step === "details") {
      if (!draft.name.trim()) next.name = "Enter your name.";
      if (!validEmail(draft.email.trim())) next.email = "Enter an email address in the form name@example.com.";
      if (draft.website.trim()) {
        try {
          const url = new URL(draft.website.trim());
          if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) throw new Error();
        } catch {
          next.website = "Enter a full website URL beginning with https:// or http://.";
        }
      }
    }
    const first = Object.keys(next)[0];
    if (first) {
      setErrors(next);
      form.current?.querySelector<HTMLElement>('[name="' + first + '"]')?.focus();
      return;
    }
    const following = steps[index + 1];
    if (following) go(following);
  }

  const error = (key: string) => errors[key] && <span id={"contact-error-" + key} className={styles.error}>{errors[key]}</span>;
  const invalid = (key: string) => ({ "aria-invalid": !!errors[key], "aria-describedby": errors[key] ? "contact-error-" + key : undefined });

  return (
    <form ref={form} noValidate onSubmit={advance} className={styles.wizard}>
      <div className={styles.progress}>
        <span>Step {index + 1} of {steps.length}</span>
        <progress aria-label="Enquiry progress" value={index + 1} max={steps.length} />
      </div>
      <h3 ref={heading} tabIndex={-1} className={styles.question}>{questions[step]}</h3>
      <div key={step} className={styles.fields}>
        {(step === "purpose" || step === "context") && (
          <fieldset className={styles.choices}>
            <legend>{step === "purpose" ? "Choose a purpose" : "Choose a discussion topic"}</legend>
            {(step === "purpose" ? CONTACT_PURPOSES.map(item => item.label) : topics).map(label => (
              <label key={label}>
                <input name={step} type="radio" checked={draft[step] === label}
                  onChange={() => update(step, label)} {...invalid(step)} />
                {label}
              </label>
            ))}
            {error(step)}
          </fieldset>
        )}
        {step === "message" && <label>Message
          <textarea name="message" rows={5} required maxLength={3000} value={draft.message}
            onChange={event => update("message", event.target.value)} {...invalid("message")} />
          {error("message")}
        </label>}
        {step === "details" && ([
          ["name", "Name", "text", "name", 120],
          ["email", "Email", "email", "email", 254],
          ["organisation", "Organisation or team (optional)", "text", "organization", 160],
          ["website", "Website or profile URL (optional)", "url", "url", 500],
        ] as const).map(([key, label, type, autoComplete, maxLength]) => (
          <label key={key}>{label}
            <input name={key} type={type} autoComplete={autoComplete} maxLength={maxLength}
              required={key === "name" || key === "email"} value={draft[key]}
              onChange={event => update(key, event.target.value)} {...invalid(key)} />
            {error(key)}
          </label>
        ))}
        {step === "review" && <>
          <dl className={styles.summary}>{rows.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>
          <label>Enquiry text
            <textarea ref={fallback} readOnly rows={4} value={enquiry} />
          </label>
          <p>{href ? "Open a draft in your email app, or copy your enquiry." : "Copy your enquiry to share it through your preferred channel."}</p>
          <p role="status">{feedback}</p>
        </>}
      </div>
      <div className={styles.actions}>
        {index > 0 && <button type="button" onClick={() => { const previous = steps[index - 1]; if (previous) go(previous); }}>Back</button>}
        {step !== "review" ? <button className={styles.primary} type="submit">Next</button> : <>
          <button className={styles.primary} type="button" onClick={async () => {
            try {
              await navigator.clipboard.writeText(enquiry);
              setFeedback("Enquiry copied.");
            } catch {
              fallback.current?.focus();
              fallback.current?.select();
              setFeedback("Copy the selected text using your device’s copy command.");
            }
          }}>Copy enquiry</button>
          {href && <a href={href}>Open email draft</a>}
        </>}
      </div>
    </form>
  );
}

export function ContactPlaceholderModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  return (
    <AccessibleDialog id="contact-placeholder" isOpen={isOpen} onClose={onClose}
      ariaLabelledBy="contact-placeholder-title" initialFocusRef={close}
      disableAutoRestoreFocus closeOnBackdropClick className={styles.backdrop} panelClassName={styles.dialog}>
      <div className={styles.scroll} data-lenis-prevent>
        <header className={styles.header}>
          <span className="mono">CORRESPONDENCE</span>
          <button ref={close} aria-label="Close contact dialog" type="button" onClick={onClose}>Close</button>
        </header>
        <h2 id="contact-placeholder-title" className={styles.title}>Let’s connect.</h2>
        <p className={styles.intro}>Have an opportunity, an idea or something interesting to build? I’d like to hear about it.</p>
        <ContactWizard />
      </div>
    </AccessibleDialog>
  );
}

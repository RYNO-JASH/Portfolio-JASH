"use client";

import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AccessibleDialog } from "@/components/ui/AccessibleDialog";
import { useOverlay } from "@/providers/OverlayProvider";
import { useTheme } from "@/providers/ThemeProvider";
import { ABILITY_CARD_DATA as card } from "@/data/abilityCard";
import { bindCard } from "./interaction";
import { printFace } from "./artwork";
import styles from "./AbilityCardModal.module.css";

const Scene = lazy(() => import("./AbilityCardScene"));

function supportsWebGL() {
  try {
    const probe = document.createElement("canvas").getContext("webgl2");
    if (!probe) return false;
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

class SceneBoundary extends Component<{
  children: ReactNode;
  fail: () => void;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Exhibit() {
  const { reducedMotion } = useTheme();
  const { transitionOverlay } = useOverlay();
  const surface = useRef<HTMLDivElement>(null);
  const controls = useRef<ReturnType<typeof bindCard>>(null);
  const [back, setBack] = useState(false);
  const [art, setArt] = useState<{
    surface: HTMLElement;
    prints: HTMLCanvasElement[];
  }>();
  const [failed, setFailed] = useState(false);
  const [details, setDetails] = useState(false);
  const [artFailed, setArtFailed] = useState(false);
  const [canRender, setCanRender] = useState<boolean>();
  const [revealed, setRevealed] = useState(false);
  const reading = details || artFailed;
  const fail = useCallback(() => setFailed(true), []);
  const ready = useCallback(() => {
    if (surface.current) surface.current.dataset.renderer = "webgl";
    setRevealed(true);
  }, []);
  useEffect(() => {
    const el = surface.current!;
    const prints = Array.from(el.querySelectorAll("canvas"));
    const image = new Image();
    let live = true;
    const frame = window.requestAnimationFrame(() => {
      try {
        prints.forEach((canvas, i) => printFace(canvas, !!i));
      } catch {
        if (live) setArtFailed(true);
      }
    });
    image.src = "/images/portrait/hero-portrait.webp";
    Promise.all([image.decode(), document.fonts.ready])
      .then(() => {
        if (!live) return;
        try {
          prints.forEach((canvas, i) => printFace(canvas, !!i, image));
        } catch {
          setArtFailed(true);
          return;
        }
        setArt({ surface: el, prints });
      })
      .catch(() => {
        if (live) setArtFailed(true);
      });
    return () => {
      live = false;
      window.cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    if (!art || reducedMotion || reading || canRender !== undefined) return;
    const frame = requestAnimationFrame(() => setCanRender(supportsWebGL()));
    return () => cancelAnimationFrame(frame);
  }, [art, reducedMotion, reading, canRender]);
  useEffect(() => {
    const el = surface.current!;
    if (failed || reducedMotion || reading) el.dataset.renderer = "css";
    if (reading) return;
    const binding = bindCard(el, reducedMotion, setBack);
    controls.current = binding;
    return () => binding.dispose();
  }, [reducedMotion, failed, reading]);

  return (
    <>
      <div
        ref={surface}
        className={styles.surface}
        data-face={back ? "back" : "front"}
        data-renderer="css"
        data-reveal={reducedMotion || reading || revealed || failed ? "revealed" : "entering"}
        aria-hidden="true"
      >
        <div className={styles.revealSweep} />
        <div className={styles.print}>
          <canvas width="800" height="1120" />
          <canvas width="800" height="1120" />
        </div>
        {art && canRender && !failed && !reducedMotion && !reading && (
          <div className={styles.scene}>
            <SceneBoundary fail={fail}>
              <Suspense fallback={null}>
                <Scene {...art} ready={ready} fail={fail} />
              </Suspense>
            </SceneBoundary>
          </div>
        )}
      </div>
      {reading && (
        <section className={styles.details} aria-labelledby="ability-details-title">
          <h2 id="ability-details-title">{card.name}</h2>
          <p>{card.identity}</p>
          {card.categories.map(category => (
            <section key={category.id}>
              <h3>{category.label}</h3>
              <p>{category.techTags.join(" · ")}</p>
            </section>
          ))}
        </section>
      )}
      {!reading && <div className={styles.reader} aria-live="polite">
        <h2>
          {card.name} · {card.identity}
        </h2>
        {back &&
          card.categories.map((c) => (
            <section key={c.id}>
              <h3>{c.label}</h3>
              <p>{c.techTags.join(", ")}</p>
            </section>
          ))}
      </div>}
      <div className={styles.tools}>
        {!reading && <span role="status">{back ? "Reverse" : "Front"}</span>}
        <div>
          {!reading && <>
          <button type="button" onClick={() => controls.current?.flip()}>
            Flip card
          </button>
          <button type="button" onClick={() => controls.current?.reset()}>
            Reset view
          </button>
          </>}
          {(back || reading) && (
            <button type="button" onClick={() => transitionOverlay("contact")}>
              Get in touch
            </button>
          )}
          {!artFailed && <button type="button" aria-expanded={details} onClick={() => setDetails(!details)}>
            {details ? "Return to card" : "Read card details"}
          </button>}
        </div>
        {!reading && !reducedMotion && <small>Drag to rotate · Double-click to flip</small>}
      </div>
    </>
  );
}

export function AbilityCardModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const close = useRef<HTMLButtonElement>(null);
  return (
    <AccessibleDialog
      id="ability-card"
      isOpen={isOpen}
      onClose={onClose}
      ariaLabel="Jash ability card"
      initialFocusRef={close}
      disableAutoRestoreFocus
      closeOnBackdropClick
      className={styles.backdrop}
      panelClassName={styles.panel}
    >
      <div className={styles.particles} aria-hidden="true">
        {[
          { left: "12%", top: "24%", size: "5px", dur: "11s", delay: "-1s", dx: "16px", dy: "-28px", op: "0.45" },
          { left: "24%", top: "68%", size: "4px", dur: "14s", delay: "-4s", dx: "-12px", dy: "-22px", op: "0.35" },
          { left: "34%", top: "16%", size: "6px", dur: "13s", delay: "-2s", dx: "18px", dy: "-18px", op: "0.52" },
          { left: "66%", top: "20%", size: "5px", dur: "15s", delay: "-5s", dx: "-16px", dy: "-26px", op: "0.48" },
          { left: "78%", top: "38%", size: "4px", dur: "10s", delay: "-3s", dx: "14px", dy: "-20px", op: "0.38" },
          { left: "84%", top: "72%", size: "6px", dur: "12s", delay: "-6s", dx: "-18px", dy: "-24px", op: "0.5" },
          { left: "18%", top: "82%", size: "4px", dur: "16s", delay: "-2s", dx: "12px", dy: "-18px", op: "0.32" },
          { left: "72%", top: "84%", size: "5px", dur: "13s", delay: "-4s", dx: "-14px", dy: "-22px", op: "0.42" },
        ].map((p, i) => (
          <span
            key={i}
            className={styles.particle}
            style={{
              left: p.left,
              top: p.top,
              "--p-size": p.size,
              "--p-dur": p.dur,
              "--p-delay": p.delay,
              "--p-dx": p.dx,
              "--p-dy": p.dy,
              "--p-op": p.op,
            } as React.CSSProperties}
          />
        ))}
      </div>
      <div className={styles.brand}>
        JASH <span>/ Ability card</span>
      </div>
      <button
        type="button"
        className={styles.close}
        ref={close}
        onClick={onClose}
      >
        × Close
      </button>
      <Exhibit />
    </AccessibleDialog>
  );
}

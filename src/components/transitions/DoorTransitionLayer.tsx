"use client";

import type { CSSProperties } from "react";
import type { DisciplineDoor } from "@/data/doors";
import type {
  SourceDoorRect,
  TransitionDirection,
  TransitionPhase,
} from "@/lib/transitions/doorTransition";
import styles from "./DoorTransitionLayer.module.css";

interface DoorTransitionLayerProps {
  phase: TransitionPhase;
  direction: TransitionDirection;
  activeDoor: DisciplineDoor | null;
  sourceRect: SourceDoorRect | null;
  initialLeafAngle: number;
  reducedMotion: boolean;
  onPhaseVisualComplete: (completedPhase: TransitionPhase) => void;
}

export function DoorTransitionLayer({
  phase,
  direction,
  activeDoor,
  sourceRect,
  initialLeafAngle,
  reducedMotion,
  onPhaseVisualComplete,
}: DoorTransitionLayerProps) {
  if (phase === "idle" || !activeDoor || reducedMotion) {
    return (
      <div
        data-transition-root="true"
        data-transition-phase={phase}
        aria-hidden="true"
      />
    );
  }

  const originX = sourceRect ? sourceRect.left + sourceRect.width * 0.5 : 0;
  const originY = sourceRect ? sourceRect.top + sourceRect.height * 0.48 : 0;

  const cameraStyle: CSSProperties = sourceRect
    ? { transformOrigin: `${originX}px ${originY}px` }
    : {};

  const doorCloneStyle = (
    sourceRect
      ? {
          left: `${sourceRect.left}px`,
          top: `${sourceRect.top}px`,
          width: `${sourceRect.width}px`,
          height: `${sourceRect.height}px`,
          "--door-color": activeDoor.color,
          "--door-color-dark": activeDoor.colorDark,
          "--initial-angle": `${initialLeafAngle}deg`,
        }
      : {}
  ) as CSSProperties;

  return (
    <div
      className={styles.transitionRoot}
      data-transition-root="true"
      data-transition-phase={phase}
      data-transition-direction={direction}
      data-transition-door={activeDoor.id}
      aria-hidden="true"
    >
      <div className={styles.backdropDim} />

      {sourceRect ? (
        <div className={styles.cameraStage} style={cameraStyle} data-transition-camera="true">
          <div className={styles.doorClone} style={doorCloneStyle}>
            <div className={styles.casingClone}>
              <span className={styles.plinthLeft} />
              <span className={styles.plinthRight} />
              <div className={styles.recessClone}>
                <div className={styles.interiorLight} data-transition-light="true" />
                <div
                  className={styles.leafClone}
                  data-transition-leaf="true"
                  onTransitionEnd={(e) => {
                    if (
                      e.target === e.currentTarget &&
                      e.propertyName === "transform" &&
                      phase === "door-opening"
                    ) {
                      onPhaseVisualComplete("door-opening");
                    }
                  }}
                >
                  <div className={styles.leafFront}>
                    <div className={styles.flutes} />
                    <div className={styles.innerArchBevel} />
                    <div className={styles.plaque}>
                      <span className={styles.plaqueText}>{activeDoor.plaqueTitle}</span>
                    </div>
                  </div>
                  <div className={styles.leafRear} />
                  <div className={styles.hardwareClone}>
                    <div className={styles.leverAssembly}>
                      <span className={styles.rosette} />
                      <span
                        className={styles.leverPivot}
                        data-transition-lever="true"
                        onTransitionEnd={(e) => {
                          if (
                            e.target === e.currentTarget &&
                            e.propertyName === "transform" &&
                            phase === "handle-turn"
                          ) {
                            onPhaseVisualComplete("handle-turn");
                          }
                        }}
                      >
                        <span className={styles.leverGrip} />
                      </span>
                    </div>
                    <div className={styles.escutcheon}>
                      <span className={styles.keyhole} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div
        className={styles.colourFlood}
        style={{ backgroundColor: activeDoor.color }}
        data-transition-flood="true"
        onTransitionEnd={(e) => {
          if (
            e.target === e.currentTarget &&
            e.propertyName === "opacity" &&
            (phase === "approaching" ||
              phase === "revealing" ||
              phase === "return-covering" ||
              phase === "return-revealing")
          ) {
            onPhaseVisualComplete(phase);
          }
        }}
      />
    </div>
  );
}

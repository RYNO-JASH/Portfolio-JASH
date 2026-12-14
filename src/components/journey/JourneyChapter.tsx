import type { PublicThematicChapter } from "@/data/timeline";
import styles from "./JourneyTimeline.module.css";

interface JourneyChapterProps {
  chapter: PublicThematicChapter;
  isActive: boolean;
  setChapterRef: (el: HTMLElement | null) => void;
}

export function JourneyChapter({
  chapter,
  isActive,
  setChapterRef,
}: JourneyChapterProps) {
  return (
    <article
      ref={setChapterRef}
      className={styles.chapter}
      data-journey-chapter={chapter.chapterNumber}
      data-chapter-active={isActive ? "true" : "false"}
      aria-labelledby={`${chapter.id}-title`}
    >
      <span className={styles.chapterDot} aria-hidden="true" />
      <p className={`mono ${styles.chapterKicker}`}>{chapter.kicker}</p>
      <h3 id={`${chapter.id}-title`} className={styles.chapterTitle}>
        {chapter.title}
      </h3>
      <p className={styles.chapterContext}>{chapter.contextLabel}</p>
      <ul className={styles.chapterPoints}>
        {chapter.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </article>
  );
}

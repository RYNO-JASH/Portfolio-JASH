import type { RoomExperienceNote as RoomExperienceNoteData } from "@/data/rooms";
import styles from "./DisciplineRoom.module.css";

interface RoomExperienceNoteProps {
  heading: string;
  notes: readonly RoomExperienceNoteData[];
}

export function RoomExperienceNote({ heading, notes }: RoomExperienceNoteProps) {
  return (
    <section className={styles.section} aria-labelledby="experience-heading">
      <div className={styles.sectionHeader}>
        <span className={`mono ${styles.sectionKicker}`}>CONTEXTUAL NOTES</span>
        <h2 id="experience-heading" className={styles.sectionTitle}>
          {heading}
        </h2>
      </div>

      <div className={styles.notesGrid}>
        {notes.map((note) => {
          const activityItems =
            note.recordedActivities ?? note.implementedDetails ?? [];

          return (
            <article key={note.name} className={styles.noteCard}>
              <div className={styles.noteHeader}>
                <h3 className={styles.noteTitle}>{note.name}</h3>
                <span className={`mono ${styles.stageBadge}`}>{note.stageLabel}</span>
              </div>
              <p className={styles.noteSummary}>{note.summary}</p>
              {activityItems.length > 0 && (
                <ul className={styles.noteList}>
                  {activityItems.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
              {note.plannedOrConceptual && note.plannedOrConceptual.length > 0 && (
                <div className={styles.plannedBlock}>
                  <span className={`mono ${styles.plannedLabel}`}>
                    Planned / Conceptual Scope
                  </span>
                  <ul className={styles.noteList}>
                    {note.plannedOrConceptual.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
              {note.disclaimer && (
                <p className={styles.noteDisclaimer}>{note.disclaimer}</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

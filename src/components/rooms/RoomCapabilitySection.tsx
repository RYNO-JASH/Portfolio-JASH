import type { RoomCapability } from "@/data/rooms";
import styles from "./DisciplineRoom.module.css";

interface RoomCapabilitySectionProps {
  intro: string;
  capabilities: readonly RoomCapability[];
}

export function RoomCapabilitySection({
  intro,
  capabilities,
}: RoomCapabilitySectionProps) {
  return (
    <section className={styles.section} aria-labelledby="capabilities-heading">
      <div className={styles.sectionHeader}>
        <span className={`mono ${styles.sectionKicker}`}>CAPABILITIES</span>
        <h2 id="capabilities-heading" className={styles.sectionTitle}>
          Technical Focus Areas
        </h2>
        <p className={styles.sectionIntro}>{intro}</p>
      </div>

      <div className={styles.capabilityList}>
        {capabilities.map((cap) => (
          <article key={cap.id} className={styles.capabilityItem}>
            <div className={styles.capabilityMeta}>
              <span className={`mono ${styles.capabilityCode}`}>{cap.code}</span>
              {cap.projectContext && (
                <span className={`mono ${styles.contextPill}`}>
                  Context: {cap.projectContext}
                </span>
              )}
            </div>
            <div className={styles.capabilityBody}>
              <h3 className={styles.capabilityTitle}>{cap.title}</h3>
              <p className={styles.capabilityCopy}>{cap.whatItInvolves}</p>
              <p className={styles.capabilityApproach}>{cap.approach}</p>
              <div className={styles.tagRow}>
                {cap.technologies.map((tech) => (
                  <span key={tech} className={`mono ${styles.techTag}`}>
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

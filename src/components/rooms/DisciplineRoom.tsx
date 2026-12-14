import { getDoorBySlug } from "@/data/doors";
import type { RoomSpecification } from "@/data/rooms";
import { BackToDoors } from "@/components/transitions/BackToDoors";
import { RoomVisual } from "./RoomVisual";
import { RoomCapabilitySection } from "./RoomCapabilitySection";
import { RoomExperienceNote } from "./RoomExperienceNote";
import { RoomExitNavigation } from "./RoomExitNavigation";
import styles from "./DisciplineRoom.module.css";

interface DisciplineRoomProps {
  spec: RoomSpecification;
}

export function DisciplineRoom({ spec }: DisciplineRoomProps) {
  const { door } = spec;
  const nextDoor = getDoorBySlug(spec.nextDisciplineSlug);

  return (
    <div className={styles.room} data-room-slug={door.id}>
      <main className={`shell ${styles.main}`}>
        <div className={styles.topBar}>
          <BackToDoors doorSlug={door.id} className={styles.backLink} />
          <span className={`mono ${styles.studioLabel}`}>{spec.studioName}</span>
        </div>

        <header
          className={styles.heroBanner}
          style={{ backgroundColor: door.color }}
          data-room-banner="true"
        >
          <div className={styles.heroCopy}>
            <span className={`mono ${styles.bannerMeta}`}>
              DOOR 0{door.order} {door.hidden ? "· FIFTH DOOR" : ""} · {door.eyebrow}
            </span>
            <h1 id="room-heading" tabIndex={-1} className={styles.title}>
              {door.title}
            </h1>
            <p className={styles.tagline}>{spec.heroTagline}</p>
            <p className={styles.editorialIntro}>{spec.editorialIntro}</p>
            <span className={`mono ${styles.scrollHint}`}>
              Scroll to explore capabilities &amp; notes
            </span>
          </div>

          <RoomVisual kind={spec.visualKind} caption={spec.visualCaption} />
        </header>

        <div className={styles.roomBody}>
          <RoomCapabilitySection
            intro={spec.capabilitiesIntro}
            capabilities={spec.capabilities}
          />

          <RoomExperienceNote
            heading={spec.experienceHeading}
            notes={spec.experienceNotes}
          />
        </div>

        <RoomExitNavigation currentSlug={door.id} nextDoor={nextDoor} />
      </main>
    </div>
  );
}

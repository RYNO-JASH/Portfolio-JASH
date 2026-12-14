import styles from "./ArchitecturalDoor.module.css";

export function DoorHardware() {
  return (
    <div className={styles.hardware} aria-hidden="true" data-door-hardware="true">
      <div className={styles.leverAssembly}>
        <span className={styles.rosette} />
        <span className={styles.leverNeck} />
        <span className={styles.leverGrip} />
      </div>
      <div className={styles.escutcheon}>
        <span className={styles.keyhole} />
      </div>
    </div>
  );
}

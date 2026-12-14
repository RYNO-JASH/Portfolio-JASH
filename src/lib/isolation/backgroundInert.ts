const activeInertOwners = new Set<string>();

function syncBackgroundInert(): void {
  if (typeof document === "undefined") return;
  const appShell = document.getElementById("app-shell") as
    | (HTMLElement & { inert: boolean })
    | null;
  if (appShell) {
    appShell.inert = activeInertOwners.size > 0;
    appShell.dataset.inertOwners = Array.from(activeInertOwners).join(",");
  }
}

export function acquireBackgroundInert(ownerId: string): void {
  if (!activeInertOwners.has(ownerId)) {
    activeInertOwners.add(ownerId);
  }
  syncBackgroundInert();
}

export function releaseBackgroundInert(ownerId: string): void {
  activeInertOwners.delete(ownerId);
  syncBackgroundInert();
}

export function hasModalInertOwner(): boolean {
  for (const owner of activeInertOwners) {
    if (owner.startsWith("dialog:")) {
      return true;
    }
  }
  return false;
}

export function hasTransitionInertOwner(): boolean {
  return activeInertOwners.has("door-transition");
}

export function getBackgroundInertOwners(): string[] {
  return Array.from(activeInertOwners);
}

"use client";

import type { MouseEvent as ReactMouseEvent } from "react";
import Link from "next/link";
import type { DisciplineSlug } from "@/data/doors";
import { isModifiedNavigationClick } from "@/lib/transitions/doorTransition";
import { useDoorTransition } from "@/providers/DoorTransitionProvider";

interface BackToDoorsProps {
  doorSlug: DisciplineSlug;
  className?: string;
}

export function BackToDoors({ doorSlug, className }: BackToDoorsProps) {
  const { startReturnToDoors } = useDoorTransition();

  const handleClick = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (isModifiedNavigationClick(event)) return;
    event.preventDefault();
    startReturnToDoors(doorSlug);
  };

  return (
    <Link
      href="/home#works"
      className={className}
      data-back-to-doors="true"
      onClick={handleClick}
    >
      ← Back to the doors
    </Link>
  );
}

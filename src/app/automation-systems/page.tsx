import type { Metadata } from "next";
import { DisciplineRoom } from "@/components/rooms/DisciplineRoom";
import { getRoomSpec } from "@/data/rooms";
import { buildRoomMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRoomMetadata("automation-systems");

export default function AutomationSystemsPage() {
  return <DisciplineRoom spec={getRoomSpec("automation-systems")} />;
}

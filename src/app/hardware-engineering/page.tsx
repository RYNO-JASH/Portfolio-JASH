import type { Metadata } from "next";
import { DisciplineRoom } from "@/components/rooms/DisciplineRoom";
import { getRoomSpec } from "@/data/rooms";
import { buildRoomMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRoomMetadata("hardware-engineering");

export default function HardwareEngineeringPage() {
  return <DisciplineRoom spec={getRoomSpec("hardware-engineering")} />;
}

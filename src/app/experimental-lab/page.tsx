import type { Metadata } from "next";
import { DisciplineRoom } from "@/components/rooms/DisciplineRoom";
import { getRoomSpec } from "@/data/rooms";
import { buildRoomMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRoomMetadata("experimental-lab");

export default function ExperimentalLabPage() {
  return <DisciplineRoom spec={getRoomSpec("experimental-lab")} />;
}

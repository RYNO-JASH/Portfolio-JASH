import type { Metadata } from "next";
import { DisciplineRoom } from "@/components/rooms/DisciplineRoom";
import { getRoomSpec } from "@/data/rooms";
import { buildRoomMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRoomMetadata("full-stack");

export default function FullStackPage() {
  return <DisciplineRoom spec={getRoomSpec("full-stack")} />;
}

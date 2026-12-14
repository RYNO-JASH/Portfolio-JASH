import type { Metadata } from "next";
import { DisciplineRoom } from "@/components/rooms/DisciplineRoom";
import { getRoomSpec } from "@/data/rooms";
import { buildRoomMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRoomMetadata("ai-ml");

export default function AiMlPage() {
  return <DisciplineRoom spec={getRoomSpec("ai-ml")} />;
}

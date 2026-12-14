import { redirect } from "next/navigation";

export default function JourneyRedirectPage() {
  redirect("/home#about");
}

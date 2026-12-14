import { redirect } from "next/navigation";

export default function DoorsRedirectPage() {
  redirect("/home#works");
}

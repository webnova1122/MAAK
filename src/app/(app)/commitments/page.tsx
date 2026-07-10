import { redirect } from "next/navigation";

/** commitments live inside Goals now — protect stale tabs/links */
export default function Commitments() {
  redirect("/goals");
}

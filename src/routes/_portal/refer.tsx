import { createFileRoute, redirect } from "@tanstack/react-router";
import { REFER_URL } from "@/config/links";

// The referral form now lives on yavr.io. This route only catches old links.
export const Route = createFileRoute("/_portal/refer")({
  head: () => ({ meta: [{ title: "Refer a customer | Yavrio Partner Portal" }, { name: "description", content: "Refer a customer on the Yavrio site." }] }),
  beforeLoad: () => { throw redirect({ href: REFER_URL }); },
  component: ReferFallback,
});

function ReferFallback() {
  return (
    <p className="text-sm text-muted-foreground">
      Opening the Statement of Requirements.{" "}
      <a className="font-semibold text-primary hover:underline" href={REFER_URL} target="_blank" rel="noreferrer">Open it now</a>
    </p>
  );
}

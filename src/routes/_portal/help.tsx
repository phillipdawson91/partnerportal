import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Mail, Phone } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ListSkeleton, PageHeader, Panel } from "@/components/portal/states";
import { usePortal } from "@/components/portal/usePortal";
import { q } from "@/services/queries";

export const Route = createFileRoute("/_portal/help")({
  head: () => ({ meta: [{ title: "Help | Yavrio Partner Portal" }, { name: "description", content: "Answers to common partner questions and who to contact." }] }),
  component: Help,
});

const FAQ: [string, string][] = [
  ["How do I refer a customer?", "Use Refer a customer in the menu. It opens our Statement of Requirements on the Yavrio site. We check that nobody else is already talking to them. Your partner manager is told straight away and we contact the customer within one business day."],
  ["When do I get paid?", "Commission is paid on what Yavrio collects from the customer, for as long as they stay. Billing starts from the customer's first live bank connection. You can see each payment under Earnings, Statements."],
  ["What is the difference between Open Banking and an Enhanced Treasury Connection?", "Open Banking connects quickly using the bank's standard service. An Enhanced Treasury Connection links directly to the bank's corporate service and gives richer data. It can take up to three months, and the bank sets the timing."],
  ["How long does onboarding take?", "Customers already live on Dynamics are often up and running within a few weeks. New Dynamics builds take longer. Enhanced Treasury Connections can take up to three months."],
  ["Who do I contact?", "Your partner manager. Their details are below, or use Message us at the bottom of any page."],
];

function Help() {
  const { partnerId } = usePortal();
  const p = useQuery({ ...q.partner(partnerId ?? ""), enabled: !!partnerId });
  return (
    <>
      <PageHeader title="Help" />
      <div className="grid gap-5 md:grid-cols-3">
        <Panel title="Common questions" className="md:col-span-2">
          <Accordion type="single" collapsible>
            {FAQ.map(([qn, a]) => (
              <AccordionItem key={qn} value={qn}><AccordionTrigger className="text-left">{qn}</AccordionTrigger><AccordionContent>{a}</AccordionContent></AccordionItem>
            ))}
          </Accordion>
        </Panel>
        <Panel title="Your partner manager">
          {!partnerId ? <p className="text-sm text-muted-foreground">Choose a partner in Admin to see their manager.</p>
            : p.isLoading ? <ListSkeleton rows={2} /> : p.data ? (
              <>
                <p className="font-semibold">{p.data.manager.name}</p>
                <a href={`mailto:${p.data.manager.email}`} className="mt-1 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><Mail className="h-3.5 w-3.5" aria-hidden />{p.data.manager.email}</a>
                <Button asChild className="mt-4 w-full"><a href={p.data.manager.bookingUrl} target="_blank" rel="noreferrer"><Phone className="h-4 w-4" aria-hidden />Book a call</a></Button>
              </>
            ) : <p className="text-sm text-muted-foreground">Contact details are not available right now.</p>}
        </Panel>
      </div>
    </>
  );
}

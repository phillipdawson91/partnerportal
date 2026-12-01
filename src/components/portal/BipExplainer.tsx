import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { BipIcon } from "./Bips";

export function BipExplainer() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <HelpCircle className="h-4 w-4" aria-hidden />
          What’s a Bip?
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BipIcon className="h-6 w-6" />
            What’s a Bip?
          </DialogTitle>
          <DialogDescription>Bips are the reward points you collect in the Yavrio partner programme.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-accent p-4">
            <p className="font-semibold">The name comes from a basis point.</p>
            <p className="mt-1 text-muted-foreground">
              A basis point is 0.01%, or one hundredth of a percentage point. You might see basis points used in pricing for international payments and collections.
            </p>
          </div>
          <p>
            In this portal, Bips are reward points, not money or a payment rate. Complete missions to fill your jar, then redeem your Bips for Bip Rewards.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

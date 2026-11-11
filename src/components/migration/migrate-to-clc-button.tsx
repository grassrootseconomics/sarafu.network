import { ArrowUpRight } from "lucide-react";
import { Button } from "~/components/ui/button";

/** Opens a prefilled Cosmo-Local Credit page in a new tab. */
export function MigrateToClcButton({
  href,
  label = "Migrate to CLC",
  size,
}: {
  href: string;
  label?: string;
  size?: "sm" | "default";
}) {
  return (
    <Button asChild variant="outline" size={size}>
      <a href={href} target="_blank" rel="noopener noreferrer">
        <ArrowUpRight className="mr-2 h-4 w-4" />
        {label}
      </a>
    </Button>
  );
}

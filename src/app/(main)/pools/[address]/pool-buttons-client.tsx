// Client Components
"use client";

import { PiggyBank } from "lucide-react";
import { ConnectButton } from "~/components/buttons/connect-button";
import { MigrateToClcButton } from "~/components/migration/migrate-to-clc-button";
import { DonateToPoolButton } from "~/components/pools/forms/donate-form";
import { PoolFeesDialog } from "~/components/pools/forms/fees-form";
import { SwapDialog } from "~/components/pools/forms/swap-form";
import { WithdrawDialog } from "~/components/pools/forms/withdraw-form";
import { type SwapPool } from "~/components/pools/types";
import { Button } from "~/components/ui/button";
import { useAuth } from "~/hooks/use-auth";
import { useIsContractOwner } from "~/hooks/use-is-owner";
import { clcPoolMigrationHref } from "~/lib/clc-migration";
import { type RouterOutputs } from "~/lib/trpc";

export function PoolButtons({
  pool,
  metadata,
}: {
  pool: SwapPool;
  metadata?: RouterOutputs["pool"]["get"];
}) {
  const auth = useAuth();
  const isOwner = useIsContractOwner(pool.address);

  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {auth?.account ? (
        <>
          <SwapDialog pool={pool} />
          {pool && <DonateToPoolButton pool={pool} />}
          {isOwner && pool && <PoolFeesDialog pool={pool} />}
          {isOwner && pool && (
            <WithdrawDialog
              pool={pool}
              button={
                <Button variant="outline">
                  <PiggyBank className="mr-2 h-5 w-5" />
                  Withdraw Fees
                </Button>
              }
            />
          )}
          {isOwner && pool && (
            <MigrateToClcButton
              href={clcPoolMigrationHref({
                name: metadata?.pool_name ?? pool.name,
                description: metadata?.swap_pool_description,
                unitOfAccount: metadata?.unit_of_account,
                tags: metadata?.tags,
                feePercentage: pool.feePercentage,
                imageUrl: metadata?.banner_url,
              })}
            />
          )}
        </>
      ) : (
        <>
          <ConnectButton />
          {pool && <DonateToPoolButton pool={pool} />}
        </>
      )}
    </div>
  );
}

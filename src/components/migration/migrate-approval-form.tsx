"use client";

import { ArrowUpRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { isAddress } from "viem";
import { type SwapPoolVoucher } from "~/components/pools/types";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { clcApproveMigrationHref } from "~/lib/clc-migration";

/** The steward's CLC pool, remembered per Sarafu pool so it is typed once. */
const storageKey = (sarafuPool: string) => `clc-migration:pool:${sarafuPool}`;

function readStoredPool(sarafuPool: string): string {
  try {
    return window.localStorage.getItem(storageKey(sarafuPool)) ?? "";
  } catch {
    return "";
  }
}

/**
 * Sarafu addresses are on Celo and CLC's are on Gnosis, so the steward names
 * the migrated pool and voucher; the rate and credit limit come from Sarafu.
 */
export function MigrateApprovalForm({
  sarafuPoolAddress,
  voucher,
  onDone,
}: {
  sarafuPoolAddress: `0x${string}`;
  voucher: SwapPoolVoucher;
  onDone: () => void;
}) {
  const [clcPool, setClcPool] = useState(() => readStoredPool(sarafuPoolAddress));
  const [clcVoucher, setClcVoucher] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const poolValid = isAddress(clcPool.trim(), { strict: false });
  const voucherValid = isAddress(clcVoucher.trim(), { strict: false });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (!poolValid || !voucherValid) return;

    const pool = clcPool.trim() as `0x${string}`;
    try {
      window.localStorage.setItem(storageKey(sarafuPoolAddress), pool);
    } catch {
      // Remembering the pool is a convenience only.
    }
    window.open(
      clcApproveMigrationHref({
        clcPoolAddress: pool,
        clcVoucherAddress: clcVoucher.trim() as `0x${string}`,
        priceIndex: voucher.priceIndex,
        limitRaw: voucher.limitOf?.value,
        decimals: voucher.decimals,
      }),
      "_blank",
      "noopener,noreferrer"
    );
    onDone();
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <p className="text-sm text-muted-foreground">
        Opens the approve form on Cosmo-Local Credit with {voucher.symbol ?? "this voucher"}
        &apos;s rate and credit limit from this pool.
      </p>
      <div className="space-y-2">
        <Label htmlFor="clc-pool-address">Your pool address on Cosmo-Local Credit</Label>
        <Input
          id="clc-pool-address"
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
          value={clcPool}
          onChange={(event) => setClcPool(event.target.value)}
        />
        {submitted && !poolValid && (
          <p className="text-sm text-destructive">Enter a valid pool address.</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="clc-voucher-address">
          {voucher.symbol ?? "Voucher"} address on Cosmo-Local Credit
        </Label>
        <Input
          id="clc-voucher-address"
          placeholder="0x…"
          autoComplete="off"
          spellCheck={false}
          value={clcVoucher}
          onChange={(event) => setClcVoucher(event.target.value)}
        />
        {submitted && !voucherValid && (
          <p className="text-sm text-destructive">Enter a valid voucher address.</p>
        )}
      </div>
      <Button type="submit" className="w-full">
        <ArrowUpRight className="mr-2 h-4 w-4" />
        Approve on Cosmo-Local Credit
      </Button>
    </form>
  );
}

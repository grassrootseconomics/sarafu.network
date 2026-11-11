import {
  ArchiveIcon,
  CornerDownLeft,
  PlusIcon,
  SendIcon,
  UserIcon,
  WalletIcon,
} from "lucide-react";
import { useAccount, useWalletClient } from "wagmi";
import { useIsWriter } from "~/hooks/use-is-writer";
import { cn } from "~/lib/utils";
import { SendDialog } from "../dialogs/send-dialog";

import { toast } from "sonner";
import { useMounted } from "~/hooks/use-mounted";
import { useIsContractOwner } from "~/hooks/use-is-owner";
import { clcVoucherMigrationHref } from "~/lib/clc-migration";
import { type RouterOutputs } from "~/lib/trpc";
import { VoucherType } from "~/server/enums";
import ChangeSinkAddressDialog from "../dialogs/change-sink-dialog";
import MintToDialog from "../dialogs/mint-to-dialog";
import { TransferOwnershipDialog } from "../dialogs/transfer-ownership-dialog";
import { MigrateToClcButton } from "../migration/migrate-to-clc-button";
import { useVoucherDetails } from "../pools/hooks";
import { Button } from "../ui/button";

interface ManageVoucherFunctionsProps {
  className?: string;
  voucher_address: string;
}
interface BasicVoucherFunctionsProps {
  className?: string;
  voucher_address: string;
  voucher?: RouterOutputs["voucher"]["byAddress"];
}
export function ManageVoucherFunctions({
  className,
  voucher_address,
}: ManageVoucherFunctionsProps) {
  const mounted = useMounted();
  const isWriter = useIsWriter(voucher_address);
  const isOwner = useIsContractOwner(voucher_address);
  if (!mounted) {
    return (
      <div className={cn(className, "flex m-1 gap-2 flex-wrap")}>
        <Button variant="outline" disabled>
          <SendIcon className="mr-2 stroke-slate-700 h-3" />
          Send
        </Button>
      </div>
    );
  }
  return (
    <div className={cn(className, "flex m-1 gap-2 flex-wrap")}>
      <SendDialog
        voucherAddress={voucher_address as `0x${string}`}
        button={
          <Button variant={"outline"}>
            <SendIcon className="mr-2 stroke-slate-700 h-3" />
            Send
          </Button>
        }
      />
      {(isWriter || isOwner) && (
        <ChangeSinkAddressDialog
          voucher_address={voucher_address as `0x${string}`}
          button={
            <Button variant={"outline"}>
              <ArchiveIcon className="mr-2 stroke-slate-700 h-3" />
              Change Fund
            </Button>
          }
        />
      )}
      {isOwner && (
        <TransferOwnershipDialog
          voucher_address={voucher_address as `0x${string}`}
          button={
            <Button variant={"outline"}>
              <UserIcon className="mr-2 stroke-slate-700 h-3" />
              Transfer Ownership
            </Button>
          }
        />
      )}
    </div>
  );
}

export function BasicVoucherFunctions({
  className,
  voucher_address,
  voucher,
}: BasicVoucherFunctionsProps) {
  const account = useAccount();
  const mounted = useMounted();
  const wallet = useWalletClient();
  const isWriter = useIsWriter(voucher_address);
  const isOwner = useIsContractOwner(voucher_address);
  const { data: details } = useVoucherDetails(voucher_address as `0x${string}`);
  function watchVoucher() {
    if (details?.symbol && details?.decimals) {
      wallet.data
        ?.watchAsset({
          type: "ERC20",
          options: {
            address: voucher_address,
            symbol: details.symbol,
            decimals: details.decimals,
            image:
              voucher?.icon_url ||
              "https://sarafu.network/android-chrome-512x512.png",
          },
        })
        .then((done) => {
          if (done) {
            toast.success("Voucher Watched");
          } else {
            toast.error("Sorry, something went wrong.");
          }
        })
        .catch((error) => {
          toast.error("Sorry, something went wrong.");
          console.error(error);
        });
    }
  }
  if (!mounted) {
    return (
      <div className={cn(className, "flex m-1 gap-2 flex-wrap")}>
        <Button variant="outline" disabled>
          <SendIcon className="mr-2 stroke-slate-700 h-3" />
          Send
        </Button>
      </div>
    );
  }
  const redemptionAddress = voucher?.redemption_address as
    | `0x${string}`
    | undefined;

  return (
    <div className={cn(className, "flex m-1 gap-2 flex-wrap")}>
      <SendDialog
        voucherAddress={voucher_address as `0x${string}`}
        ownerAddress={redemptionAddress}
        button={
          <Button variant={"outline"}>
            <SendIcon className="mr-2 stroke-slate-700 h-3" />
            Send
          </Button>
        }
      />
      {redemptionAddress && (
        <SendDialog
          voucherAddress={voucher_address as `0x${string}`}
          ownerAddress={redemptionAddress}
          redeemMode={true}
          button={
            <Button variant={"default"}>
              <CornerDownLeft className="mr-2 h-4 w-4" />
              Redeem
            </Button>
          }
        />
      )}
      {(isWriter || isOwner) && (
        <MintToDialog
          voucher_address={voucher_address as `0x${string}`}
          button={
            <Button variant={"outline"}>
              <PlusIcon className="mr-2 stroke-slate-700 h-3" />
              Mint
            </Button>
          }
        />
      )}
      {(isWriter || isOwner) &&
        voucher?.voucher_type === VoucherType.DEMURRAGE && (
          <ChangeSinkAddressDialog
            voucher_address={voucher_address as `0x${string}`}
            button={
              <Button variant={"outline"}>
                <ArchiveIcon className="mr-2 stroke-slate-700 h-3" />
                Change Fund
              </Button>
            }
          />
        )}
      {isOwner && (
        <TransferOwnershipDialog
          voucher_address={voucher_address as `0x${string}`}
          button={
            <Button variant={"outline"}>
              <UserIcon className="mr-2 stroke-slate-700 h-3" />
              Transfer Owner
            </Button>
          }
        />
      )}
      {isOwner && voucher && (
        <MigrateToClcButton
          href={clcVoucherMigrationHref({
            name: voucher.voucher_name,
            symbol: voucher.symbol,
            description: voucher.voucher_description,
            price: voucher.voucher_value,
            unitOfAccount: voucher.voucher_uoa,
            website: voucher.voucher_website,
            iconUrl: voucher.icon_url,
          })}
        />
      )}
      {account?.connector?.id &&
        ["io.metamask"].includes(account?.connector?.id) && (
          <Button variant={"outline"} onClick={watchVoucher}>
            <WalletIcon className="mr-2 h-4 stroke-slate-700" /> Add to Wallet
          </Button>
        )}
    </div>
  );
}

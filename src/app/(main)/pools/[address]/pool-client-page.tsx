"use client";

import { PhoneIcon, TagIcon } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import { getAddress } from "viem";
import Link from "next/link";
import Address from "~/components/address";
import { EditableImageOverlay } from "~/components/editable-image-overlay";
import { ContentContainer } from "~/components/layout/content-container";
import { useSwapPool } from "~/components/pools/hooks";
import { type SwapPool } from "~/components/pools/types";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import { useAuth } from "~/hooks/use-auth";
import { useIsContractOwner } from "~/hooks/use-is-owner";
import { type RouterOutputs, trpc } from "~/lib/trpc";
import { celoscanUrl } from "~/utils/celo";
import { formatPhoneInternational } from "~/utils/phone-number";
import { hasPermission } from "~/utils/permissions";
import { PoolButtons } from "./pool-buttons-client";
import { PoolTabs } from "./pool-tabs";

type PoolMetadata = RouterOutputs["pool"]["get"];

export function PoolClientPage({
  address,
  initialPool,
  initialMetadata,
}: {
  address: `0x${string}`;
  initialPool?: SwapPool;
  initialMetadata?: PoolMetadata;
}) {
  const pool_address = getAddress(address);
  const { data: pool, isError: isPoolError, isLoading: isPoolLoading } =
    useSwapPool(pool_address, initialPool);
  const { data: metadata, isLoading: isMetadataLoading } =
    trpc.pool.get.useQuery(pool_address, {
      initialData: initialMetadata,
    });

  const isOwner = useIsContractOwner(pool_address);
  const auth = useAuth();
  const utils = trpc.useUtils();
  const updatePool = trpc.pool.update.useMutation();

  const canEdit = hasPermission(auth?.user, isOwner, "Pools", "UPDATE");

  if (isPoolError || (!isPoolLoading && !pool)) {
    return (
      <ContentContainer title="Pool Not Found" className="bg-transparent">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Pool Not Found</h1>
          <p className="text-gray-500 mb-6">
            The address <code className="text-sm bg-gray-100 px-2 py-1 rounded">{pool_address}</code> is not a valid swap pool.
          </p>
          <Link href="/pools" className="text-primary underline underline-offset-4 hover:text-primary/80">
            Browse all pools
          </Link>
        </div>
      </ContentContainer>
    );
  }

  const handleBannerSave = async (url: string) => {
    try {
      await updatePool.mutateAsync({
        pool_address: pool_address,
        banner_url: url,
      });
      if (metadata) {
        utils.pool.get.setData(pool_address, (old) =>
          old ? { ...old, banner_url: url } : old
        );
      } else {
        await utils.pool.get.invalidate(pool_address);
      }
      toast.success("Banner updated");
    } catch (error) {
      console.error(error);
      toast.error("Failed to update banner");
    }
  };

  return (
    <ContentContainer title={metadata?.pool_name ?? pool?.name ?? ""} className="bg-transparent">
      {/* Modern Hero Section */}
      <EditableImageOverlay
        canEdit={canEdit}
        folder="pools"
        aspectRatio={16 / 9}
        onImageSaved={handleBannerSave}
        isSaving={updatePool.isPending}
        overlayPosition="top-right"
        className="overflow-hidden rounded-2xl shadow-2xl"
      >
        {/* Banner Background */}
        {metadata?.banner_url ? (
          <div className="absolute inset-0">
            <Image
              src={metadata.banner_url}
              alt="Pool banner"
              fill
              className="object-cover"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/30" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary to-accent">
            {/* Animated Background Circles */}
            <div className="absolute inset-0 overflow-hidden">
              {/* Large floating circles */}
              <div className="absolute -top-24 -left-24 w-96 h-96 bg-white/5 rounded-full blur-2xl animate-pulse" />
              <div
                className="absolute top-1/3 -right-32 w-80 h-80 bg-indigo-300/10 rounded-full blur-3xl animate-bounce"
                style={{ animationDuration: "6s" }}
              />
              <div
                className="absolute -bottom-16 left-1/4 w-64 h-64 bg-blue-300/8 rounded-full blur-xl animate-pulse"
                style={{ animationDelay: "2s" }}
              />

              {/* Medium floating circles */}
              <div
                className="absolute top-1/4 left-1/3 w-32 h-32 bg-white/6 rounded-full blur-lg animate-bounce"
                style={{ animationDuration: "8s", animationDelay: "1s" }}
              />
              <div
                className="absolute top-2/3 right-1/4 w-24 h-24 bg-indigo-200/12 rounded-full blur-md animate-pulse"
                style={{ animationDelay: "3s" }}
              />
              <div
                className="absolute bottom-1/4 left-1/2 w-20 h-20 bg-blue-200/8 rounded-full blur-xs animate-bounce"
                style={{ animationDuration: "7s", animationDelay: "4s" }}
              />

              {/* Small accent circles */}
              <div
                className="absolute top-1/2 left-1/6 w-16 h-16 bg-white/4 rounded-full blur-xs animate-pulse"
                style={{ animationDelay: "5s" }}
              />
              <div
                className="absolute top-3/4 right-1/3 w-12 h-12 bg-indigo-100/10 rounded-full blur-xs animate-bounce"
                style={{ animationDuration: "9s" }}
              />
              <div
                className="absolute top-1/6 right-1/2 w-8 h-8 bg-blue-100/6 rounded-full animate-pulse"
                style={{ animationDelay: "6s" }}
              />
            </div>
          </div>
        )}

        {/* Content Overlay */}
        <div className="relative z-10 px-6 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-16">
          <div className="max-w-4xl">
            <div className="space-y-6">
              {/* Pool Name */}
              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                  {metadata?.pool_name ?? pool?.name}
                </h1>
                <div className="flex items-center gap-3 bg-white/10 backdrop-blur-xs rounded-lg px-4 py-2 w-fit border border-white/20">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-white/80 uppercase tracking-wide">
                      Pool Address
                    </span>
                  </div>
                  <div className="h-4 w-px bg-white/30"></div>
                  <Address
                    address={pool_address}
                    truncate={true}
                    href={`${celoscanUrl.address(pool_address)}#asset-tokens`}
                    className="text-white font-mono text-sm hover:text-green-200 transition-colors underline-offset-4 hover:underline"
                  />
                </div>
              </div>
              {/* Tags */}
              {isMetadataLoading ? (
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-5 bg-white/20 rounded" />
                  <Skeleton className="h-6 w-16 bg-white/20 rounded-full" />
                  <Skeleton className="h-6 w-20 bg-white/20 rounded-full" />
                </div>
              ) : metadata?.tags && metadata.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  <TagIcon className="h-5 w-5 text-white/80" />
                  <div className="flex flex-wrap gap-2">
                    {metadata.tags.map((tag, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="bg-white/20 text-white border-white/20 hover:bg-white/30 transition-colors"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Description */}
              {isMetadataLoading ? (
                <div className="space-y-2 max-w-2xl">
                  <Skeleton className="h-5 w-full bg-white/20" />
                  <Skeleton className="h-5 w-3/4 bg-white/20" />
                </div>
              ) : metadata?.swap_pool_description ? (
                <p className="text-lg sm:text-xl text-white/90 max-w-2xl leading-relaxed">
                  {metadata.swap_pool_description}
                </p>
              ) : null}

              {/* Contact Phone */}
              {metadata?.phone_number ? (
                <a
                  href={`tel:${metadata.phone_number}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm text-white/90 bg-white/10 rounded-md hover:bg-white/20 transition-colors w-fit"
                >
                  <PhoneIcon className="h-3.5 w-3.5" />
                  {formatPhoneInternational(metadata.phone_number)}
                </a>
              ) : null}

              {/* Action Buttons */}
              <div className="pt-2 ">{pool && <PoolButtons pool={pool} metadata={metadata} />}</div>
            </div>
          </div>
        </div>

        {/* Decorative Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-white/10 to-transparent rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-white/5 to-transparent rounded-full blur-2xl" />
      </EditableImageOverlay>

      {/* Modern Tabs Section */}
      <div className="mt-12">
        {!isMetadataLoading && pool ? (
          <PoolTabs pool={pool} isOwner={isOwner} metadata={metadata ?? null} />
        ) : (
          <div className="space-y-8">
            <div className="border-b border-gray-200 bg-white rounded-2xl overflow-hidden">
              <div className="hidden md:flex gap-2 p-1">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-24 rounded-md" />
                ))}
              </div>
              <div className="md:hidden p-2">
                <Skeleton className="h-14 w-full rounded-md" />
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-48 rounded-lg" />
              ))}
            </div>
          </div>
        )}
      </div>
    </ContentContainer>
  );
}

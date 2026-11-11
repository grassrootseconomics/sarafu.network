import { formatUnits, getAddress } from "viem";

/** Migrations land on production Cosmo-Local Credit. */
export const CLC_ORIGIN = "https://cosmolocal.credit";

/** CLC ignores a prefill link longer than this, measured on path and query. */
const CLC_PREFILL_MAX_BYTES = 4096;
const CLC_TEXT_MAX = 500;
const CLC_NAME_MAX = 80;
const CLC_TAGS_MAX = 12;
/** CLC's rate and credit limit take at most six decimals. */
const CLC_UNIT_DECIMALS = 6;

type Field = string | readonly string[] | null | undefined;

/**
 * CLC's router JSON-parses every query value, so text that would parse as a
 * number, boolean or null is sent JSON-quoted to arrive as the same string.
 */
function quoted(value: string): string {
  try {
    JSON.parse(value);
    return JSON.stringify(value);
  } catch {
    return value;
  }
}

function clean(value: Field): string | undefined {
  if (value == null) return undefined;
  const text = (typeof value === "string" ? value : value.join(",")).trim();
  return text === "" ? undefined : text;
}

function buildHref(pathname: string, fields: Record<string, Field>): string {
  const params = new URLSearchParams();
  params.set("v", "1");
  for (const [key, value] of Object.entries(fields)) {
    const text = clean(value);
    if (text !== undefined) params.set(key, quoted(text));
  }
  return `${pathname}?${params.toString()}`;
}

/**
 * Builds a CLC create link. When it would be over CLC's budget, the longest
 * optional fields are dropped one at a time, since an oversized link is
 * ignored outright.
 */
function prefillHref(pathname: string, fields: Record<string, Field>): string {
  const remaining = { ...fields };
  let href = buildHref(pathname, remaining);
  for (const key of ["description", "tags", "website", "iconSource", "imageSource"]) {
    if (new TextEncoder().encode(href).length <= CLC_PREFILL_MAX_BYTES) break;
    delete remaining[key];
    href = buildHref(pathname, remaining);
  }
  return `${CLC_ORIGIN}${href}`;
}

function truncate(value: string | null | undefined, max: number) {
  return value ? value.trim().slice(0, max).trim() : undefined;
}

/** A decimal string with at most `CLC_UNIT_DECIMALS` places, never an exponent. */
function unitValue(raw: bigint, decimals: number): string {
  const [whole = "0", fraction = ""] = formatUnits(raw, decimals).split(".");
  const kept = fraction.slice(0, CLC_UNIT_DECIMALS).replace(/0+$/, "");
  return kept ? `${whole}.${kept}` : whole;
}

export function clcVoucherMigrationHref(voucher: {
  name?: string | null;
  symbol?: string | null;
  description?: string | null;
  price?: number | string | null;
  unitOfAccount?: string | null;
  website?: string | null;
  iconUrl?: string | null;
}): string {
  return prefillHref("/vouchers/create/voucher", {
    name: truncate(voucher.name, CLC_NAME_MAX),
    symbol: voucher.symbol?.toUpperCase(),
    description: truncate(voucher.description, CLC_TEXT_MAX),
    price: voucher.price == null ? undefined : String(voucher.price),
    unitOfAccount: voucher.unitOfAccount,
    website: voucher.website,
    iconSource: voucher.iconUrl,
  });
}

export function clcPoolMigrationHref(pool: {
  name?: string | null;
  description?: string | null;
  unitOfAccount?: string | null;
  tags?: readonly string[] | null;
  feePercentage?: number | null;
  imageUrl?: string | null;
}): string {
  return prefillHref("/pools/create/pool", {
    name: truncate(pool.name, CLC_NAME_MAX),
    description: truncate(pool.description, CLC_TEXT_MAX),
    unitOfAccount: pool.unitOfAccount,
    // Sarafu pools price vouchers against each other, as CLC's relative quoter does.
    pricing: "relative",
    feePolicyDefault: pool.feePercentage == null ? undefined : String(pool.feePercentage),
    tags: pool.tags?.slice(0, CLC_TAGS_MAX),
    imageSource: pool.imageUrl,
  });
}

/**
 * Opens CLC's approve sheet on the steward's CLC pool with the voucher's
 * Sarafu rate and credit limit. Both are in the pool's unit of account, as
 * Sarafu's form shows them: the rate is `priceIndex / 10^4` and the limit is
 * the limiter's cap times that rate.
 */
export function clcApproveMigrationHref(input: {
  clcPoolAddress: `0x${string}`;
  clcVoucherAddress: `0x${string}`;
  priceIndex: bigint | undefined;
  limitRaw: bigint | undefined;
  decimals: number | undefined;
}): string {
  const params = new URLSearchParams({
    tab: "vouchers",
    tool: "approve",
    candidate: getAddress(input.clcVoucherAddress),
  });
  if (input.priceIndex !== undefined && input.priceIndex > 0n) {
    params.set("exchangeRate", quoted(unitValue(input.priceIndex, 4)));
    if (input.limitRaw !== undefined && input.decimals !== undefined) {
      params.set(
        "creditLimit",
        quoted(unitValue(input.limitRaw * input.priceIndex, input.decimals + 4))
      );
    }
  }
  return `${CLC_ORIGIN}/pools/${getAddress(input.clcPoolAddress)}?${params.toString()}`;
}

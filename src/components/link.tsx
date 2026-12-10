import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * next/link with prefetching OFF by default. On Cloudflare's free plan every background prefetch is a
 * worker request (100k/day cap): with prefetch on, one home visit cost ~20 requests, 18 of them prefetches.
 * Pages are static and small, so loading them on tap is fast enough. Pass prefetch explicitly to opt in.
 */
export function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
export default Link;

import SiteSkeleton from "@/components/site/SiteSkeleton";

/**
 * What stands in while a public page is on its way.
 *
 * Every one of them is several reads against an API that sleeps
 * between visits, so a press could otherwise leave the old page on
 * screen with nothing to say it had been heard.
 */
export default function Loading() {
  return <SiteSkeleton />;
}

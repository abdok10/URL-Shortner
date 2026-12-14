import { visitUrl } from "@/lib/db";
import { redirect } from "next/navigation";
import UrlNotFound from "@/components/UrlNotFound";

export default async function RedirectPage({
  params,
}: {
  params: Promise<{ shortCode: string }>;
}) {
  const { shortCode } = await params;
  const destination = visitUrl(shortCode);
  if (!destination) return <UrlNotFound />;
  redirect(destination);
}

"use server";

import { insertUrl } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function shortenUrl(formData: FormData) {
  const value = formData.get("url");
  if (typeof value !== "string" || value.length > 2048) return;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  insertUrl(url.href);
  revalidatePath("/");
  redirect("/");
}

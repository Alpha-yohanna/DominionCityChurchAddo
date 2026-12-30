"use server";

import { updateTag } from "next/cache";
import { failure, invalid, type ActionResult } from "@/lib/actions";
import { actorWith } from "@/lib/auth/session";
import { getRepository } from "@/lib/data";
import type { UploadedImage } from "@/lib/data/repository";
import { checkImageBytes } from "@/lib/image-validation";
import type { ResolvedMedia } from "@/lib/media/providers";
import { mediaFormSchema } from "@/lib/validation/admin";
import { findMedia, lookUpDetails, type MediaDetails } from "./link-lookup";
import { MEDIA_TAG } from "./queries";

const validId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : undefined;
};

const UNSUPPORTED =
  "This link isn't a supported video. Paste the link of one YouTube, TikTok, Instagram or Facebook video, or a direct .mp4 or .webm file.";

/** Identifies a pasted link for the form, before anything is saved. */
export async function checkMediaLinkAction(link: string): Promise<ActionResult<{ media: ResolvedMedia } & MediaDetails>> {
  if (typeof link !== "string" || link.length > 2000) return { ok: false, error: UNSUPPORTED };
  try {
    await actorWith("announcements:manage");
    const media = await findMedia(link);
    if (!media) return { ok: false, error: UNSUPPORTED };
    return { ok: true, data: { media, ...(await lookUpDetails(media)) } };
  } catch (err) {
    return failure(err);
  }
}

export async function saveMediaAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const id = str(formData, "id") || null;
  if (id !== null && !validId(id)) return { ok: false, error: "Invalid video." };

  const parsed = mediaFormSchema.safeParse(
    Object.fromEntries(Object.keys(mediaFormSchema.shape).map((k) => [k, str(formData, k)])),
  );
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;

  let image: UploadedImage | null | "remove" = null;
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = checkImageBytes(bytes);
    if (!check.ok) return { ok: false, error: check.error, fieldErrors: { image: check.error } };
    image = { contentType: check.contentType, bytes };
  } else if (str(formData, "removeImage") === "1") {
    image = "remove";
  }

  try {
    const actor = await actorWith("announcements:manage");
    // The link is always identified again here; the browser's answer is never trusted.
    const media = await findMedia(v.sourceUrl);
    if (!media) return { ok: false, error: "Check the video link.", fieldErrors: { sourceUrl: UNSUPPORTED } };
    const saved = await getRepository().saveMedia(
      actor,
      id,
      {
        title: v.title,
        description: v.description,
        sourceUrl: media.canonicalUrl,
        category: v.category,
        orientation: v.orientation,
        featured: v.featured === "1",
        onHomepage: v.onHomepage === "1",
        published: v.published === "1",
      },
      id ? image : image === "remove" ? null : image,
    );
    updateTag(MEDIA_TAG);
    return { ok: true, data: { id: saved.id }, message: saved.published ? "Video published." : "Saved. It isn't published yet." };
  } catch (err) {
    return failure(err);
  }
}

export async function setMediaPublishedAction(id: string, published: boolean): Promise<ActionResult> {
  if (!validId(id) || typeof published !== "boolean") return { ok: false, error: "Invalid request." };
  try {
    await getRepository().setMediaPublished(await actorWith("announcements:manage"), id, published);
    updateTag(MEDIA_TAG);
    return { ok: true, message: published ? "Video published." : "Video unpublished." };
  } catch (err) {
    return failure(err);
  }
}

export async function moveMediaAction(id: string, direction: "up" | "down"): Promise<ActionResult> {
  if (!validId(id) || (direction !== "up" && direction !== "down")) return { ok: false, error: "Invalid request." };
  try {
    await getRepository().moveMedia(await actorWith("announcements:manage"), id, direction);
    updateTag(MEDIA_TAG);
    return { ok: true, message: "Order updated." };
  } catch (err) {
    return failure(err);
  }
}

export async function deleteMediaAction(id: string): Promise<ActionResult> {
  if (!validId(id)) return { ok: false, error: "Invalid request." };
  try {
    await getRepository().deleteMedia(await actorWith("announcements:manage"), id);
    updateTag(MEDIA_TAG);
    return { ok: true, message: "Video deleted." };
  } catch (err) {
    return failure(err);
  }
}

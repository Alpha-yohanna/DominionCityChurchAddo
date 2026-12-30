import type { MediaItem } from "@/lib/domain/types";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";

const words = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

type Searchable = Pick<MediaItem, "title" | "description" | "category">;

/** Every word typed must start a word in the title, description or category. */
export function matchesSearch(item: Searchable, query: string): boolean {
  const wanted = words(query);
  if (wanted.length === 0) return true;
  const found = words(`${item.title} ${item.description} ${MEDIA_CATEGORY_LABELS[item.category]}`);
  return wanted.every((w) => found.some((f) => f.startsWith(w)));
}

/** What to watch next: the same category first, then everything else, in the church's order. */
export function relatedMedia<T extends Pick<MediaItem, "id" | "category">>(items: readonly T[], current: T, limit: number): T[] {
  const others = items.filter((i) => i.id !== current.id);
  return [...others.filter((i) => i.category === current.category), ...others.filter((i) => i.category !== current.category)].slice(0, limit);
}

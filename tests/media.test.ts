import { describe, expect, it } from "vitest";
import type { Actor } from "@/lib/data/repository";
import { previewRepository as repo } from "@/lib/data/preview/repository";
import { getPreviewStore } from "@/lib/data/preview/store";
import type { AdminRole } from "@/lib/domain/types";
import { readAvailability, readFacebookShape } from "@/lib/media/availability";
import { matchesSearch, relatedMedia } from "@/lib/media/library";
import { formatPosition, parseProgress, withProgress } from "@/lib/media/progress";
import { embedUrl, isSocialHost, resolveMediaUrl, shortMediaUrl } from "@/lib/media/providers";

const canonical = (url: string) => resolveMediaUrl(url)?.canonicalUrl ?? null;

describe("media link detection", () => {
  it.each([
    ["https://www.youtube.com/watch?v=jNQXAC9IVRw&t=5s&list=PLx", "https://www.youtube.com/watch?v=jNQXAC9IVRw"],
    ["youtu.be/jNQXAC9IVRw?si=abc", "https://www.youtube.com/watch?v=jNQXAC9IVRw"],
    ["https://m.youtube.com/shorts/jNQXAC9IVRw", "https://www.youtube.com/shorts/jNQXAC9IVRw"],
    ["https://www.youtube.com/live/CckuAhTDQu8?si=6oVfJ9bZ2PbfBS4R", "https://www.youtube.com/live/CckuAhTDQu8"],
    ["https://www.tiktok.com/@dominioncityaddo/video/7434247371738186807?_r=1", "https://www.tiktok.com/@dominioncityaddo/video/7434247371738186807"],
    ["https://www.instagram.com/dominioncityaddo_/reel/DgxcArJIrro/?igsh=x", "https://www.instagram.com/reel/DgxcArJIrro/"],
    ["https://instagram.com/reels/DgxcArJIrro", "https://www.instagram.com/reel/DgxcArJIrro/"],
    ["https://www.instagram.com/p/DgVmqPRo88q/", "https://www.instagram.com/p/DgVmqPRo88q/"],
    ["https://web.facebook.com/dominioncityaddo/videos/do-not-miss/4959745130978680/", "https://www.facebook.com/dominioncityaddo/videos/4959745130978680/"],
    ["https://m.facebook.com/watch/?v=4959745130978680&ref=share", "https://www.facebook.com/watch/?v=4959745130978680"],
    ["https://www.facebook.com/reel/4959745130978680", "https://www.facebook.com/reel/4959745130978680/"],
    ["https://www.facebook.com/watch/live/?v=4959745130978680", "https://www.facebook.com/watch/live/?v=4959745130978680"],
    ["https://web.facebook.com/photo/?fbid=1468042532167914&set=a.123", "https://www.facebook.com/photo/?fbid=1468042532167914"],
    ["https://www.facebook.com/dominioncityaddo/photos/d41d8cd9/1468042532167914/", "https://www.facebook.com/photo/?fbid=1468042532167914"],
    ["https://www.facebook.com/dominioncityaddo/posts/two-days/1468042578834576?ref=x", "https://www.facebook.com/dominioncityaddo/posts/1468042578834576"],
    ["https://m.facebook.com/story.php?story_fbid=pfbid02AbCdEfGhIjKlMnOpQrStUv&id=100064396345386", "https://www.facebook.com/permalink.php?story_fbid=pfbid02AbCdEfGhIjKlMnOpQrStUv&id=100064396345386"],
    ["https://cdn.example.org/sermons/faith.mp4?x=1#t=5", "https://cdn.example.org/sermons/faith.mp4?x=1"],
  ])("recognises %s", (input, expected) => {
    expect(canonical(input)).toBe(expected);
    // What is stored must be recognised again, unchanged, when it is shown.
    expect(canonical(expected)).toBe(expected);
  });

  it.each([
    "", "hello", "javascript:alert(1)", "data:text/html,<script>", "<iframe src='https://www.youtube.com/embed/jNQXAC9IVRw'></iframe>",
    "https://youtube.com.evil.example/watch?v=jNQXAC9IVRw", "https://evil.example/?u=https://www.youtube.com/watch?v=jNQXAC9IVRw",
    "https://www.youtube.com@evil.example/watch?v=jNQXAC9IVRw", "https://www.youtube.com/@channel", "https://www.youtube.com/watch?v=short",
    "https://www.youtube.com/watch?v=jNQXAC9IVRw\"onload=", "https://www.tiktok.com/@dominioncityaddo", "https://www.instagram.com/dominioncityaddo_/",
    "https://www.facebook.com/dominioncityaddo", "https://www.facebook.com/dominioncityaddo/videos/abc", "https://vimeo.com/12345",
    "https://127.0.0.1/a.mp4", "https://localhost/a.mp4", "https://intranet/a.mp4", "https://cdn.example.org:8080/a.mp4",
    "https://user:pw@cdn.example.org/a.mp4", "ftp://cdn.example.org/a.mp4", "https://cdn.example.org/a.mp4.exe", "https://www.facebook.com/x.mp4", "https://www.facebook.com/dominioncityaddo/photos",
    "https://www.facebook.com/dominioncityaddo/posts/pfbid\"><script>", "https://www.facebook.com/permalink.php?story_fbid=123456&id=x\"y",
  ])("rejects %s", (input) => expect(resolveMediaUrl(input)).toBeNull());

  it("only builds official player addresses", () => {
    const src = (url: string) => new URL(embedUrl(resolveMediaUrl(url)!, { origin: "https://church.example", autoplay: true, start: 61.7 })!);
    const yt = src("https://youtu.be/jNQXAC9IVRw");
    expect(yt.origin + yt.pathname).toBe("https://www.youtube-nocookie.com/embed/jNQXAC9IVRw");
    expect(yt.searchParams.get("start")).toBe("61");
    expect(yt.searchParams.get("origin")).toBe("https://church.example");
    expect(src("https://www.tiktok.com/@a/video/7434247371738186807").pathname).toBe("/player/v1/7434247371738186807");
    expect(src("https://www.instagram.com/reel/DgxcArJIrro/").href).toBe("https://www.instagram.com/reel/DgxcArJIrro/embed/");
    const fb = src("https://www.facebook.com/reel/4959745130978680");
    expect(fb.origin + fb.pathname).toBe("https://www.facebook.com/plugins/video.php");
    expect(fb.searchParams.get("href")).toBe("https://www.facebook.com/reel/4959745130978680/");
    const post = src("https://www.facebook.com/dominioncityaddo/posts/1468042578834576");
    expect(post.origin + post.pathname).toBe("https://www.facebook.com/plugins/post.php");
    expect(post.searchParams.get("href")).toBe("https://www.facebook.com/dominioncityaddo/posts/1468042578834576");
  });

  it("knows short links, which only the server follows, and only on the platforms", () => {
    for (const u of ["https://vm.tiktok.com/ZMabc/", "https://www.tiktok.com/t/ZTabc/", "https://fb.watch/abc/", "https://www.facebook.com/share/v/abc/", "https://www.instagram.com/share/reel/abc"]) {
      expect(resolveMediaUrl(u), u).toBeNull();
      expect(shortMediaUrl(u)?.protocol, u).toBe("https:");
    }
    expect(shortMediaUrl("https://bit.ly/abc")).toBeNull();
    expect(isSocialHost("www.tiktok.com")).toBe(true);
    expect(isSocialHost("tiktok.com.evil.example")).toBe(false);
    expect(isSocialHost("169.254.169.254")).toBe(false);
  });
});

describe("refusals by Instagram and Facebook", () => {
  it("recognises only their own clear refusals", () => {
    const read = readAvailability;
    expect(read("facebook", "<div>This video can&#039;t be embedded because it may contain content owned by someone else.</div>")).toBe("blocked");
    expect(read("facebook", "This video may no longer exist, or you don&#039;t have permission to view it.")).toBe("removed");
    expect(read("facebook", "This Facebook post is no longer available. It may have been removed")).toBe("removed");
    // A playable video's page carries this spare text too.
    expect(read("facebook", "<video></video>Video unavailable Sorry, this video could not be played.")).toBe("unknown");
    expect(read("instagram", '<div class="EmbedBrokenMedia">')).toBe("removed");
    expect(read("instagram", 'data-media-type="GraphVideo" Watch on Instagram')).toBe("blocked");
    expect(read("instagram", 'data-media-type="GraphVideo" "video_url":"https://x"')).toBe("playable");
    expect(read("instagram", 'data-media-type="GraphImage"')).toBe("playable");
    for (const p of ["instagram", "facebook"] as const) expect(read(p, "<title>Log in</title>")).toBe("unknown");
  });
});

it("reads a Facebook video's shape", () => {
  expect(readFacebookShape('<div data-video-width="500" data-video-height="889">')).toBe("portrait");
  expect(readFacebookShape('<div data-video-width="500" data-video-height="281">')).toBe("landscape");
  expect(readFacebookShape("<div>")).toBeNull();
});

describe("browsing", () => {
  const item = (id: string, category: "sermons" | "worship", title = id, description = "") => ({ id, category, title, description });
  it("searches titles, topics and categories by the start of words, ignoring accents and case", () => {
    const m = item("1", "sermons", "The Power of Fáith", "Hebrews 11. Speaker: Pastor Ada");
    for (const q of ["", "faith", "POWER fai", "hebrews 11", "ada sermon"]) expect(matchesSearch(m, q), q).toBe(true);
    for (const q of ["ower", "faith hope"]) expect(matchesSearch(m, q), q).toBe(false);
  });
  it("suggests the same category first and never the current video", () => {
    const all = [item("a", "worship"), item("b", "sermons"), item("c", "sermons"), item("d", "worship")];
    expect(relatedMedia(all, all[1], 3).map((m) => m.id)).toEqual(["c", "a", "d"]);
  });
});

describe("continue watching", () => {
  it("keeps the latest unfinished videos", () => {
    let saved = withProgress({}, "a", 100, 600, 1);
    saved = withProgress(saved, "b", 200, 600, 2);
    expect(Object.keys(saved)).toEqual(["b", "a"]);
    expect(withProgress(saved, "a", 590, 600, 3)).not.toHaveProperty("a"); // finished
    expect(withProgress(saved, "c", 5, 600, 3)).not.toHaveProperty("c"); // barely started
    expect(withProgress(saved, "live", 100, 0, 3)).not.toHaveProperty("live"); // no length
  });
  it("survives damaged storage", () => {
    for (const raw of [null, "", "{", "[]", "null", '{"a":{"time":"x"}}']) expect(parseProgress(raw)).toEqual({});
    expect([formatPosition(75), formatPosition(3725)]).toEqual(["1:15", "1:02:05"]);
  });
});

describe("media management", () => {
  const store = getPreviewStore();
  const as = (role: AdminRole): Actor => ({ id: store.roles.find((r) => r.role === role)!.userId, roles: [role] });
  const editor = as("content_admin");
  const input = (n: number, published = true) => ({
    title: `Sermon ${n}`, description: "", sourceUrl: `https://www.facebook.com/reel/10000${n}/`, category: "sermons" as const,
    orientation: "portrait" as const, featured: false, onHomepage: false, published,
  });
  const order = async () => (await repo.listAllMedia(editor)).map((m) => m.title);

  it("adds, orders, hides, edits and deletes videos", async () => {
    const one = await repo.saveMedia(editor, null, input(1), null);
    const two = await repo.saveMedia(editor, null, input(2, false), null);
    const three = await repo.saveMedia(editor, null, input(3), null);
    expect(await order()).toEqual(["Sermon 3", "Sermon 2", "Sermon 1"]);
    await repo.moveMedia(editor, one.id, "up");
    await repo.moveMedia(editor, three.id, "up"); // already first
    expect(await order()).toEqual(["Sermon 3", "Sermon 1", "Sermon 2"]);
    expect((await repo.listPublishedMedia(10)).map((m) => m.id)).toEqual([three.id, one.id]);
    await repo.setMediaPublished(editor, two.id, true);
    expect(await repo.listPublishedMedia(10)).toHaveLength(3);
    await expect(repo.saveMedia(editor, null, input(1), null)).rejects.toMatchObject({ code: "conflict" });
    await expect(repo.saveMedia(editor, two.id, input(1), null)).rejects.toMatchObject({ code: "conflict" });
    expect((await repo.saveMedia(editor, two.id, { ...input(2), title: "Renamed" }, null)).title).toBe("Renamed");
    await repo.deleteMedia(editor, one.id);
    expect(await repo.getMedia(editor, one.id)).toBeNull();
    await expect(repo.deleteMedia(editor, one.id)).rejects.toMatchObject({ code: "not_found" });
  });

  it("is refused to everyone without the content permission", async () => {
    for (const actor of [as("attendance_admin"), as("leadership_viewer"), as("follow_up_volunteer"), { id: editor.id, roles: [] }]) {
      await expect(repo.listAllMedia(actor)).rejects.toMatchObject({ code: "forbidden" });
      await expect(repo.saveMedia(actor, null, input(9), null)).rejects.toMatchObject({ code: "forbidden" });
      await expect(repo.deleteMedia(actor, "x")).rejects.toMatchObject({ code: "forbidden" });
    }
  });
});

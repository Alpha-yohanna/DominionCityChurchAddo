"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { ChoiceCards } from "@/components/shared/choice-cards";
import { FormAlert } from "@/components/shared/form-alert";
import { FormField, fieldA11y } from "@/components/shared/form-field";
import { Spinner } from "@/components/shared/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MEDIA_CATEGORY_LABELS } from "@/lib/domain/labels";
import { MEDIA_CATEGORIES } from "@/lib/domain/types";
import { MEDIA_PROVIDER_LABELS, resolveMediaUrl, type ResolvedMedia } from "@/lib/media/providers";
import { ANNOUNCEMENT_IMAGE_MAX_BYTES, ANNOUNCEMENT_IMAGE_TYPES, mediaFormSchema, type MediaFormInput } from "@/lib/validation/admin";
import { checkMediaLinkAction, saveMediaAction } from "./actions";

const OFFLINE = "We couldn't reach the server. Check your connection and try again.";

export function MediaForm({ id, defaults, currentImageUrl }: { id?: string; defaults?: MediaFormInput; currentImageUrl?: string | null }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [checking, startChecking] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);
  const [found, setFound] = useState<ResolvedMedia | null>(() => (defaults ? resolveMediaUrl(defaults.sourceUrl) : null));
  const [warning, setWarning] = useState<string | null>(null);
  const checked = useRef(defaults?.sourceUrl ?? "");

  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  useEffect(() => () => void (filePreview && URL.revokeObjectURL(filePreview)), [filePreview]);

  const form = useForm<MediaFormInput>({
    resolver: zodResolver(mediaFormSchema),
    defaultValues: defaults ?? {
      sourceUrl: "", title: "", description: "", category: "sermons", orientation: "landscape", featured: "0", onHomepage: "0", published: "1",
    },
  });
  const { errors } = form.formState;
  const description = useWatch({ control: form.control, name: "description" });
  const published = useWatch({ control: form.control, name: "published" });

  /** Runs when a link is pasted or the field is left: names the platform and fills in what it can. */
  function checkLink(value: string) {
    const link = value.trim();
    if (!link || link === checked.current) return;
    checked.current = link;
    setFound(null);
    setWarning(null);
    form.clearErrors("sourceUrl");
    startChecking(async () => {
      try {
        const res = await checkMediaLinkAction(link);
        if (checked.current !== link) return; // changed again meanwhile
        if (!res.ok) return form.setError("sourceUrl", { message: res.error });
        const { media, title, warning: note, orientation } = res.data!;
        checked.current = media.canonicalUrl;
        form.setValue("sourceUrl", media.canonicalUrl);
        form.setValue("orientation", orientation ?? media.orientation);
        if (title && !form.getValues("title")) form.setValue("title", title, { shouldValidate: true });
        setFound(media);
        setWarning(note);
      } catch {
        checked.current = "";
        form.setError("sourceUrl", { message: OFFLINE });
      }
    });
  }

  function pickFile(f: File | undefined) {
    setImageError(null);
    if (!f) return;
    if (!(ANNOUNCEMENT_IMAGE_TYPES as readonly string[]).includes(f.type)) return setImageError("Upload a JPG, PNG or WebP image.");
    if (f.size > ANNOUNCEMENT_IMAGE_MAX_BYTES) return setImageError("Images must be 3 MB or smaller.");
    setFile(f);
    setFilePreview(URL.createObjectURL(f));
    setRemoveImage(false);
  }

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    const fd = new FormData();
    if (id) fd.set("id", id);
    for (const [k, v] of Object.entries(values)) fd.set(k, v);
    if (file) fd.set("image", file);
    if (removeImage) fd.set("removeImage", "1");
    startSaving(async () => {
      try {
        const res = await saveMediaAction(fd);
        if (res.ok) {
          toast.success(res.message ?? "Saved");
          router.push("/admin/media");
          return;
        }
        setFormError(res.error);
        for (const [k, message] of Object.entries(res.fieldErrors ?? {})) {
          if (k === "image") setImageError(message);
          else form.setError(k as keyof MediaFormInput, { message });
        }
      } catch {
        setFormError(OFFLINE);
      }
    });
  });

  const uploaded = filePreview ?? (removeImage ? null : (currentImageUrl ?? null));
  const cover = uploaded ?? found?.thumbnailUrl ?? null;
  const linkField = form.register("sourceUrl");

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6 surface p-5 sm:p-6">
        {formError && <FormAlert>{formError}</FormAlert>}
        <FormField
          htmlFor="sourceUrl"
          label="Video link"
          error={errors.sourceUrl?.message}
          hint={found ? undefined : "Paste a YouTube, TikTok, Instagram or Facebook video or post link, or a direct .mp4 or .webm address."}
        >
          <Input
            {...fieldA11y("sourceUrl", errors.sourceUrl?.message)}
            {...linkField}
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://"
            onBlur={(e) => {
              void linkField.onBlur(e);
              checkLink(e.target.value);
            }}
            onPaste={(e) => {
              const input = e.currentTarget;
              setTimeout(() => checkLink(input.value));
            }}
          />
          <div role="status" className="text-[0.8125rem]">
            {checking ? (
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Spinner /> Checking the link
              </span>
            ) : (
              found && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-success">
                  <CircleCheck className="size-4" aria-hidden /> {found.label}
                </span>
              )
            )}
          </div>
        </FormField>
        {warning && <FormAlert tone="info">{warning}</FormAlert>}
        {found && !warning && !checking && found.provider !== "youtube" && found.provider !== "file" && (
          <FormAlert tone="info">
            {MEDIA_PROVIDER_LABELS[found.provider]} doesn&apos;t always tell us in advance whether something may play on other websites.
            After saving, open it once from the list to check.
          </FormAlert>
        )}

        <FormField htmlFor="title" label="Title" error={errors.title?.message}>
          <Input {...fieldA11y("title", errors.title?.message)} maxLength={120} {...form.register("title")} />
        </FormField>
        <FormField
          htmlFor="description"
          label="Description"
          optional
          error={errors.description?.message}
          hint={`Topics, Bible passages and the speaker's name help people find it. ${description.length}/2000`}
        >
          <Textarea {...fieldA11y("description", errors.description?.message)} rows={5} maxLength={2000} {...form.register("description")} />
        </FormField>

        <FormField htmlFor="category" label="Category" error={errors.category?.message}>
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <ChoiceCards
                id="category"
                label="Category"
                columns={3}
                value={field.value}
                onChange={field.onChange}
                options={MEDIA_CATEGORIES.map((value) => ({ value, label: MEDIA_CATEGORY_LABELS[value] }))}
              />
            )}
          />
        </FormField>
        <FormField htmlFor="orientation" label="Shape" hint="Set from the link where possible. Change it if the video plays with wide empty edges.">
          <Controller
            control={form.control}
            name="orientation"
            render={({ field }) => (
              <ChoiceCards
                id="orientation"
                label="Shape"
                value={field.value}
                onChange={field.onChange}
                options={[
                  { value: "landscape", label: "Wide", description: "Like a TV" },
                  { value: "portrait", label: "Tall", description: "Like a phone" },
                ]}
              />
            )}
          />
        </FormField>

        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm font-semibold text-brand-navy">Where it appears</legend>
          <Check control={form.control} name="published" label="Published" hint="Visible to everyone in the Media Centre" />
          <Check control={form.control} name="featured" label="Feature in the Media Centre" hint="Shown at the top. The first featured video is the largest" />
          <Check control={form.control} name="onHomepage" label="Show on the homepage" hint="The first three in your order are shown" />
        </fieldset>
      </div>

      <div className="space-y-4">
        <section className="surface p-5">
          <h2 className="font-heading font-bold text-brand-navy">Thumbnail</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {found?.provider === "youtube"
              ? "YouTube's cover is used unless you upload your own."
              : "Without one, a blue church cover is shown."}{" "}
            JPG, PNG or WebP, up to 3 MB. Wide pictures fit best.
          </p>
          {cover && (
            <div className="mt-3 overflow-hidden rounded-lg border">
              {/* eslint-disable-next-line @next/next/no-img-element -- may be a local file that isn't uploaded yet */}
              <img src={cover} alt="Thumbnail preview" className="aspect-video w-full object-cover" />
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <ImagePlus aria-hidden />
              {uploaded ? "Change picture" : "Upload a picture"}
            </Button>
            {uploaded && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFile(null);
                  setFilePreview(null);
                  setRemoveImage(Boolean(currentImageUrl));
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={ANNOUNCEMENT_IMAGE_TYPES.join(",")}
            className="sr-only"
            tabIndex={-1}
            aria-label="Thumbnail picture"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          {imageError && (
            <p className="mt-2 text-xs text-destructive" role="alert">
              {imageError}
            </p>
          )}
        </section>
        <Button type="submit" size="lg" className="w-full" disabled={saving || checking}>
          {saving && <Spinner />}
          {published === "1" ? "Save and publish" : "Save without publishing"}
        </Button>
        <Button type="button" variant="ghost" className="w-full" onClick={() => router.back()} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Check({
  control,
  name,
  label,
  hint,
}: {
  control: ReturnType<typeof useForm<MediaFormInput>>["control"];
  name: "published" | "featured" | "onHomepage";
  label: string;
  hint: string;
}) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-brand-50">
          <input
            type="checkbox"
            checked={field.value === "1"}
            onChange={(e) => field.onChange(e.target.checked ? "1" : "0")}
            onBlur={field.onBlur}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span className="text-sm">
            <span className="block font-semibold text-brand-navy">{label}</span>
            <span className="block text-[0.8125rem] text-muted-foreground">{hint}</span>
          </span>
        </label>
      )}
    />
  );
}

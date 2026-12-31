"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BellRing,
  Camera,
  Check,
  Clock,
  Loader2,
  MapPin,
  Save,
  Settings2,
  Trash2,
  UserRound,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { SoundToggle } from "@/components/fx/sound-provider";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LocationPill } from "@/features/location/location-pill";
import { useLocation } from "@/features/location/location-provider";
import { REMINDER_LEAD_OPTIONS } from "@/features/events/snapshot";
import { updateProfileAction } from "../actions";

type ProfileFormState = {
  displayName: string;
  birthDate: string;
  reminderLeadMinutes: number;
};

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

const ACCEPTED_TYPES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"]);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/** Resize an uploaded image into a crisp square data URL so it saves reliably per account. */
async function processAvatarFile(file: File): Promise<string> {
  if (!ACCEPTED_TYPES.has(file.type)) {
    throw new Error("Please choose a PNG, JPEG, WebP, or GIF image.");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image is too large — please pick a file under 8 MB.");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode that image file."));
    el.src = rawDataUrl;
  });

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return rawDataUrl;

  const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = ((img.naturalWidth || img.width) - side) / 2;
  const sy = ((img.naturalHeight || img.height) - side) / 2;
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

  const webp = canvas.toDataURL("image/webp", 0.86);
  if (webp.startsWith("data:image/webp") && webp.length < 480_000) return webp;
  return canvas.toDataURL("image/jpeg", 0.86);
}

/**
 * Dedicated Settings panel: profile picture upload/change/remove, display name, birth date,
 * reminder lead time, observing location, time zone, sound preference, and sign out.
 */
export function SettingsPanel({
  email,
  initialDisplayName,
  initialAvatarUrl,
  initialBirthDate,
  initialReminderLeadMinutes,
}: {
  email: string;
  initialDisplayName: string | null;
  initialAvatarUrl: string | null;
  initialBirthDate: string | null;
  initialReminderLeadMinutes: number;
}) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const { location, hydrated, isSaving } = useLocation();
  const [form, setForm] = React.useState<ProfileFormState>({
    displayName: initialDisplayName ?? "",
    birthDate: initialBirthDate ?? "",
    reminderLeadMinutes: initialReminderLeadMinutes,
  });
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(initialAvatarUrl);
  const [avatarBusy, setAvatarBusy] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    setForm({
      displayName: initialDisplayName ?? "",
      birthDate: initialBirthDate ?? "",
      reminderLeadMinutes: initialReminderLeadMinutes,
    });
  }, [initialDisplayName, initialBirthDate, initialReminderLeadMinutes]);

  React.useEffect(() => {
    setAvatarUrl(initialAvatarUrl);
  }, [initialAvatarUrl]);

  const initial = (form.displayName.trim()?.[0] ?? email?.[0] ?? "?").toUpperCase();

  const leadOptions = REMINDER_LEAD_OPTIONS.some((option) => option.value === initialReminderLeadMinutes)
    ? REMINDER_LEAD_OPTIONS
    : [
        ...REMINDER_LEAD_OPTIONS,
        { value: initialReminderLeadMinutes, label: `${initialReminderLeadMinutes} minutes before` },
      ];

  const handleAvatarSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setAvatarBusy(true);
    setError(null);
    try {
      const processed = await processAvatarFile(file);
      const res = await updateProfileAction({ avatarUrl: processed });
      if (!res.ok) {
        setError(res.message);
        toast.error(res.message);
        return;
      }
      setAvatarUrl(processed);
      toast.success("Profile picture updated");
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not upload that image.";
      setError(message);
      toast.error(message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true);
    setError(null);
    const res = await updateProfileAction({ avatarUrl: null });
    setAvatarBusy(false);
    if (!res.ok) {
      setError(res.message);
      toast.error(res.message);
      return;
    }
    setAvatarUrl(null);
    toast.success("Profile picture removed");
    router.refresh();
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setSaved(false);
    const trimmedName = form.displayName.trim();
    const result = await updateProfileAction({
      displayName: trimmedName ? trimmedName : null,
      birthDate: form.birthDate ? form.birthDate : null,
      reminderLeadMinutes: form.reminderLeadMinutes,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.message);
      toast.error(result.message);
      return;
    }
    setSaved(true);
    toast.success("Settings saved");
    router.push("/observatory");
    router.refresh();
  };

  return (
    <div className="space-y-6" id="settings" data-testid="settings-panel">
      {/* Profile picture card */}
      <section
        className="surface-card surface-card-interactive rounded-2xl border border-[#C4B366] p-5 sm:p-6"
        aria-labelledby="avatar-heading"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative size-28 shrink-0 overflow-hidden rounded-full bg-deep">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl}
                  alt={
                    form.displayName.trim() ? `${form.displayName.trim()}'s profile picture` : "Your profile picture"
                  }
                  className="size-full object-cover"
                  data-testid="settings-avatar-img"
                />
              ) : (
                <span className="flex size-full items-center justify-center font-display text-2xl font-semibold text-ink">
                  {initial}
                </span>
              )}
              {avatarBusy && (
                <span className="absolute inset-0 flex items-center justify-center bg-void/70">
                  <Loader2 className="size-5 animate-spin text-cyan" aria-label="Updating picture" />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h2 id="avatar-heading" className="font-display text-xl font-semibold text-ink">
                Profile picture
              </h2>
              <p className="mt-1 text-sm text-ink-2">
                Upload a photo to personalize your observatory across every session.
              </p>
              <p className="mt-0.5 text-xs text-muted">PNG, JPEG, WebP or GIF · automatically cropped square</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleAvatarSelected(e)}
              className="sr-only"
              aria-label="Upload profile picture"
              data-testid="settings-avatar-input"
            />
            <Button
              type="button"
              variant="secondary"
              disabled={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
              data-testid="settings-avatar-upload"
            >
              <Camera className="size-4" aria-hidden="true" />
              {avatarUrl ? "Change photo" : "Upload photo"}
            </Button>
            {avatarUrl && (
              <Button
                type="button"
                variant="ghost"
                disabled={avatarBusy}
                onClick={() => void handleRemoveAvatar()}
                data-testid="settings-avatar-remove"
                className="text-muted hover:text-danger"
              >
                <Trash2 className="size-4" aria-hidden="true" /> Remove
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Main preferences */}
      <section
        className="surface-card rounded-2xl border border-[#C4B366] p-5 sm:p-6"
        aria-labelledby="settings-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="settings-heading" className="flex items-center gap-2 font-display text-2xl font-semibold text-ink">
              <Settings2 className="size-5 text-cyan" aria-hidden="true" /> Edit Profile
            </h2>
          </div>
          <SignOutButton />
        </div>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <form onSubmit={save} className="space-y-4" data-testid="settings-form">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-display-name" className="flex items-center gap-1.5">
                  <UserRound className="size-3.5 text-muted" aria-hidden="true" /> Display name
                </Label>
                <input
                  id="settings-display-name"
                  type="text"
                  value={form.displayName}
                  onChange={(event) => setForm((prev) => ({ ...prev, displayName: event.target.value }))}
                  maxLength={60}
                  placeholder="What should we call you?"
                  autoComplete="nickname"
                  className="field-input"
                  data-testid="settings-display-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-email">E-mail address</Label>
                <input
                  id="settings-email"
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  className="field-input opacity-70"
                />
                <p className="text-[11px] leading-5 text-muted">Your sign-in e-mail cannot be changed here.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-birth-date">
                  Birth date <span className="font-normal text-muted">(for Cosmic Birthday)</span>
                </Label>
                <input
                  id="settings-birth-date"
                  type="date"
                  value={form.birthDate}
                  onChange={(event) => setForm((prev) => ({ ...prev, birthDate: event.target.value }))}
                  min="1900-01-01"
                  max={todayISO()}
                  className="field-input"
                  data-testid="settings-birth-date"
                />
                <p className="text-[11px] leading-5 text-muted">
                  Optional — used to look up NASA&apos;s picture from that day.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-reminder-lead" className="flex items-center gap-1.5">
                  <BellRing className="size-3.5 text-muted" aria-hidden="true" /> Default reminder lead time
                </Label>
                <select
                  id="settings-reminder-lead"
                  value={form.reminderLeadMinutes}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, reminderLeadMinutes: Number(event.target.value) }))
                  }
                  className="field-input"
                  data-testid="settings-reminder-lead"
                >
                  {leadOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] leading-5 text-muted">Used when you save an upcoming sky event.</p>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-danger/10 px-3.5 py-3 text-sm text-danger">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-4">
              <Button type="submit" disabled={pending} data-testid="settings-save">
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…
                  </>
                ) : (
                  <>
                    <Save className="size-4" aria-hidden="true" /> Save changes
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => router.push("/observatory")}
                data-testid="settings-cancel"
              >
                Cancel
              </Button>
              {saved && !pending && (
                <span className="inline-flex items-center gap-1.5 text-sm text-cream" role="status">
                  <Check className="size-4" aria-hidden="true" /> Saved
                </span>
              )}
            </div>
          </form>

          <div className="space-y-4 rounded-2xl bg-void/45 p-4 sm:p-5">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                <MapPin className="size-4 text-cyan" aria-hidden="true" /> Observing location
              </p>
              <p className="mt-1.5 text-sm leading-6 text-ink-2">{location.label}</p>
              <p className="mt-0.5 font-mono text-xs text-muted">
                {Math.abs(location.latitude).toFixed(4)}°{location.latitude >= 0 ? "N" : "S"}{" "}
                {Math.abs(location.longitude).toFixed(4)}°{location.longitude >= 0 ? "E" : "W"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <LocationPill variant="plain" dialogTab="search" />
                {isSaving && <Loader2 className="size-3.5 animate-spin text-muted" aria-label="Saving location" />}
              </div>
              <p className="mt-2 text-[11px] leading-5 text-muted">
                Changing location updates star positions, local times, and event visibility everywhere.
              </p>
            </div>

            <div className="pt-4">
              <Label htmlFor="settings-timezone" className="flex items-center gap-1.5">
                <Clock className="size-3.5 text-muted" aria-hidden="true" /> Time zone
              </Label>
              <input
                id="settings-timezone"
                type="text"
                readOnly
                value={hydrated ? location.timezone : "Loading…"}
                aria-readonly="true"
                className="field-input mt-2 font-mono text-sm opacity-80"
                data-testid="settings-timezone"
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Volume2 className="size-4 text-cyan" aria-hidden="true" /> Sound effects
                </p>
                <p className="mt-0.5 text-xs text-muted">Soft chimes on clicks, quizzes, and badges.</p>
              </div>
              <SoundToggle size="pill" showLabel />
            </div>
          </div>
        </div>

        <p className="mt-5 pt-4 text-xs leading-5 text-muted">
          Your quiz results, favorites, saved events, and photo are securely tied to{" "}
          <span className="font-mono text-ink-2">{email}</span>.
        </p>
      </section>
    </div>
  );
}

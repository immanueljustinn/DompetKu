"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import {
  AvatarProcessError,
  processAvatarFile,
  type ProcessedAvatar,
} from "@/lib/avatar-upload";
import {
  createProfileSchema,
  type ProfileFormValues,
} from "@/lib/validations";

export interface ProfileFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function getInitials(
  fullName: string | null | undefined,
  email: string | null | undefined
): string {
  const source = fullName?.trim() || email?.split("@")[0]?.trim() || "DK";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfileFormDialog({
  open,
  onOpenChange,
}: ProfileFormDialogProps) {
  const { user } = useFinance();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={true}
        className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto"
      >
        {open && (
          <ProfileFormBody
            key={user?.id ?? "guest"}
            initialFullName={user?.fullName ?? ""}
            initialAvatarUrl={user?.avatarUrl ?? null}
            email={user?.email ?? null}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ProfileFormBody({
  initialFullName,
  initialAvatarUrl,
  email,
  onClose,
}: {
  initialFullName: string;
  initialAvatarUrl: string | null;
  email: string | null;
  onClose: () => void;
}) {
  const { updateProfile } = useFinance();
  const { locale, messages } = useLanguage();
  const s = messages.settings;
  const schema = React.useMemo(() => createProfileSchema(locale), [locale]);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [avatarAction, setAvatarAction] = React.useState<
    "keep" | "replace" | "remove"
  >("keep");
  const [stagedAvatar, setStagedAvatar] =
    React.useState<ProcessedAvatar | null>(null);
  const [photoError, setPhotoError] = React.useState<string | null>(null);
  const [isProcessingPhoto, setIsProcessingPhoto] = React.useState(false);

  const stagedUrlRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    stagedUrlRef.current = stagedAvatar?.previewUrl ?? null;
  }, [stagedAvatar]);

  React.useEffect(() => {
    return () => {
      if (stagedUrlRef.current) {
        URL.revokeObjectURL(stagedUrlRef.current);
      }
    };
  }, []);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: initialFullName,
    },
  });

  const watchedName = useWatch({ control: form.control, name: "full_name" });
  const isSubmitting = form.formState.isSubmitting;

  const previewAvatarUrl = React.useMemo(() => {
    if (avatarAction === "replace") return stagedAvatar?.previewUrl ?? null;
    if (avatarAction === "remove") return null;
    return initialAvatarUrl;
  }, [avatarAction, stagedAvatar, initialAvatarUrl]);

  const previewInitials = React.useMemo(
    () => getInitials(watchedName || initialFullName, email),
    [watchedName, initialFullName, email]
  );

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    // Reset nilai input agar file yang sama tetap bisa dipilih kembali bila perlu
    event.target.value = "";
    if (!file) return;

    setPhotoError(null);
    setIsProcessingPhoto(true);
    try {
      const processed = await processAvatarFile(file);
      if (stagedAvatar?.previewUrl) {
        URL.revokeObjectURL(stagedAvatar.previewUrl);
      }
      setStagedAvatar(processed);
      setAvatarAction("replace");
    } catch (err) {
      if (err instanceof AvatarProcessError) {
        if (err.code === "invalid_type") {
          setPhotoError(s.editProfilePhotoInvalidType);
        } else if (err.code === "too_large") {
          setPhotoError(s.editProfilePhotoTooLarge);
        } else {
          setPhotoError(s.editProfilePhotoProcessError);
        }
      } else {
        setPhotoError(s.editProfilePhotoProcessError);
      }
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoError(null);
    if (stagedAvatar?.previewUrl) {
      URL.revokeObjectURL(stagedAvatar.previewUrl);
      setStagedAvatar(null);
    }
    setAvatarAction("remove");
  };

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      await updateProfile({
        full_name: values.full_name,
        avatarAction,
        avatarBlob: stagedAvatar?.blob ?? null,
        avatarContentType: stagedAvatar?.contentType ?? null,
      });
      toast.success(s.editProfileSuccessToast);
      onClose();
    } catch (err) {
      toast.error(s.editProfileErrorToast, {
        description:
          err instanceof Error ? err.message : messages.common.tryAgain,
      });
    }
  };

  const hasVisibleAvatar = Boolean(previewAvatarUrl);

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      className="flex flex-col gap-5"
      noValidate
    >
      <DialogHeader className="text-left">
        <DialogTitle className="font-display text-lg font-semibold text-foreground">
          {s.editProfileDialogTitle}
        </DialogTitle>
        <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
          {s.editProfileDialogDesc}
        </DialogDescription>
      </DialogHeader>

      {/* Pratinjau & Aksi Foto Profil */}
      <div className="flex flex-col gap-2.5">
        <Label className="text-xs font-semibold text-foreground">
          {s.editProfileAvatarLabel}
        </Label>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-outline-variant/80 bg-surface-container-low/70 dark:bg-surface-container/60 p-4">
          <Avatar className="size-20 shrink-0 ring-2 ring-outline-variant/60">
            {previewAvatarUrl ? (
              <AvatarImage
                key={previewAvatarUrl}
                src={previewAvatarUrl}
                alt={watchedName || initialFullName || messages.shell.userProfileAlt}
              />
            ) : null}
            <AvatarFallback className="bg-secondary-container text-on-secondary-container text-lg font-semibold">
              {previewInitials}
            </AvatarFallback>
          </Avatar>

          <div className="flex flex-col gap-2 min-w-0 flex-1">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={isSubmitting || isProcessingPhoto}
              className="sr-only"
              aria-label={s.editProfileChangePhoto}
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isSubmitting || isProcessingPhoto}
                className="rounded-full gap-1.5 cursor-pointer"
              >
                {isProcessingPhoto ? (
                  <Loader2
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Camera
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isProcessingPhoto
                    ? s.editProfileProcessingPhoto
                    : hasVisibleAvatar
                      ? s.editProfileChangePhoto
                      : s.editProfileUploadPhoto}
                </span>
              </Button>

              {hasVisibleAvatar && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemovePhoto}
                  disabled={isSubmitting || isProcessingPhoto}
                  className="rounded-full gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 cursor-pointer"
                >
                  <Trash2
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{s.editProfileRemovePhoto}</span>
                </Button>
              )}
            </div>

            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {s.editProfilePhotoHint}
            </p>
          </div>
        </div>

        {photoError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {photoError}
          </p>
        )}
      </div>

      {/* Nama Tampilan */}
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="profile-full-name"
          className="text-xs font-semibold text-foreground"
        >
          {s.editProfileNameLabel}
        </Label>
        <Input
          id="profile-full-name"
          type="text"
          maxLength={60}
          placeholder={s.editProfileNamePlaceholder}
          disabled={isSubmitting}
          aria-invalid={Boolean(form.formState.errors.full_name)}
          className="h-10 rounded-xl bg-surface-container-low/60 border-outline-variant"
          {...form.register("full_name")}
        />
        {form.formState.errors.full_name && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {form.formState.errors.full_name.message}
          </p>
        )}
      </div>

      {/* Email Akun (Read-only konteks) */}
      {email && (
        <div className="flex flex-col gap-1">
          <Label
            htmlFor="profile-email-readonly"
            className="text-xs font-semibold text-foreground"
          >
            {s.editProfileEmailLabel}
          </Label>
          <Input
            id="profile-email-readonly"
            type="email"
            value={email}
            readOnly
            disabled
            className="h-10 rounded-xl bg-surface-container-low/40 border-outline-variant/70 text-muted-foreground"
          />
          <p className="text-[11px] text-muted-foreground">
            {s.editProfileEmailHint}
          </p>
        </div>
      )}

      <DialogFooter className="gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSubmitting}
          className="rounded-full cursor-pointer"
        >
          {messages.common.cancel}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isProcessingPhoto}
          className="rounded-full gap-1.5 cursor-pointer"
        >
          {isSubmitting && (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          )}
          <span>
            {isSubmitting ? s.editProfileSaving : s.editProfileSaveAction}
          </span>
        </Button>
      </DialogFooter>
    </form>
  );
}

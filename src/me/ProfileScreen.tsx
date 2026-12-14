"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShareProfileButton } from "@/src/listers/ShareProfileButton";
import { StateSelect } from "@/src/ui/StateSelect";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  getProfile,
  removePhoto,
  savePrivacy,
  saveProfile,
  uploadPhoto,
  type Profile,
} from "@/src/features/profile/api";
import { assetUrl } from "@/src/market/format";
import { RequireAuth } from "@/src/session/RequireAuth";
import { useSession } from "@/src/session/useSession";
import { Alert, Avatar, Button, Card, Field, Skeleton, toast } from "@/src/ui";

export function ProfileScreen() {
  return (
    <RequireAuth>
      <ProfileLoader />
    </RequireAuth>
  );
}

function ProfileLoader() {
  const {user}=useSession();
  const profile = useQuery({ queryKey: ["profile", user?.id], queryFn: getProfile, enabled: !!user });

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Link href="/me" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Profile and privacy</h1>
      {profile.isLoading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : profile.isError || !profile.data ? (
        <Alert tone="error">{profile.error?.message ?? "Could not load your profile."}</Alert>
      ) : (
        <ProfileForms key={profile.data.id} profile={profile.data} />
      )}
    </div>
  );
}

function ProfileForms({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const name = `${profile.firstName} ${profile.lastName}`.trim();

  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [state, setState] = useState(profile.state ?? "");
  const [location, setLocation] = useState(profile.location ?? "");

  const update = (data: Profile) => queryClient.setQueryData(["profile", profile.id], data);

  const save = useMutation({
    mutationFn: () =>
      saveProfile({ firstName: firstName.trim(), lastName: lastName.trim(), bio: bio.trim() || null, location: location.trim() || null, state: state || null }),
    onSuccess: update,
  });
  const withToast = (message: string) => (data: Profile) => {
    update(data);
    toast(message);
  };
  const privacy = useMutation({ mutationFn: savePrivacy, onSuccess: withToast("Privacy settings saved.") });
  const upload = useMutation({ mutationFn: uploadPhoto, onSuccess: withToast("Profile photo updated.") });
  const remove = useMutation({ mutationFn: removePhoto, onSuccess: withToast("Profile photo removed.") });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <>
      {profile.accessType === "LISTER" && <div className="flex flex-wrap items-center gap-3"><ShareProfileButton id={profile.id} name={name}/><Link href={`/listers/${profile.id}`} className="text-sm font-semibold underline underline-offset-4">View public profile</Link></div>}
      <Card className="flex items-center gap-4">
        <Avatar name={name} src={assetUrl(profile.profileImageUrl)} className="h-16 w-16 text-lg" />
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) upload.mutate(file);
              event.target.value = "";
            }}
          />
          <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={upload.isPending}>
            {upload.isPending ? "Uploading" : "Change photo"}
          </Button>
          {profile.profileImageUrl && (
            <Button variant="ghost" onClick={() => remove.mutate()} disabled={remove.isPending}>
              Remove
            </Button>
          )}
        </div>
      </Card>
      {(upload.isError || remove.isError) && <Alert tone="error">{(upload.error ?? remove.error)?.message}</Alert>}

      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          <Field label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
        </div>
        <StateSelect value={state} onChange={setState}/>
        <Field label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Suburb or service area" />
        <div className="space-y-1.5">
          <label htmlFor="bio" className="text-sm font-medium">
            About you
          </label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-line-strong bg-white p-3.5 text-base outline-none focus:border-ink sm:text-sm"
          />
        </div>
        {save.isError && <Alert tone="error">{save.error.message}</Alert>}
        {save.isSuccess && <Alert tone="success">Saved.</Alert>}
        <Button type="submit" size="lg" block disabled={save.isPending}>
          {save.isPending ? "Saving" : "Save changes"}
        </Button>
      </form>

      <section aria-labelledby="privacy" className="space-y-3">
        <h2 id="privacy" className="text-lg font-semibold tracking-tight">
          What others can see
        </h2>
        <Card className="divide-y divide-line p-0 sm:p-0">
          <Toggle
            label="Show my email"
            checked={profile.showEmail}
            disabled={privacy.isPending}
            onChange={(showEmail) => privacy.mutate({ showEmail, showPhoneNumber: profile.showPhoneNumber })}
          />
          <Toggle
            label="Show my phone number"
            checked={profile.showPhoneNumber}
            disabled={privacy.isPending}
            onChange={(showPhoneNumber) => privacy.mutate({ showEmail: profile.showEmail, showPhoneNumber })}
          />
        </Card>
        {privacy.isError && <Alert tone="error">{privacy.error.message}</Alert>}
        <p className="text-xs text-muted">
          Other members only see the contact details you choose to show.
        </p>
      </section>
    </>
  );
}

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4">
      <span className="text-sm font-medium">{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-line-strong transition-colors checked:bg-ink disabled:opacity-60 relative before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition-transform before:content-[''] checked:before:translate-x-5"
      />
    </label>
  );
}

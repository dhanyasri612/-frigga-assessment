import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Save, Loader2, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";

import { getMyProfile, updateMyProfile } from "../../services/userService";
import useAuthStore from "../../store/authStore";
import PageIntro from "../../components/ui/PageIntro";
import Surface from "../../components/ui/Surface";
import Button from "../../components/ui/Button";
import ChipInput from "../../components/ui/ChipInput";
import { Field, TextArea, TextInput } from "../../components/ui/Field";
import {
  PROFILE_LIMITS,
  buildProfilePayload,
  validateProfileSettings,
} from "./profileValidation";

// Field order used to focus the first invalid control on a failed submit.
const FIELD_ORDER = [
  "name",
  "bio",
  "location",
  "education",
  "avatar",
  "skills",
  "interests",
  "learningGoals",
];

const FIELD_IDS = {
  name: "settings-name",
  bio: "settings-bio",
  location: "settings-location",
  education: "settings-education",
  avatar: "settings-avatar",
  skills: "settings-skills",
  interests: "settings-interests",
  learningGoals: "settings-goals",
};

function valuesFromProfile(profileUser) {
  return {
    name: profileUser.name || "",
    bio: profileUser.profile?.bio || "",
    location: profileUser.profile?.location || "",
    education: profileUser.profile?.education || "",
    avatar: profileUser.profile?.avatar || "",
    interests: profileUser.profile?.interests || [],
    skills: profileUser.profile?.skills || [],
    learningGoals: profileUser.profile?.learningGoals || [],
  };
}

function sameValues(a, b) {
  return (
    JSON.stringify(buildProfilePayload(a)) === JSON.stringify(buildProfilePayload(b))
  );
}

/** Map a backend 400 `errors: [{field, message}]` body onto field errors. */
function serverFieldErrors(err) {
  const issues = err?.response?.data?.errors;
  if (!Array.isArray(issues) || issues.length === 0) return null;
  const mapped = {};
  for (const issue of issues) {
    // Backend joins Zod paths with ".", so chip item issues arrive as e.g.
    // "skills.2" — map them onto the chip group field itself.
    const field = String(issue?.field || "").replace(/\.\d+$/, "");
    if (field && FIELD_IDS[field] && !mapped[field]) {
      mapped[field] = issue.message || "Invalid value.";
    }
  }
  return Object.keys(mapped).length > 0 ? mapped : null;
}

export default function Settings() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [education, setEducation] = useState("");
  const [avatar, setAvatar] = useState("");
  const [interests, setInterests] = useState([]);
  const [skills, setSkills] = useState([]);
  const [learningGoals, setLearningGoals] = useState([]);

  const [savedValues, setSavedValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Synchronous guard: `saving` state only lands on re-render, so a second
  // submit in the same tick could otherwise slip through before it flips.
  const savingRef = useRef(false);

  /**
   * Single profile loader for first mount and Retry. Returns false when the
   * component unmounted mid-flight (mount guard) so callers stop touching state.
   * `setLoading` is called with a function so the mount path (initial state
   * already shows the skeleton) does not setState synchronously in the effect,
   * which the react-hooks lint rule forbids.
   */
  const loadProfile = useCallback(async (isCancelled = () => false) => {
    setLoading((wasLoading) => (wasLoading ? wasLoading : true));
    setLoadError(false);
    try {
      const res = await getMyProfile();
      if (isCancelled()) return false;
      const profileUser = res.data?.user || res.data || {};
      const values = valuesFromProfile(profileUser);
      setEmail(profileUser.email || "");
      setName(values.name);
      setBio(values.bio);
      setLocation(values.location);
      setEducation(values.education);
      setAvatar(values.avatar);
      setInterests(values.interests);
      setSkills(values.skills);
      setLearningGoals(values.learningGoals);
      setSavedValues(values);
      setErrors({});
      setTouched({});
      setSubmitAttempted(false);
      return true;
    } catch {
      // Gate the form behind an inline retry instead of a blank editable form.
      if (!isCancelled()) setLoadError(true);
      return false;
    } finally {
      if (!isCancelled()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadProfile(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadProfile]);

  const currentValues = useMemo(
    () => ({ name, bio, location, education, avatar, interests, skills, learningGoals }),
    [name, bio, location, education, avatar, interests, skills, learningGoals],
  );

  const isPristine =
    savedValues !== null && sameValues(currentValues, savedValues);
  const formDisabled = saving;
  const saveDisabled = saving || isPristine;

  /**
   * Re-validate one field once it has been touched (or after a submit).
   * `nextValue` is the value being typed right now — the closure's
   * currentValues would still hold the previous keystroke's value.
   */
  const revalidateField = (field, nextValue) => {
    if (!touched[field] && !submitAttempted) return;
    setErrors((previous) => {
      const values =
        nextValue === undefined ? currentValues : { ...currentValues, [field]: nextValue };
      const next = validateProfileSettings(values);
      const copy = { ...previous };
      if (next[field]) copy[field] = next[field];
      else delete copy[field];
      return copy;
    });
  };

  const markTouched = (field) => {
    setTouched((previous) => (previous[field] ? previous : { ...previous, [field]: true }));
    // Validate on blur too — revalidateField reads `touched` from closure, so
    // set it through the functional update above and validate directly here.
    setErrors((previous) => {
      const next = validateProfileSettings(currentValues);
      const copy = { ...previous };
      if (next[field]) copy[field] = next[field];
      else delete copy[field];
      return copy;
    });
  };

  const focusFirstInvalid = (fieldErrors) => {
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (!first) return;
    document.getElementById(FIELD_IDS[first])?.focus();
  };

  const ariaFor = (field) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${FIELD_IDS[field]}-message` : undefined,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;
    // Disabled Save buttons do not block Enter-key submission from a pristine
    // form — guard here so an untouched form never fires a no-op PATCH.
    if (isPristine) return;

    const values = currentValues;
    const fieldErrors = validateProfileSettings(values);
    setSubmitAttempted(true);

    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      focusFirstInvalid(fieldErrors);
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setErrors({});
    try {
      const res = await updateMyProfile(buildProfilePayload(values));
      const updated = res.data?.user || res.data;
      if (updated) {
        const nextValues = valuesFromProfile(updated);
        setName(nextValues.name);
        setBio(nextValues.bio);
        setLocation(nextValues.location);
        setEducation(nextValues.education);
        setAvatar(nextValues.avatar);
        setInterests(nextValues.interests);
        setSkills(nextValues.skills);
        setLearningGoals(nextValues.learningGoals);
        setSavedValues(nextValues);
        setUser(updated);
      } else {
        // No user echoed back: treat the just-saved values as the baseline.
        setSavedValues(values);
      }
      setTouched({});
      setSubmitAttempted(false);
      toast.success("Profile updated!");
    } catch (err) {
      const mapped = serverFieldErrors(err);
      if (mapped) {
        setErrors(mapped);
        // Focus after this tick: synchronously here the target is still
        // disabled (saving clears in `finally`), and disabled controls
        // refuse focus — in browsers and jsdom alike.
        queueMicrotask(() => focusFirstInvalid(mapped));
      } else {
        toast.error(err.response?.data?.message || "Unable to save profile. Please try again.");
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="h-8 w-48 animate-pulse rounded-md bg-surface-sunken" />
        <div className="mt-6 space-y-3">
          <div className="h-11 w-full animate-pulse rounded-md bg-surface-sunken" />
          <div className="h-11 w-full animate-pulse rounded-md bg-surface-sunken" />
          <div className="h-32 w-full animate-pulse rounded-md bg-surface-sunken" />
        </div>
        <div className="mt-6 flex justify-center">
          <Loader2 size={22} className="animate-spin text-brand" aria-label="Loading settings" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <PageIntro
          title="Profile settings"
          description="How you appear to other members across contributions, Circles and competitions."
        />
        <Surface className="mt-6">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <TriangleAlert size={20} className="mt-0.5 shrink-0 text-danger" aria-hidden="true" />
              <div>
                <p className="text-[14px] font-semibold text-ink">Unable to load your profile</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-ink-muted">
                  Your details could not be loaded, so the form is unavailable. Check your
                  connection and try again.
                </p>
              </div>
            </div>
            <Button variant="primary" onClick={() => loadProfile()}>
              Retry
            </Button>
          </div>
        </Surface>
      </div>
    );
  }

  return (
    <div>
      <PageIntro
        title="Profile settings"
        description="How you appear to other members across contributions, Circles and competitions."
        actions={
          <Button
            type="submit"
            form="profile-settings"
            variant="primary"
            icon={Save}
            loading={saving}
            disabled={saveDisabled}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        }
      />

      <form id="profile-settings" onSubmit={handleSubmit} className="mt-6 space-y-8" noValidate>
        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Identity
          </h2>
          <Surface className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Full name"
                htmlFor="settings-name"
                required
                error={errors.name}
                counter={`${name.trim().length}/${PROFILE_LIMITS.name.max}`}
              >
                <TextInput
                  id="settings-name"
                  value={name}
                  disabled={formDisabled}
                  {...ariaFor("name")}
                  onChange={(event) => {
                    setName(event.target.value);
                    revalidateField("name", event.target.value);
                  }}
                  onBlur={() => markTouched("name")}
                  minLength={2}
                  maxLength={50}
                />
              </Field>
              <Field label="Email" htmlFor="settings-email" hint="Email cannot be changed here.">
                <TextInput
                  id="settings-email"
                  type="email"
                  value={email}
                  readOnly
                  className="cursor-not-allowed text-ink-muted"
                />
              </Field>
            </div>

            <Field
              label="Bio"
              htmlFor="settings-bio"
              error={errors.bio}
              counter={`${bio.trim().length}/${PROFILE_LIMITS.bio.max}`}
            >
              <TextArea
                id="settings-bio"
                value={bio}
                disabled={formDisabled}
                {...ariaFor("bio")}
                onChange={(event) => {
                  setBio(event.target.value);
                  revalidateField("bio", event.target.value);
                }}
                onBlur={() => markTouched("bio")}
                maxLength={300}
                rows={3}
                placeholder="What you work on and what you are learning"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Location"
                htmlFor="settings-location"
                error={errors.location}
                counter={`${location.trim().length}/${PROFILE_LIMITS.location.max}`}
              >
                <TextInput
                  id="settings-location"
                  value={location}
                  disabled={formDisabled}
                  {...ariaFor("location")}
                  onChange={(event) => {
                    setLocation(event.target.value);
                    revalidateField("location", event.target.value);
                  }}
                  onBlur={() => markTouched("location")}
                  maxLength={100}
                  placeholder="City, Country"
                />
              </Field>
              <Field
                label="Education"
                htmlFor="settings-education"
                error={errors.education}
                counter={`${education.trim().length}/${PROFILE_LIMITS.education.max}`}
              >
                <TextInput
                  id="settings-education"
                  value={education}
                  disabled={formDisabled}
                  {...ariaFor("education")}
                  onChange={(event) => {
                    setEducation(event.target.value);
                    revalidateField("education", event.target.value);
                  }}
                  onBlur={() => markTouched("education")}
                  maxLength={150}
                  placeholder="University / degree"
                />
              </Field>
            </div>

            <Field
              label="Avatar URL"
              htmlFor="settings-avatar"
              hint="A direct link to a square image works best."
              error={errors.avatar}
              counter={`${avatar.trim().length}/${PROFILE_LIMITS.avatar.max}`}
            >
              <TextInput
                id="settings-avatar"
                type="url"
                value={avatar}
                disabled={formDisabled}
                {...ariaFor("avatar")}
                onChange={(event) => {
                  setAvatar(event.target.value);
                  revalidateField("avatar", event.target.value);
                }}
                onBlur={() => markTouched("avatar")}
                placeholder="https://example.com/avatar.jpg"
                className="truncate"
              />
            </Field>
          </Surface>
        </section>

        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Skills and interests
          </h2>
          <Surface className="space-y-5">
            <ChipInput
              id="settings-skills"
              label="Skills"
              description="Used to place you in relevant Circles."
              items={skills}
              setItems={(items) => {
                setSkills(items);
                revalidateField("skills", items);
              }}
              onBlur={() => markTouched("skills")}
              placeholder="e.g. JavaScript"
              max={PROFILE_LIMITS.skills.maxItems}
              disabled={formDisabled}
              error={errors.skills}
              counter={`${skills.length}/${PROFILE_LIMITS.skills.maxItems}`}
            />
            <ChipInput
              id="settings-interests"
              label="Interests"
              description="Topics you want to see more of."
              items={interests}
              setItems={(items) => {
                setInterests(items);
                revalidateField("interests", items);
              }}
              onBlur={() => markTouched("interests")}
              placeholder="e.g. Machine learning"
              max={PROFILE_LIMITS.interests.maxItems}
              disabled={formDisabled}
              error={errors.interests}
              counter={`${interests.length}/${PROFILE_LIMITS.interests.maxItems}`}
            />
            <ChipInput
              id="settings-goals"
              label="Learning goals"
              description="What you want to achieve next."
              items={learningGoals}
              setItems={(items) => {
                setLearningGoals(items);
                revalidateField("learningGoals", items);
              }}
              onBlur={() => markTouched("learningGoals")}
              placeholder="e.g. Master system design"
              max={PROFILE_LIMITS.learningGoals.maxItems}
              disabled={formDisabled}
              error={errors.learningGoals}
              counter={`${learningGoals.length}/${PROFILE_LIMITS.learningGoals.maxItems}`}
            />
          </Surface>
        </section>

        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            Account
          </h2>
          <div className="divide-y divide-line border-y border-line">
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Signed in as</p>
                <p className="text-[12.5px] text-ink-muted">{email || user?.email}</p>
              </div>
              <span className="text-[12px] font-medium capitalize text-ink-muted">
                {user?.role || "member"}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-[13.5px] font-semibold text-ink">Account status</p>
                <p className="text-[12.5px] text-ink-muted">
                  {user?.accountStatus || "active"}
                </p>
              </div>
              <Button to="/login" variant="secondary" size="sm">
                Switch account
              </Button>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
          {isPristine && !saving && (
            <span className="text-[12.5px] text-ink-faint">No changes to save</span>
          )}
          <Button
            type="submit"
            variant="primary"
            icon={Save}
            loading={saving}
            disabled={saveDisabled}
          >
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

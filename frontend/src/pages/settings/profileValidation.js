/**
 * Client-side validation for the Profile Settings form.
 *
 * Mirrors the backend schema in `backend/src/validators/user.validator.js`
 * exactly — do not tighten rules here — so anything the form accepts is also
 * accepted by `PATCH /api/users/me`, and vice versa. Returns a map of
 * field name -> message; an empty object means the values are valid.
 */

export const PROFILE_LIMITS = {
  name: { min: 2, max: 50 },
  bio: { max: 300 },
  location: { max: 100 },
  education: { max: 150 },
  avatar: { max: 2048 },
  skills: { maxItems: 20, maxItemLength: 50 },
  interests: { maxItems: 15, maxItemLength: 50 },
  learningGoals: { maxItems: 10, maxItemLength: 150 },
};

const AVATAR_PATTERN = /^https?:\/\/.+/i;

function validateChipList(items, { maxItems, maxItemLength }, label, plural) {
  const list = items || [];
  if (list.length > maxItems) {
    return `You can add up to ${maxItems} ${plural}.`;
  }
  const singular = label.toLowerCase().replace(/s$/, "");
  const empty = list.find((item) => typeof item !== "string" || item.trim().length === 0);
  if (empty !== undefined) {
    return `Each ${singular} needs at least 1 character.`;
  }
  const tooLong = list.find((item) => item.trim().length > maxItemLength);
  if (tooLong !== undefined) {
    return `Each ${singular} must be ${maxItemLength} characters or fewer.`;
  }
  return null;
}

/**
 * Validate a single field value. Chip fields take an array; every other field
 * takes a string. Returns "" when valid, otherwise the inline message.
 */
export function validateProfileField(field, value) {
  const values = {
    name: "",
    bio: "",
    location: "",
    education: "",
    avatar: "",
    skills: [],
    interests: [],
    learningGoals: [],
    [field]: value,
  };
  // Name is required, so an empty placeholder is needed for other fields.
  if (field !== "name") values.name = "Valid Name";
  return validateProfileSettings(values)[field] || "";
}

export function validateProfileSettings(values) {
  const errors = {};
  const name = (values.name || "").trim();
  const bio = (values.bio || "").trim();
  const location = (values.location || "").trim();
  const education = (values.education || "").trim();
  const avatar = (values.avatar || "").trim();

  if (name.length < PROFILE_LIMITS.name.min) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > PROFILE_LIMITS.name.max) {
    errors.name = "Name cannot exceed 50 characters.";
  }

  if (bio.length > PROFILE_LIMITS.bio.max) {
    errors.bio = "Bio cannot exceed 300 characters.";
  }

  if (location.length > PROFILE_LIMITS.location.max) {
    errors.location = "Location cannot exceed 100 characters.";
  }

  if (education.length > PROFILE_LIMITS.education.max) {
    errors.education = "Education cannot exceed 150 characters.";
  }

  if (avatar.length > PROFILE_LIMITS.avatar.max) {
    errors.avatar = "Avatar URL cannot exceed 2048 characters.";
  } else if (avatar && !AVATAR_PATTERN.test(avatar)) {
    errors.avatar = "Avatar must be a valid HTTP or HTTPS URL.";
  }

  const skillsError = validateChipList(values.skills, PROFILE_LIMITS.skills, "Skills", "skills");
  if (skillsError) errors.skills = skillsError;

  const interestsError = validateChipList(values.interests, PROFILE_LIMITS.interests, "Interests", "interests");
  if (interestsError) errors.interests = interestsError;

  const goalsError = validateChipList(values.learningGoals, PROFILE_LIMITS.learningGoals, "Learning goals", "learning goals");
  if (goalsError) errors.learningGoals = goalsError;

  return errors;
}

/**
 * Build the flat, trimmed `PATCH /api/users/me` payload from form values.
 * Shared by the submit handler and the pristine-form comparison so both
 * always agree on what "changed" means.
 */
export function buildProfilePayload(values = {}) {
  const trimList = (items) =>
    (items || []).map((item) => (typeof item === "string" ? item.trim() : item));
  return {
    name: (values.name || "").trim(),
    bio: (values.bio || "").trim(),
    location: (values.location || "").trim(),
    education: (values.education || "").trim(),
    avatar: (values.avatar || "").trim(),
    interests: trimList(values.interests),
    skills: trimList(values.skills),
    learningGoals: trimList(values.learningGoals),
  };
}

export default validateProfileSettings;

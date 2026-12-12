import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Check,
  GraduationCap,
  MapPin,
  Plus,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { getMyProfile, updateMyProfile } from "../../services/userService";
import useAuthStore from "../../store/authStore";

const INTEREST_OPTIONS = [
  "Artificial Intelligence",
  "Web Development",
  "Machine Learning",
  "Data Science",
  "Cloud Computing",
  "Cybersecurity",
  "UI/UX Design",
  "Open Source",
  "Entrepreneurship",
  "Mobile Development",
];

const SKILL_OPTIONS = [
  "JavaScript",
  "React",
  "Python",
  "Java",
  "Node.js",
  "MongoDB",
  "SQL",
  "TensorFlow",
  "Figma",
  "Git",
];

function TagInput({
  label,
  description,
  items,
  setItems,
  suggestions,
  placeholder,
}) {
  const [value, setValue] = useState("");

  const addItem = (item) => {
    const cleanItem = item.trim();

    if (!cleanItem) return;

    if (
      items.some(
        (existing) => existing.toLowerCase() === cleanItem.toLowerCase(),
      )
    ) {
      toast.error("This item is already added.");
      return;
    }

    if (items.length >= 15) {
      toast.error("You can add up to 15 items.");
      return;
    }

    setItems([...items, cleanItem]);
    setValue("");
  };

  const removeItem = (item) => {
    setItems(items.filter((existing) => existing !== item));
  };

  return (
    <section>
      <div className="mb-3">
        <h3 className="font-semibold text-[#101B35]">{label}</h3>
        <p className="text-xs text-[#64748B] mt-1">{description}</p>
      </div>

      <div className="flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem(value);
            }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-sm outline-none focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
        />

        <button
          type="button"
          onClick={() => addItem(value)}
          className="rounded-xl bg-[#EEF3FF] px-4 text-[#386BFF] hover:bg-[#E1E9FF]"
          aria-label={`Add ${label}`}
        >
          <Plus size={20} />
        </button>
      </div>

      {suggestions?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-3">
          {suggestions.map((suggestion) => {
            const selected = items.some(
              (item) => item.toLowerCase() === suggestion.toLowerCase(),
            );

            return (
              <button
                key={suggestion}
                type="button"
                disabled={selected}
                onClick={() => addItem(suggestion)}
                className={`rounded-full border px-3 py-1.5 text-xs transition ${
                  selected
                    ? "border-[#386BFF] bg-[#EEF3FF] text-[#386BFF]"
                    : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#386BFF] hover:text-[#386BFF]"
                }`}
              >
                {selected ? "✓ " : "+ "}
                {suggestion}
              </button>
            );
          })}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-2 rounded-full bg-[#EEF3FF] px-3 py-2 text-xs font-medium text-[#2858E8]"
            >
              {item}
              <button
                type="button"
                onClick={() => removeItem(item)}
                aria-label={`Remove ${item}`}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

function ProfileSetup() {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    bio: "",
    location: "",
    education: "",
    interests: [],
    skills: [],
    learningGoals: [],
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await getMyProfile();
        const user = response.data.user;

        setForm({
          bio: user.profile?.bio || "",
          location: user.profile?.location || "",
          education: user.profile?.education || "",
          interests: user.profile?.interests || [],
          skills: user.profile?.skills || [],
          learningGoals: user.profile?.learningGoals || [],
        });
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Unable to load your profile.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.interests.length === 0) {
      toast.error("Please add at least one interest.");
      return;
    }

    if (form.skills.length === 0) {
      toast.error("Please add at least one skill.");
      return;
    }

    try {
      setSaving(true);

      const response = await updateMyProfile(form);
      const updatedUser = response.data.user;

      setUser(updatedUser);

      toast.success("Your profile has been saved!");
      navigate("/feed");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#386BFF] border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <div className="text-center mb-8">
          <img
            src="/ConnectMinds-logo.svg"
            alt="ConnectMinds"
            className="h-12 w-auto mx-auto"
          />

          <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#EEF3FF] px-4 py-2 text-xs font-semibold text-[#386BFF]">
            <Sparkles size={15} />
            LET'S GET TO KNOW YOU
          </div>

          <h1 className="mt-4 text-3xl sm:text-4xl font-bold tracking-tight text-[#101B35]">
            Build your profile
          </h1>

          <p className="mt-3 text-sm text-[#64748B]">
            Tell the community about yourself, your skills and what you want to
            learn.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#E8EDF5] bg-white p-6 sm:p-9 shadow-[0_12px_45px_rgba(16,27,53,0.06)] space-y-8"
        >
          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-xl bg-[#EEF3FF] p-3 text-[#386BFF]">
                <UserRound size={21} />
              </div>
              <div>
                <h2 className="font-bold text-[#101B35]">About you</h2>
                <p className="text-xs text-[#64748B]">
                  Introduce yourself to the community.
                </p>
              </div>
            </div>

            <label className="block text-sm font-semibold text-[#101B35] mb-2">
              Short bio
            </label>
            <textarea
              name="bio"
              value={form.bio}
              onChange={handleChange}
              maxLength={300}
              rows={4}
              placeholder="Tell us about yourself, your interests and what you do..."
              className="w-full resize-none rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-sm outline-none focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
            />
            <p className="text-right text-xs text-[#94A3B8] mt-1">
              {form.bio.length}/300
            </p>
          </section>

          <section className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#101B35] mb-2">
                <MapPin size={16} className="text-[#386BFF]" />
                Location
              </label>
              <input
                name="location"
                value={form.location}
                onChange={handleChange}
                maxLength={100}
                placeholder="e.g. Coimbatore, India"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-sm outline-none focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#101B35] mb-2">
                <GraduationCap size={17} className="text-[#386BFF]" />
                Education
              </label>
              <input
                name="education"
                value={form.education}
                onChange={handleChange}
                maxLength={150}
                placeholder="e.g. Computer Science"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-4 py-3 text-sm outline-none focus:border-[#386BFF] focus:ring-4 focus:ring-[#386BFF]/10"
              />
            </div>
          </section>

          <div className="border-t border-[#EEF1F6]" />

          <TagInput
            label="Your interests"
            description="What topics are you passionate about?"
            items={form.interests}
            setItems={(items) =>
              setForm((previous) => ({ ...previous, interests: items }))
            }
            suggestions={INTEREST_OPTIONS}
            placeholder="Add an interest..."
          />

          <div className="border-t border-[#EEF1F6]" />

          <TagInput
            label="Your skills"
            description="What technologies or skills do you know?"
            items={form.skills}
            setItems={(items) =>
              setForm((previous) => ({ ...previous, skills: items }))
            }
            suggestions={SKILL_OPTIONS}
            placeholder="Add a skill..."
          />

          <div className="border-t border-[#EEF1F6]" />

          <TagInput
            label="Learning goals"
            description="What would you like to learn or achieve next?"
            items={form.learningGoals}
            setItems={(items) =>
              setForm((previous) => ({ ...previous, learningGoals: items }))
            }
            suggestions={[]}
            placeholder="e.g. Master system design"
          />

          <div className="rounded-xl bg-[#F7F9FC] p-4 flex gap-3">
            <BookOpen size={20} className="shrink-0 text-[#386BFF]" />
            <p className="text-xs leading-5 text-[#64748B]">
              Your interests and skills will help ConnectMinds discover people
              with similar goals and recommend relevant learning circles.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#386BFF] px-5 py-4 font-semibold text-white shadow-lg shadow-[#386BFF]/20 transition hover:bg-[#2858E8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? (
              "Saving profile..."
            ) : (
              <>
                Save and Continue
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#94A3B8]">
          Connect. Share. Inspire. Grow.
        </p>
      </div>
    </div>
  );
}

export default ProfileSetup;

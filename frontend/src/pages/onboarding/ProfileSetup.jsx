import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { getMyProfile, updateMyProfile } from "../../services/userService";
import useAuthStore from "../../store/authStore";
import AuthShell from "../../components/auth/AuthShell";
import ChipInput from "../../components/ui/ChipInput";
import Button from "../../components/ui/Button";
import Surface from "../../components/ui/Surface";
import { Field, TextArea, TextInput } from "../../components/ui/Field";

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
        toast.error(error.response?.data?.message || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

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
      setUser(response.data.user);
      toast.success("Your profile has been saved!");
      navigate("/feed");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-muted">
        <Loader2 size={26} className="animate-spin text-brand" aria-label="Loading profile" />
      </div>
    );
  }

  return (
    <AuthShell
      title="Build your profile"
      description="Skills and interests decide which Circles and contributors ConnectMinds surfaces for you."
      width="max-w-[46rem]"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <section>
          <h2 className="mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
            About you
          </h2>
          <div className="space-y-4">
            <Field
              label="Short bio"
              htmlFor="bio"
              counter={`${form.bio.length}/300`}
            >
              <TextArea
                id="bio"
                name="bio"
                value={form.bio}
                onChange={handleChange}
                maxLength={300}
                rows={4}
                placeholder="What you work on and what you are learning"
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Location" htmlFor="location">
                <TextInput
                  id="location"
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="Coimbatore, India"
                />
              </Field>
              <Field label="Education" htmlFor="education">
                <TextInput
                  id="education"
                  name="education"
                  value={form.education}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="B.E. Computer Science"
                />
              </Field>
            </div>
          </div>
        </section>

        <Surface tone="sunken" className="space-y-5">
          <ChipInput
            id="interests"
            label="Your interests"
            description="Topics you want to read and discuss."
            items={form.interests}
            setItems={(items) => setForm((previous) => ({ ...previous, interests: items }))}
            suggestions={INTEREST_OPTIONS}
            placeholder="Add an interest"
          />

          <ChipInput
            id="skills"
            label="Your skills"
            description="What you can already help others with."
            items={form.skills}
            setItems={(items) => setForm((previous) => ({ ...previous, skills: items }))}
            suggestions={SKILL_OPTIONS}
            placeholder="Add a skill"
          />

          <ChipInput
            id="learning-goals"
            label="Learning goals"
            description="What you want to learn or achieve next."
            items={form.learningGoals}
            setItems={(items) => setForm((previous) => ({ ...previous, learningGoals: items }))}
            suggestions={[]}
            placeholder="Master system design"
            max={10}
          />
        </Surface>

        <Button type="submit" variant="primary" fullWidth loading={saving} className="!h-11">
          {saving ? "Saving profile…" : "Save and continue"}
        </Button>
      </form>
    </AuthShell>
  );
}

export default ProfileSetup;

import { useState, useEffect } from 'react';
import { Save, Loader2, User, Plus, X } from 'lucide-react';
import { getMyProfile, updateMyProfile } from '../../services/userService';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

// ── Chip input ────────────────────────────────────────────────────────────────

function ChipInput({ label, items, setItems, placeholder }) {
  const [input, setInput] = useState('');

  const addItem = () => {
    const val = input.trim();
    if (!val) return;
    if (items.some((i) => i.toLowerCase() === val.toLowerCase())) {
      toast.error('Already added.');
      return;
    }
    if (items.length >= 15) {
      toast.error('Maximum 15 items allowed.');
      return;
    }
    setItems([...items, val]);
    setInput('');
  };

  const removeItem = (item) => setItems(items.filter((i) => i !== item));

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); addItem(); }
          }}
          placeholder={placeholder}
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
        />
        <button
          type="button"
          onClick={addItem}
          className="rounded-xl bg-blue-50 px-4 text-blue-600 hover:bg-blue-100 transition"
        >
          <Plus size={18} />
        </button>
      </div>
      {items.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
            >
              {item}
              <button
                type="button"
                onClick={() => removeItem(item)}
                className="rounded-full hover:text-blue-900 transition"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Settings page ─────────────────────────────────────────────────────────────

export default function Settings() {
  const { user, setUser } = useAuthStore((state) => ({
    user: state.user,
    setUser: state.setUser,
  }));

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // read-only
  const [email, setEmail] = useState('');

  // editable fields
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [education, setEducation] = useState('');
  const [avatar, setAvatar] = useState('');
  const [interests, setInterests] = useState([]);
  const [skills, setSkills] = useState([]);
  const [learningGoals, setLearningGoals] = useState([]);

  useEffect(() => {
    getMyProfile()
      .then((res) => {
        const u = res.data?.user || res.data || {};
        setEmail(u.email || '');
        setName(u.name || '');
        setBio(u.profile?.bio || '');
        setLocation(u.profile?.location || '');
        setEducation(u.profile?.education || '');
        setAvatar(u.profile?.avatar || '');
        setInterests(u.profile?.interests || []);
        setSkills(u.profile?.skills || []);
        setLearningGoals(u.profile?.learningGoals || []);
      })
      .catch(() => toast.error('Unable to load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error('Name cannot be empty.'); return; }

    setSaving(true);
    try {
      const res = await updateMyProfile({
        name: name.trim(),
        profile: {
          bio: bio.trim(),
          location: location.trim(),
          education: education.trim(),
          avatar: avatar.trim(),
          interests,
          skills,
          learningGoals,
        },
      });
      const updated = res.data?.user || res.data;
      if (updated) setUser(updated);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 size={30} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Update your public profile information.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
            <User size={20} />
          </div>
          <h2 className="font-semibold text-slate-800">Basic Information</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email (read-only) */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email <span className="text-slate-400 font-normal">(cannot be changed)</span>
            </label>
            <input
              type="email"
              value={email}
              readOnly
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500 outline-none cursor-not-allowed"
            />
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Full name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Bio</label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Tell the community about yourself..."
              className="w-full resize-none rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
            <p className="mt-1 text-xs text-slate-400 text-right">{bio.length}/500</p>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={100}
              placeholder="City, Country"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Education */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Education</label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              maxLength={150}
              placeholder="University / Degree"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Avatar URL */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Avatar URL</label>
            <input
              type="url"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* Interests */}
          <ChipInput
            label="Interests"
            items={interests}
            setItems={setInterests}
            placeholder="e.g. Machine Learning"
          />

          {/* Skills */}
          <ChipInput
            label="Skills"
            items={skills}
            setItems={setSkills}
            placeholder="e.g. JavaScript"
          />

          {/* Learning Goals */}
          <ChipInput
            label="Learning Goals"
            items={learningGoals}
            setItems={setLearningGoals}
            placeholder="e.g. Master system design"
          />

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-[#386BFF] px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

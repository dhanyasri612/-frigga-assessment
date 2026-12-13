import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

import Settings from "./Settings.jsx";
import useAuthStore from "../../store/authStore.js";
import {
  validateProfileField,
  validateProfileSettings,
} from "./profileValidation.js";

vi.mock("../../services/userService.js", () => ({
  getMyProfile: vi.fn(),
  updateMyProfile: vi.fn(),
}));

vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}));

import { getMyProfile, updateMyProfile } from "../../services/userService.js";
import toast from "react-hot-toast";

const loadedProfile = {
  _id: "user-1",
  name: "Dhanya Sri",
  email: "dhanya@example.com",
  role: "member",
  accountStatus: "active",
  profile: {
    bio: "Learning in public",
    location: "Bengaluru, India",
    education: "B.Tech Computer Science",
    avatar: "https://example.com/avatar.jpg",
    interests: ["AI"],
    skills: ["JavaScript"],
    learningGoals: ["Master system design"],
  },
};

function cloneProfile() {
  return JSON.parse(JSON.stringify(loadedProfile));
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function renderSettings() {
  render(
    <MemoryRouter>
      <Settings />
    </MemoryRouter>,
  );
  const nameInput = await screen.findByLabelText(/full name/i);
  return { nameInput };
}

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: cloneProfile(), accessToken: "token", isAuthenticated: true });
  getMyProfile.mockResolvedValue({ data: { user: cloneProfile() } });
  updateMyProfile.mockResolvedValue({ data: { user: cloneProfile() } });
});

describe("validateProfileSettings (mirrors backend updateProfileSchema)", () => {
  const valid = {
    name: "Dhanya Sri",
    bio: "x".repeat(300),
    location: "Bengaluru, India",
    education: "B.Tech Computer Science",
    avatar: "https://example.com/avatar.png",
    skills: ["JavaScript", "React"],
    interests: ["AI"],
    learningGoals: ["Master system design"],
  };

  it("accepts a fully valid profile including a 300-character bio", () => {
    expect(validateProfileSettings(valid)).toEqual({});
  });

  it("accepts empty optional fields (clearing a field stays valid)", () => {
    expect(
      validateProfileSettings({
        ...valid,
        bio: "",
        location: "",
        education: "",
        avatar: "",
        skills: [],
        interests: [],
        learningGoals: [],
      }),
    ).toEqual({});
  });

  it("rejects a name shorter than 2 or longer than 50 characters", () => {
    expect(validateProfileField("name", "A")).toMatch(/at least 2/);
    expect(validateProfileField("name", "   ")).toMatch(/at least 2/);
    expect(validateProfileField("name", "x".repeat(51))).toMatch(/cannot exceed 50/);
    expect(validateProfileField("name", "x".repeat(2))).toBe("");
    expect(validateProfileField("name", "x".repeat(50))).toBe("");
  });

  it("rejects bio/location/education over their limits, allows exact limits", () => {
    expect(validateProfileField("bio", "x".repeat(301))).toMatch(/cannot exceed 300/);
    expect(validateProfileField("bio", "x".repeat(300))).toBe("");
    expect(validateProfileField("location", "x".repeat(101))).toMatch(/cannot exceed 100/);
    expect(validateProfileField("location", "x".repeat(100))).toBe("");
    expect(validateProfileField("education", "x".repeat(151))).toMatch(/cannot exceed 150/);
    expect(validateProfileField("education", "x".repeat(150))).toBe("");
  });

  it("rejects non-http(s) avatar URLs and over-long avatar URLs", () => {
    expect(validateProfileField("avatar", "not-a-url")).toMatch(/valid HTTP or HTTPS/);
    expect(validateProfileField("avatar", "ftp://example.com/a.jpg")).toMatch(/valid HTTP or HTTPS/);
    expect(validateProfileField("avatar", "")).toBe("");
    expect(validateProfileField("avatar", "http://example.com/a.jpg")).toBe("");
    expect(validateProfileField("avatar", `https://example.com/${"a".repeat(2048)}`)).toMatch(
      /cannot exceed 2048/,
    );
  });

  it("rejects chip groups over count limits and items over length limits", () => {
    expect(validateProfileField("skills", Array(21).fill("JavaScript"))).toMatch(/up to 20 skills/);
    expect(validateProfileField("skills", Array(20).fill("JavaScript"))).toBe("");
    expect(validateProfileField("skills", ["x".repeat(51)])).toMatch(/skill must be 50/);
    expect(validateProfileField("interests", Array(16).fill("AI"))).toMatch(/up to 15 interests/);
    expect(validateProfileField("interests", ["x".repeat(51)])).toMatch(/interest must be 50/);
    expect(validateProfileField("learningGoals", Array(11).fill("Goal"))).toMatch(
      /up to 10 learning goals/,
    );
    expect(validateProfileField("learningGoals", ["x".repeat(151)])).toMatch(
      /learning goal must be 150/,
    );
    expect(validateProfileField("learningGoals", ["x".repeat(150)])).toBe("");
  });
});

describe("Settings form UX", () => {
  it("populates the form from the loaded profile and disables Save while pristine", async () => {
    const { nameInput } = await renderSettings();

    expect(nameInput).toHaveValue("Dhanya Sri");
    expect(screen.getByLabelText(/bio/i)).toHaveValue("Learning in public");
    expect(screen.getByLabelText(/location/i)).toHaveValue("Bengaluru, India");
    expect(screen.getByLabelText(/avatar url/i)).toHaveValue("https://example.com/avatar.jpg");
    expect(screen.getByText(/no changes to save/i)).toBeInTheDocument();
    for (const button of screen.getAllByRole("button", { name: /save changes/i })) {
      expect(button).toBeDisabled();
    }
  });

  it("shows an inline error, focuses the field, and does not call the API for an invalid name", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();

    await user.clear(nameInput);
    await user.type(nameInput, "A");

    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    expect(await screen.findByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveAttribute("aria-describedby", "settings-name-message");
    expect(nameInput).toHaveFocus();
    expect(updateMyProfile).not.toHaveBeenCalled();
  });

  it("shows an inline avatar error and allows clearing the error by fixing the value", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    const avatarInput = screen.getByLabelText(/avatar url/i);

    // The name field holds the loaded "Dhanya Sri" here; keep it valid so the
    // avatar is the only (and therefore focused) invalid field.
    expect(nameInput).toHaveValue("Dhanya Sri");

    await user.clear(avatarInput);
    await user.type(avatarInput, "not-a-url");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    expect(
      await screen.findByText(/avatar must be a valid http or https url/i),
    ).toBeInTheDocument();
    expect(avatarInput).toHaveFocus();
    expect(updateMyProfile).not.toHaveBeenCalled();

    await user.clear(avatarInput);
    await user.type(avatarInput, "https://example.com/new.jpg");

    await waitFor(() => {
      expect(screen.queryByText(/avatar must be a valid http or https url/i)).not.toBeInTheDocument();
    });
    expect(avatarInput).not.toHaveAttribute("aria-invalid", "true");
  });

  it("locks every control while saving and sends exactly one trimmed payload on duplicate submits", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    const pending = deferred();
    updateMyProfile.mockReturnValueOnce(pending.promise);

    await user.clear(nameInput);
    await user.clear(nameInput);
    await user.click(nameInput);
    await user.keyboard("{Control>}a{/Control}");
    await user.type(nameInput, "  Updated Name  ");
    const saveButtons = screen.getAllByRole("button", { name: /save changes/i });
    await user.click(saveButtons[1]);
    await user.click(saveButtons[1]);

    expect(updateMyProfile).toHaveBeenCalledTimes(1);
    expect(updateMyProfile).toHaveBeenCalledWith({
      name: "Updated Name",
      bio: "Learning in public",
      location: "Bengaluru, India",
      education: "B.Tech Computer Science",
      avatar: "https://example.com/avatar.jpg",
      interests: ["AI"],
      skills: ["JavaScript"],
      learningGoals: ["Master system design"],
    });

    const savingButtons = await screen.findAllByRole("button", { name: /saving/i });
    expect(savingButtons).toHaveLength(2);
    for (const button of savingButtons) {
      expect(button).toBeDisabled();
    }
    expect(nameInput).toBeDisabled();
    expect(screen.getByLabelText(/bio/i)).toBeDisabled();
    expect(screen.getByLabelText(/location/i)).toBeDisabled();
    expect(screen.getByLabelText(/education/i)).toBeDisabled();
    expect(screen.getByLabelText(/avatar url/i)).toBeDisabled();
    expect(document.getElementById("settings-skills")).toBeDisabled();
    expect(document.getElementById("settings-interests")).toBeDisabled();
    expect(document.getElementById("settings-goals")).toBeDisabled();
    expect(screen.getByRole("button", { name: /add skills/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /add interests/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /add learning goals/i })).toBeDisabled();
    // The Account section link is not a form control and stays usable.
    expect(screen.getByRole("link", { name: /switch account/i })).toBeInTheDocument();

    pending.resolve({ data: { user: cloneProfile() } });
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Profile updated!");
    });
  });

  it("applies the returned user to the Zustand store and shows a success toast", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    const updated = cloneProfile();
    updated.name = "New Name";
    updateMyProfile.mockResolvedValueOnce({ data: { user: updated } });

    await user.clear(nameInput);
    await user.type(nameInput, "New Name");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    await waitFor(() => {
      expect(useAuthStore.getState().user.name).toBe("New Name");
    });
    expect(toast.success).toHaveBeenCalledWith("Profile updated!");
    expect(toast.error).not.toHaveBeenCalled();

    // After saving, the form is pristine again.
    await waitFor(() => {
      for (const button of screen.getAllByRole("button", { name: /save changes/i })) {
        expect(button).toBeDisabled();
      }
    });
  });

  it("maps a server 400 errors[] response onto the matching field", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    updateMyProfile.mockRejectedValueOnce({
      response: {
        status: 400,
        data: {
          success: false,
          message: "Validation failed",
          errors: [
            { field: "bio", message: "Bio cannot exceed 300 characters." },
            { field: "unknownField", message: "ignored" },
          ],
        },
      },
    });

    await user.type(nameInput, " Changed");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    expect(await screen.findByText(/bio cannot exceed 300 characters/i)).toBeInTheDocument();
    expect(screen.queryByText(/validation failed/i)).not.toBeInTheDocument();
    expect(toast.error).not.toHaveBeenCalled();
    expect(nameInput).not.toBeDisabled();
  });

  it("shows a generic failure toast, re-enables the form, and keeps entered values", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    updateMyProfile.mockRejectedValueOnce({
      response: { status: 500, data: { message: "Internal server error" } },
    });

    await user.type(nameInput, " Changed");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Internal server error");
    });
    expect(nameInput).not.toBeDisabled();
    expect(nameInput).toHaveValue("Dhanya Sri Changed");
    for (const button of screen.getAllByRole("button", { name: /save changes/i })) {
      expect(button).not.toBeDisabled();
    }
  });

  it("shows a retry panel instead of an editable blank form when loading fails, and retry repopulates it", async () => {
    const user = userEvent.setup();
    getMyProfile
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValue({ data: { user: cloneProfile() } });

    render(
      <MemoryRouter>
        <Settings />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/unable to load your profile/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(await screen.findByLabelText(/full name/i)).toHaveValue("Dhanya Sri");
    expect(getMyProfile).toHaveBeenCalledTimes(2);
  });

  it("does not submit a pristine form via Enter in a text field", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();

    await user.type(nameInput, "{enter}");

    expect(updateMyProfile).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("validates on blur once a field is touched, without a submit", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();

    await user.clear(nameInput);
    await user.type(nameInput, "A");
    // No error yet: invalid but untouched (blur validation is the trigger).
    expect(screen.queryByText(/name must be at least 2 characters/i)).not.toBeInTheDocument();

    await user.tab();

    expect(await screen.findByText(/name must be at least 2 characters/i)).toBeInTheDocument();
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(updateMyProfile).not.toHaveBeenCalled();
  });

  it("maps a server chip-item error (skills.2) onto the Skills field", async () => {
    const user = userEvent.setup();
    const { nameInput } = await renderSettings();
    updateMyProfile.mockRejectedValueOnce({
      response: {
        status: 400,
        data: {
          success: false,
          message: "Validation failed",
          errors: [{ field: "skills.2", message: "String must contain at most 50 character(s)" }],
        },
      },
    });

    await user.type(nameInput, " Changed");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    expect(
      await screen.findByText(/string must contain at most 50 character/i),
    ).toBeInTheDocument();
    const skillsInput = document.getElementById("settings-skills");
    expect(skillsInput).toHaveAttribute("aria-invalid", "true");
    // Focus moves programmatically once the mapped error renders (async).
    await waitFor(() => {
      expect(skillsInput).toHaveFocus();
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows an inline error and focus for an over-limit chip group from the loaded profile", async () => {
    const user = userEvent.setup();
    const overLimit = cloneProfile();
    overLimit.profile.skills = Array.from({ length: 21 }, (_, i) => `Skill ${i + 1}`);
    getMyProfile.mockReset();
    getMyProfile.mockResolvedValue({ data: { user: overLimit } });
    await renderSettings();

    // Make an unrelated change so Save enables, then submit: the client mirror
    // must surface the chip error inline and focus the skills input.
    const nameInput = screen.getByLabelText(/full name/i);
    await user.type(nameInput, " Changed");
    await user.click(screen.getAllByRole("button", { name: /save changes/i })[0]);

    expect(await screen.findByText(/up to 20 skills/i)).toBeInTheDocument();
    const skillsInput = document.getElementById("settings-skills");
    expect(skillsInput).toHaveAttribute("aria-invalid", "true");
    expect(skillsInput).toHaveFocus();
    expect(updateMyProfile).not.toHaveBeenCalled();
  });
});

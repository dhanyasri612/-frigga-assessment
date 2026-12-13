import mongoose from "mongoose";

const expertiseLevelSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    level: {
      type: String,
      required: true,
      enum: ["beginner", "intermediate", "advanced", "expert"],
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    accountStatus: {
      type: String,
      enum: ["active", "suspended", "deleted"],
      default: "active",
    },

    seedTag: {
      type: String,
      enum: ["connectminds-demo-users-v1"],
      select: false,
    },

    profile: {
      bio: {
        type: String,
        maxlength: 300,
        default: "",
      },

      avatar: {
        type: String,
        default: "",
      },

      interests: {
        type: [String],
        default: [],
      },

      skills: {
        type: [String],
        default: [],
      },

      learningGoals: {
        type: [String],
        default: [],
      },

      teachingTopics: {
        type: [{ type: String, trim: true, maxlength: 50 }],
        default: [],
      },

      expertiseLevels: {
        type: [expertiseLevelSchema],
        default: [],
      },

      location: {
        type: String,
        maxlength: 100,
        default: "",
      },

      education: {
        type: String,
        maxlength: 150,
        default: "",
      },
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },

    emailVerificationLastSentAt: {
      type: Date,
      default: null,
    },

    passwordResetLastSentAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const User = mongoose.model("User", userSchema);

export default User;

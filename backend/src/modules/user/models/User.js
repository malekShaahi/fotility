import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import validator from "validator";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      unique: true,
      required: true,
      minLength: [3, "Your username is less than 3 characters long."],
      maxLength: [12, "Your username is longer than 12 characters."],
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minLength: [6, "Your password is less than 6 characters long."],
      trim: true,
      select: false,
    },
    theme: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theme",
    },
    players: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "PlayerInfo",
      },
    ],
    teams: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "TeamInfo",
      },
    ],
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      validate: [validator.isEmail, "invalid Email"],
    },
    xp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    role: {
      type: String,
      required: true,
      default: "user",
      enum: ["admin", "premium", "user"],
    },
    userPic: {
      type: String,
      default: "defualt-logo.png",
    },
    passwordResetToken: String,
    passwordResetExpires: Date,
    status: {
      type: String,
      enum: ["active", "banned", "deleted"],
      default: "active",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerifiedToken: String,
    isEmailVerifiedExpires: Date,
    sessions: [
      {
        tokenHash: {
          type: String,
          select: false,
        },
        browser: {
          name: String,
          version: String,
        },
        os: {
          name: String,
        },
        device: {
          model: String,
        },
        ip: String,
        createdAt: {
          type: Date,
          default: Date.now(),
        },
      },
    ],
  },
  { timestamps: true },
);

userSchema
  .virtual("passwordConfrim")
  .set(function (value) {
    this._passwordConfrim = value;
  })
  .get(function () {
    return this._passwordConfrim;
  });

userSchema.pre("validate", function () {
  if (this.password !== this._passwordConfrim)
    this.invalidate(
      "passwordConfrim",
      "The password does not match the confirmation.",
    );
});

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.correctPassword = async function (
  candidatePasswoed,
  userPassword,
) {
  return await bcrypt.compare(candidatePasswoed, userPassword);
};

userSchema.statics.isEmailTaken = async function (email, excludeUserId) {
  const user = await this.findOne({ email, _id: { $ne: excludeUserId } });

  return !!user;
};

userSchema.statics.isNameTaken = async function (name, excludeUserId) {
  const user = await this.findOne({ name, _id: { $ne: excludeUserId } });

  return !!user;
};

export default mongoose.model("User", userSchema);

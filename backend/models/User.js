import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { isEmail } from "validator";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      unique: true,
      required: true,
      minLength: [3, "Your username is less than 3 characters long."],
      maxLength: [12, "Your username is longer than 12 characters."],
    },
    password: {
      type: String,
      required: true,
      minLength: [6, "Your password is less than 6 characters long."],
      maxLength: [24, "Your password is longer than 24 characters."],
      select: false,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      validate: [isEmail, "invalid Email"],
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

userSchema.pre("validate", function (next) {
  if (this.password !== this._passwordConfrim)
    this.invalidate(
      "passwordConfrim",
      "The password does not match the confirmation.",
    );

  next();
});

userSchema.pre("save", async function () {
  if (this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.correctPassword = async function (
  candidatePasswoed,
  userPasswird,
) {
  return await bcrypt.compare(userPasswird, candidatePasswoed);
};

export default mongoose.model("User", userSchema);

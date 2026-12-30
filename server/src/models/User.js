import mongoose from 'mongoose';

export const ROLES = Object.freeze({ USER: 'user', ADMIN: 'admin' });

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true },
    // Hidden by default so it can never leak through a query by accident.
    passwordHash: {
      type: String,
      select: false,
      // Accounts that sign in with Google have no password.
      required: function requirePassword() {
        return !this.googleId;
      },
    },
    notificationsReadAt: { type: Date },
    // Google's stable user id ("sub"); sparse so password accounts can omit it.
    googleId: { type: String, unique: true, sparse: true },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
  },
  { timestamps: true },
);

export const User = mongoose.model('User', userSchema);

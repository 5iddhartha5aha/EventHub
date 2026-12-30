import { User } from '../models/User.js';

/** Data-access for users. Keeping queries here lets services be tested/mocked in isolation. */
export const userRepository = {
  create: (data) => User.create(data),
  findByEmail: (email) => User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash'),
  findById: (id) => User.findById(id),
  setNotificationsReadAt: (id, when) => User.updateOne({ _id: id }, { notificationsReadAt: when }),
  findByGoogleId: (googleId) => User.findOne({ googleId }),

  /** Attaches a Google identity and drops the password (see authService.loginWithGoogle). */
  linkGoogle(user, googleId) {
    user.googleId = googleId;
    user.passwordHash = undefined;
    return user.save();
  },
};

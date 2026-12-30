import { useCallback, useState } from 'react';
import { GoogleLogin, GoogleOAuthProvider } from '@react-oauth/google';
import { useTheme } from '../context/ThemeContext.jsx';

/**
 * "Sign in with Google" with an "or" divider above it. Renders nothing when
 * VITE_GOOGLE_CLIENT_ID is not set, so the app works without Google configured.
 */
export default function GoogleSignInButton({ onCredential, onError }) {
  const { theme } = useTheme();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const [width, setWidth] = useState(0);
  // Google's button takes a pixel width (max 400), so match it to the form.
  const measure = useCallback((node) => {
    if (node) setWidth(Math.min(node.offsetWidth || 400, 400));
  }, []);
  if (!clientId) return null;

  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-center gap-3 text-xs font-medium uppercase text-slate-400">
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
        or
        <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      </div>
      {/* The button is a cross-origin iframe. Unless its color scheme matches the
          frame's (light), browsers paint a white box behind it in dark mode. */}
      <div
        ref={measure}
        // Round off the dark button; the light one has a border that clipping would cut.
        className={`mx-auto flex h-10 max-w-[400px] justify-center ${theme === 'dark' ? 'overflow-hidden rounded-xl' : ''}`}
        style={{ colorScheme: 'light' }}>
        <GoogleOAuthProvider clientId={clientId}>
          <GoogleLogin
            theme={theme === 'dark' ? 'filled_black' : 'outline'}
            shape="rectangular"
            size="large"
            logo_alignment="left"
            width={width || undefined}
            text="signin_with"
            onSuccess={({ credential }) => onCredential(credential)}
            onError={() => onError('Google sign-in failed. Please try again.')}
          />
        </GoogleOAuthProvider>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Mail,
  Lock,
  User,
  Phone,
  ShieldCheck,
  Award,
  Truck,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { ASSETS } from '../../lib/assets';
import { DURATION, EASE_OUT, SHAKE_KEYFRAMES, SOFT_SPRING } from '../../lib/motion';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const signUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    phone: z
      .string()
      .trim()
      .regex(/^03\d{9}$/, 'Enter valid Pakistani mobile number (03XXXXXXXXX)'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

const forgotSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignUpFormValues = z.infer<typeof signUpSchema>;
type ForgotFormValues = z.infer<typeof forgotSchema>;

export interface AuthScreenProps {
  onLogin: (payload: {
    email: string;
    password: string;
    portal: 'customer' | 'admin';
    rememberMe: boolean;
  }) => Promise<void>;
  onSignUp: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onForgotPassword: (email: string) => Promise<void>;
  onBrowseAsGuest?: () => void;
  initialError?: string | null;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLogin,
  onSignUp,
  onGoogleLogin,
  onForgotPassword,
  onBrowseAsGuest,
  initialError = null,
}) => {
  const reduced = useReducedMotion();
  const [portal, setPortal] = useState<'customer' | 'admin'>('customer');
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(initialError);
  const [resetSent, setResetSent] = useState(false);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: localStorage.getItem('askari_remember_email') || '',
      password: '',
    },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', phone: '', password: '', confirmPassword: '' },
  });

  const forgotForm = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const switchPortal = (next: 'customer' | 'admin') => {
    setPortal(next);
    setMode('login');
    setAuthError(null);
    setResetSent(false);
  };

  const handleLoginSubmit = loginForm.handleSubmit(async (values) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      if (rememberMe) {
        localStorage.setItem('askari_remember_email', values.email);
      } else {
        localStorage.removeItem('askari_remember_email');
      }
      await onLogin({
        email: values.email,
        password: values.password,
        portal,
        rememberMe,
      });
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  });

  const handleSignUpSubmit = signUpForm.handleSubmit(async (values) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      await onSignUp({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
      });
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  });

  const handleForgotSubmit = forgotForm.handleSubmit(async (values) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      await onForgotPassword(values.email);
      setResetSent(true);
    } catch (err: any) {
      setAuthError(err?.message || 'Could not send reset email.');
    } finally {
      setSubmitting(false);
    }
  });

  const handleGoogle = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await onGoogleLogin();
    } catch (err: any) {
      setAuthError(err?.message || 'Google sign-in failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex-1 min-h-screen flex flex-col bg-[#0B3D2E] md:items-center md:justify-center md:p-6 lg:p-10">
      <div className="flex-1 md:flex-none w-full md:max-w-[440px] lg:max-w-[960px] flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
        {/* Green Hero Panel (Top banner on phone/tablet, Left panel on desktop) */}
        <div className="relative h-52 md:h-56 lg:h-[580px] lg:col-span-6 shrink-0 md:rounded-t-[24px] lg:rounded-[28px] overflow-hidden lg:border lg:border-white/15 lg:shadow-2xl">
          <img
            src={ASSETS.heroSolarHome}
            alt="Askari Solar House"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B3D2E]/80 via-[#0B3D2E]/55 to-[#0B3D2E] lg:bg-gradient-to-t lg:from-[#0B3D2E]/95 lg:via-[#0B3D2E]/55 lg:to-[#0B3D2E]/75" />

          <div className="absolute inset-x-4 top-4 pt-safe md:pt-0 lg:inset-x-7 lg:top-7 flex items-center justify-between">
            <BrandLogo variant="light" size="md" />
            {onBrowseAsGuest && portal === 'customer' && (
              <button
                type="button"
                onClick={onBrowseAsGuest}
                className="min-h-[44px] md:min-h-[36px] text-xs font-semibold text-[#FFC93C] md:hover:underline px-3 py-1.5 rounded-xl bg-white/10 lg:bg-white/15 cursor-pointer"
              >
                Browse Shop
              </button>
            )}
          </div>

          <div className="hidden lg:block absolute inset-x-7 bottom-24 space-y-2.5 text-white">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FFC93C]">
              Askari Solar Energy · Pakistan
            </span>
            <h1 className="font-display text-3xl font-bold leading-tight">
              Power Your Home With Clean Solar Energy
            </h1>
            <p className="text-sm text-white/85 leading-relaxed max-w-md">
              Tier-1 solar panels, hybrid inverters, lithium batteries, and turnkey kits with transparent PKR pricing and Cash on Delivery nationwide.
            </p>
          </div>

          <div className="absolute inset-x-4 bottom-4 lg:inset-x-7 lg:bottom-7 grid grid-cols-3 gap-2">
            <div className="bg-white/12 backdrop-blur-xs rounded-xl px-2.5 py-2 flex items-center gap-1.5 text-white">
              <ShieldCheck className="w-4 h-4 text-[#FFC93C] shrink-0" />
              <span className="text-[11px] font-medium truncate">Warranty</span>
            </div>
            <div className="bg-white/12 backdrop-blur-xs rounded-xl px-2.5 py-2 flex items-center gap-1.5 text-white">
              <Award className="w-4 h-4 text-[#FFC93C] shrink-0" />
              <span className="text-[11px] font-medium truncate">Genuine</span>
            </div>
            <div className="bg-white/12 backdrop-blur-xs rounded-xl px-2.5 py-2 flex items-center gap-1.5 text-white">
              <Truck className="w-4 h-4 text-[#FFC93C] shrink-0" />
              <span className="text-[11px] font-medium truncate">Fast Delivery</span>
            </div>
          </div>
        </div>

        {/* Auth Form Card (Full-screen sheet on phone, max-w-[440px] centered card on tablet/desktop) */}
        <div className="flex-1 lg:col-span-6 flex lg:justify-center">
          <div className="w-full md:max-w-[440px] mx-auto bg-[#F4F8F5] md:bg-white rounded-t-[24px] md:rounded-t-none md:rounded-b-[24px] lg:rounded-[24px] px-5 pt-5 pb-8 pb-safe md:p-7 flex flex-col gap-4 shadow-2xl">
            {/* Customer | Admin toggle with sliding dark green pill */}
            <div className="grid grid-cols-2 p-1 bg-[#EAF2ED] rounded-xl relative">
              {(['customer', 'admin'] as const).map((p) => {
                const isSelected = portal === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => switchPortal(p)}
                    className={`relative min-h-[44px] md:min-h-[40px] rounded-[10px] text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-white'
                        : 'text-[#6B7C74] md:hover:text-[#12221B]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId={reduced ? undefined : 'auth-portal-pill'}
                        transition={SOFT_SPRING}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[10px] bg-[#0B3D2E] shadow-xs"
                      />
                    )}
                    <span className="relative z-10">
                      {p === 'customer' ? 'Customer' : 'Admin'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Login / Sign Up sub-tabs (Customer only) */}
            {portal === 'customer' && mode !== 'forgot' && (
              <div className="flex border-b border-[#DCE7E0]">
                {(['login', 'signup'] as const).map((m) => {
                  const isActive = mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMode(m);
                        setAuthError(null);
                      }}
                      className={`relative flex-1 min-h-[44px] md:min-h-0 pb-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                        isActive ? 'text-[#0B3D2E]' : 'text-[#6B7C74]'
                      }`}
                    >
                      <span>{m === 'login' ? 'Login' : 'Sign Up'}</span>
                      {isActive && (
                        <motion.span
                          layoutId={reduced ? undefined : 'auth-mode-underline'}
                          transition={SOFT_SPRING}
                          aria-hidden="true"
                          className="absolute bottom-0 inset-x-0 h-[2px] bg-[#10B981]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {authError && (
              <motion.div
                key={authError}
                role="alert"
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: 0 }}
                animate={reduced ? { opacity: 1 } : { opacity: 1, x: SHAKE_KEYFRAMES }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="flex items-start gap-2 bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] rounded-xl p-3 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </motion.div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              {mode === 'forgot' ? (
                <motion.form
                  key="forgot-form"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: DURATION.fast, ease: EASE_OUT }}
                  onSubmit={handleForgotSubmit}
                  className="space-y-4"
                >
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setAuthError(null);
                    setResetSent(false);
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[44px] md:min-h-0 text-xs font-semibold text-[#0B3D2E] md:hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Login
                </button>

                <div>
                  <h2 className="text-lg font-bold text-[#12221B]">Reset Password</h2>
                  <p className="text-xs text-[#6B7C74] mt-0.5">
                    Enter your registered email and we will send a password reset link.
                  </p>
                </div>

                {resetSent ? (
                  <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] rounded-xl p-3.5 text-xs font-medium flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Password reset link sent! Check your inbox and return to Login.
                    </span>
                  </div>
                ) : (
                  <>
                    <Input
                      label="Email Address"
                      type="email"
                      placeholder="name@example.com"
                      leftIcon={<Mail className="w-4 h-4" />}
                      error={forgotForm.formState.errors.email?.message}
                      {...forgotForm.register('email')}
                    />
                    <Button type="submit" fullWidth loading={submitting}>
                      Send Reset Link
                    </Button>
                  </>
                )}
              </motion.form>
            ) : mode === 'signup' && portal === 'customer' ? (
              <motion.form
                key="signup-form"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: DURATION.fast, ease: EASE_OUT }}
                onSubmit={handleSignUpSubmit}
                className="space-y-3"
              >
                <Input
                  label="Full Name"
                  placeholder="e.g. Muhammad Anas"
                  leftIcon={<User className="w-4 h-4" />}
                  error={signUpForm.formState.errors.name?.message}
                  {...signUpForm.register('name')}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="name@example.com"
                  leftIcon={<Mail className="w-4 h-4" />}
                  error={signUpForm.formState.errors.email?.message}
                  {...signUpForm.register('email')}
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="03001234567"
                  leftIcon={<Phone className="w-4 h-4" />}
                  error={signUpForm.formState.errors.phone?.message}
                  {...signUpForm.register('phone')}
                />
                <Input
                  label="Password"
                  isPassword
                  placeholder="Minimum 6 characters"
                  leftIcon={<Lock className="w-4 h-4" />}
                  error={signUpForm.formState.errors.password?.message}
                  {...signUpForm.register('password')}
                />
                <Input
                  label="Confirm Password"
                  isPassword
                  placeholder="Re-enter password"
                  leftIcon={<Lock className="w-4 h-4" />}
                  error={signUpForm.formState.errors.confirmPassword?.message}
                  {...signUpForm.register('confirmPassword')}
                />

                <div className="pt-1">
                  <Button type="submit" fullWidth loading={submitting}>
                    Create Customer Account
                  </Button>
                </div>
              </motion.form>
            ) : (
              <motion.form
                key={`login-form-${portal}`}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: DURATION.fast, ease: EASE_OUT }}
                onSubmit={handleLoginSubmit}
                className="space-y-3.5"
              >
                {portal === 'admin' && (
                  <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl px-3 py-2 text-[11px] font-medium text-[#92400E]">
                    Admin Portal · Staff accounts are authorized by role in Firestore.
                  </div>
                )}

                <Input
                  label="Email Address"
                  type="email"
                  placeholder={portal === 'admin' ? 'admin@askarisolar.pk' : 'name@example.com'}
                  leftIcon={<Mail className="w-4 h-4" />}
                  error={loginForm.formState.errors.email?.message}
                  {...loginForm.register('email')}
                />

                <Input
                  label="Password"
                  isPassword
                  placeholder="Minimum 6 characters"
                  leftIcon={<Lock className="w-4 h-4" />}
                  error={loginForm.formState.errors.password?.message}
                  {...loginForm.register('password')}
                />

                <div className="flex items-center justify-between text-xs min-h-[44px] md:min-h-0">
                  <label className="inline-flex items-center gap-2 text-[#12221B] cursor-pointer select-none py-2 md:py-0">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-[#DCE7E0] accent-[#10B981]"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setAuthError(null);
                      setResetSent(false);
                    }}
                    className="font-semibold text-[#0B3D2E] md:hover:underline cursor-pointer py-2 md:py-0"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" fullWidth loading={submitting}>
                  {portal === 'admin' ? 'Login to Admin Panel' : 'Login'}
                </Button>

                {portal === 'customer' && (
                  <>
                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-[#DCE7E0]" />
                      <span className="shrink mx-3 text-[11px] font-medium text-[#6B7C74]">
                        or
                      </span>
                      <div className="flex-grow border-t border-[#DCE7E0]" />
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      fullWidth
                      loading={googleLoading}
                      onClick={handleGoogle}
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.58-5.17 3.58-8.97z"
                        />
                        <path
                          fill="#34A853"
                          d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-3.98v3.14C3.515 21.3 7.565 24 12.255 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.555 6.62l3.98 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </Button>
                  </>
                )}
              </motion.form>
            )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

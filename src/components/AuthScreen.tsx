import React, { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Snowflake,
  User,
} from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/catalog';
import { auth, googleProvider } from '../firebase';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onAuthenticated: (profile: UserProfile, token: string | null) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';
type ForgotStep = 1 | 2 | 3;

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [forgotStep, setForgotStep] = useState<ForgotStep>(1);

  // Login / Register fields
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password fields
  const [forgotEmail, setForgotEmail] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [previewOtpNotice, setPreviewOtpNotice] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetMessages = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }
      onAuthenticated(data.user, data.token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (password !== confirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          mobileNumber,
          email,
          password,
          confirmPassword,
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        throw new Error(data.error || 'Could not create account.');
      }
      onAuthenticated(data.user, data.token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.'
      );
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setPreviewOtpNotice(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        deliveryMode?: 'smtp' | 'demo';
        previewOtp?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Unable to send OTP.');
      }
      if (data.previewOtp) {
        setPreviewOtpNotice(
          `Preview Inbox Code: ${data.previewOtp} (SMTP not configured on host)`
        );
      }
      setSuccessMsg(data.message || 'Verification OTP sent to your Gmail.');
      setForgotStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OTP request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail, otp: otpInput }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        resetToken?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.resetToken) {
        throw new Error(data.error || 'OTP verification failed.');
      }
      setResetToken(data.resetToken);
      setSuccessMsg('OTP verified. Enter your new password below.');
      setForgotStep(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail,
          resetToken,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Password reset failed.');
      }
      setMode('login');
      setEmail(forgotEmail);
      setPassword('');
      setForgotStep(1);
      setOtpInput('');
      setPreviewOtpNotice(null);
      setNewPassword('');
      setConfirmNewPassword('');
      setSuccessMsg(data.message || 'Password updated. Please sign in.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FD] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-6xl bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-[#0A2540]/5 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Visual Cold Storage Panel */}
        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-[640px] bg-[#0A2540] flex flex-col justify-between overflow-hidden">
          <img
            src={HERO_IMAGE_URL}
            alt="Modern stainless-steel cold storage refrigerator interior"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A2540]/95 via-[#0A2540]/60 to-[#0A2540]/35" />

          <div className="relative z-10 p-6 sm:p-8 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-[#A7F3D0]">
              <Snowflake className="w-6 h-6" />
            </div>
            <span className="font-display font-bold text-white tracking-tight text-lg whitespace-nowrap">
              COLD STORAGE SYSTEM
            </span>
          </div>

          <div className="relative z-10 p-6 sm:p-8 space-y-4">
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
              Preserve freshness across every shelf and compartment.
            </h1>
            <p className="text-sm sm:text-base text-[#DBEAFE] max-w-md leading-relaxed">
              Track vegetables, fruits, dairy, cooked meals, frozen foods, and temperature-sensitive medicines with real-time countdown timers and proactive alerts.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#BFDBFE]">
              <span>11 Storage Categories</span>
              <span aria-hidden="true">·</span>
              <span>Real-Time Countdowns</span>
              <span aria-hidden="true">·</span>
              <span>Gmail OTP Recovery</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Auth Panel */}
        <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center">
          {mode !== 'forgot' && (
            <div className="mb-6">
              <div className="inline-flex p-1 bg-[#EBF4FF] rounded-xl border border-[#BFDBFE]/60 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    resetMessages();
                  }}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors min-h-[40px] whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white text-[#0A2540] shadow-xs'
                      : 'text-[#1E3A8A]/75 hover:text-[#0A2540]'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    resetMessages();
                  }}
                  className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors min-h-[40px] whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-[#0A2540] shadow-xs'
                      : 'text-[#1E3A8A]/75 hover:text-[#0A2540]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <h2 className="font-display text-2xl font-bold text-[#0A2540]">
                {mode === 'login' ? 'Sign in to your storage' : 'Create your account'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {mode === 'login'
                  ? 'Access your saved items, live timers, and expiry reminders.'
                  : 'Register with your mobile number and Gmail address to enable alerts.'}
              </p>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-medium"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900 font-medium flex items-start gap-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* LOGIN FORM */}
          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                  Gmail Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-sm font-medium text-[#0A2540]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setForgotStep(1);
                      setForgotEmail(email);
                      resetMessages();
                    }}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline py-1"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-slate-500 hover:text-[#0A2540]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors disabled:opacity-60 min-h-[48px]"
              >
                {loading ? 'Signing in...' : 'Login'}
              </button>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-500">or sync with cloud account</span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-5 rounded-xl border border-slate-200 bg-white hover:bg-[#F4F8FD] text-[#0A2540] font-semibold text-sm transition-colors flex items-center justify-center gap-2.5 min-h-[48px]"
              >
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" />
                <span>Continue with Google (Firebase Sync)</span>
              </button>
            </form>
          )}

          {/* CREATE ACCOUNT FORM */}
          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="block text-sm font-medium text-[#0A2540] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-medium text-[#0A2540] mb-1">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#0A2540] mb-1">
                    Gmail Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@gmail.com"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[44px]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="reg-pass" className="block text-sm font-medium text-[#0A2540] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-pass"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min 6 characters"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#0A2540] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat password"
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[44px]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors disabled:opacity-60 min-h-[48px] mt-1"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {/* FORGOT PASSWORD WITH GMAIL OTP */}
          {mode === 'forgot' && (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetMessages();
                }}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#1D4ED8] hover:underline min-h-[40px]"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Login</span>
              </button>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Step {forgotStep} of 3 · Password Recovery
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0A2540]">
                  {forgotStep === 1 && 'Enter registered Gmail'}
                  {forgotStep === 2 && 'Verify Gmail OTP'}
                  {forgotStep === 3 && 'Create a new password'}
                </h2>
              </div>

              {previewOtpNotice && (
                <div className="rounded-2xl bg-[#EBF4FF] border border-[#BFDBFE] px-4 py-3 text-sm text-[#0A2540] font-mono">
                  {previewOtpNotice}
                </div>
              )}

              {forgotStep === 1 && (
                <form onSubmit={handleRequestOtp} className="space-y-4">
                  <div>
                    <label htmlFor="forgot-email" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                      Registered Gmail Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-email"
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors min-h-[48px]"
                  >
                    {loading ? 'Sending OTP...' : 'Send OTP through Gmail'}
                  </button>
                </form>
              )}

              {forgotStep === 2 && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label htmlFor="otp-code" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                      6-Digit OTP Code sent to {forgotEmail}
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="otp-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-base font-mono tracking-[0.25em] text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="submit"
                      disabled={loading || otpInput.length !== 6}
                      className="flex-1 py-3 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors disabled:opacity-60 min-h-[48px]"
                    >
                      {loading ? 'Verifying...' : 'Verify OTP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      className="py-3 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-[#0A2540] hover:bg-slate-50 min-h-[48px]"
                    >
                      Change Gmail
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 3 && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label htmlFor="new-pass" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                      New Password
                    </label>
                    <input
                      id="new-pass"
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="confirm-new-pass" className="block text-sm font-medium text-[#0A2540] mb-1.5">
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-pass"
                      type="password"
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-[#F8FBFF] text-sm text-[#0A2540] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 focus:border-[#1D4ED8] min-h-[46px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 px-5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-semibold text-sm transition-colors min-h-[48px]"
                  >
                    {loading ? 'Resetting password...' : 'Confirm & Reset Password'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

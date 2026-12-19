'use client';

import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  MapPin,
  Phone,
  Store,
  Truck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LocalAuthUser,
  loginLocal,
  normalizeMobile,
  resetLocalPassword,
  signUpLocal,
} from '@/lib/local-auth';

interface AuthScreenProps {
  initialMode?: 'login' | 'signup';
  onAuthenticated: (user: LocalAuthUser) => void;
}

export default function AuthScreen({
  initialMode = 'login',
  onAuthenticated,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Local Forgot Password Modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetMobile, setResetMobile] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetBusy, setResetBusy] = useState(false);

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setError(null);
    setSuccessNotice(null);
    setShowPassword(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessNotice(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await signUpLocal({ name, mobile, password });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.user);
      } else {
        const res = await loginLocal({ mobile, password, rememberMe });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onAuthenticated(res.user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetBusy(true);
    try {
      const res = await resetLocalPassword({
        mobile: resetMobile,
        newPassword: resetNewPass,
      });
      if (!res.ok) {
        setResetError(res.error);
        return;
      }
      setMobile(normalizeMobile(resetMobile));
      setPassword('');
      setForgotOpen(false);
      setResetMobile('');
      setResetNewPass('');
      setSuccessNotice('Password updated! Please login with your new password.');
      setMode('login');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#EEF3FA] flex items-center justify-center sm:p-6">
      <div className="relative w-full max-w-[430px] min-h-dvh sm:min-h-[760px] bg-white sm:rounded-[34px] sm:border sm:border-[#D6E1F0] sm:shadow-2xl overflow-hidden flex flex-col justify-between">
        {/* Top-Right Decorative Blue Wave */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-gradient-to-br from-[#2998FF] via-[#0B6EF3] to-[#004CC4] opacity-95"
        />

        {/* Main Form Content */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-7 pt-10 pb-6">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#1E88F5] to-[#064CC9] text-white flex items-center justify-center shadow-md mb-2.5">
              <Store className="w-7 h-7 stroke-[2.1]" />
            </div>
            <h1 className="text-[28px] font-extrabold text-[#0A2E6E] tracking-[-0.025em] leading-tight">
              Field Sales
            </h1>
            <p className="text-[13.5px] font-medium text-[#476088] mt-0.5">
              Sales &amp; Visit Management
            </p>
          </div>

          {/* Animated Mode Transition */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="mt-7"
            >
              {/* Illustration Icon Badge */}
              <div className="flex justify-center mb-4">
                {mode === 'signup' ? (
                  <div className="relative w-24 h-24 rounded-full bg-[#EAF2FF] flex items-center justify-center">
                    <div className="w-16 h-16 rounded-2xl bg-white border-[2.5px] border-[#0B6EF3] flex items-center justify-center shadow-sm">
                      <ClipboardCheck className="w-9 h-9 text-[#0B6EF3] stroke-[2]" />
                    </div>
                    <div className="absolute -bottom-0.5 -right-0.5 w-10 h-10 rounded-full bg-[#0B6EF3] text-white ring-4 ring-white flex items-center justify-center shadow-md">
                      <UserPlus className="w-5 h-5 stroke-[2.2]" />
                    </div>
                  </div>
                ) : (
                  <div className="relative w-24 h-24 rounded-full bg-[#EAF2FF] flex items-center justify-center">
                    <div className="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#BFDBFE]/70 flex items-center justify-center text-[#3B82F6]">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-b from-[#1E88F5] to-[#0052CC] text-white flex items-center justify-center shadow-lg">
                      <Lock className="w-7 h-7 stroke-[2.2]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Heading */}
              <div className="text-center mb-5">
                <h2 className="text-[24px] font-extrabold text-[#0A2E6E] tracking-[-0.02em]">
                  {mode === 'signup' ? 'Create Account' : 'Welcome Back'}
                </h2>
                <p className="text-[14px] font-medium text-[#476088] mt-1">
                  {mode === 'signup'
                    ? 'Sign up to get started'
                    : 'Login to your account'}
                </p>
              </div>

              {/* Feedback Banners */}
              {error && (
                <div
                  role="alert"
                  className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[12.5px] font-semibold text-[#B91C1C]"
                >
                  {error}
                </div>
              )}
              {successNotice && (
                <div
                  role="status"
                  className="mb-3.5 px-3.5 py-2.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[12.5px] font-semibold text-[#15803D] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successNotice}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <div className="relative">
                    <User className="w-[18px] h-[18px] text-[#35507D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setError(null);
                      }}
                      placeholder="Name"
                      aria-label="Full Name"
                      autoComplete="name"
                      className="w-full h-[50px] pl-11 pr-4 rounded-2xl bg-white border border-[#CED9EA] text-[15px] font-medium text-[#0A2E6E] placeholder:text-[#7A8FA8] focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15 transition-all"
                    />
                  </div>
                )}

                <div className="relative">
                  <Phone className="w-[18px] h-[18px] text-[#35507D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={13}
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/[^\d+\s-]/g, ''));
                      setError(null);
                    }}
                    placeholder="Mobile Number"
                    aria-label="Mobile Number"
                    autoComplete="tel"
                    className="w-full h-[50px] pl-11 pr-4 rounded-2xl bg-white border border-[#CED9EA] text-[15px] font-medium text-[#0A2E6E] placeholder:text-[#7A8FA8] tabular-nums focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15 transition-all"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-[18px] h-[18px] text-[#35507D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder="Password"
                    aria-label="Password"
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    className="w-full h-[50px] pl-11 pr-12 rounded-2xl bg-white border border-[#CED9EA] text-[15px] font-medium text-[#0A2E6E] placeholder:text-[#7A8FA8] focus:outline-none focus:border-[#0B6EF3] focus:ring-2 focus:ring-[#0B6EF3]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="w-10 h-10 absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-xl text-[#476088] hover:text-[#0A2E6E] hover:bg-[#F0F5FC] cursor-pointer transition-colors"
                  >
                    {showPassword ? (
                      <Eye className="w-[18px] h-[18px]" />
                    ) : (
                      <EyeOff className="w-[18px] h-[18px]" />
                    )}
                  </button>
                </div>

                {mode === 'login' && (
                  <div className="flex items-center justify-between pt-0.5 px-0.5">
                    <button
                      type="button"
                      onClick={() => setRememberMe((v) => !v)}
                      className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0A2E6E] cursor-pointer"
                    >
                      <span
                        className={`w-[18px] h-[18px] rounded-[5px] flex items-center justify-center border transition-colors ${
                          rememberMe
                            ? 'bg-[#0B6EF3] border-[#0B6EF3] text-white'
                            : 'bg-white border-[#B5C5DC]'
                        }`}
                      >
                        {rememberMe && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <span>Remember Me</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setResetMobile(mobile);
                        setResetNewPass('');
                        setResetError(null);
                        setForgotOpen(true);
                      }}
                      className="text-[13px] font-bold text-[#0B6EF3] hover:text-[#0752D8] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-[52px] mt-2 rounded-2xl bg-gradient-to-r from-[#0B6EF3] via-[#075CD8] to-[#004CC4] hover:brightness-105 active:scale-[0.99] disabled:opacity-70 text-white text-[16px] font-bold flex items-center justify-center gap-2.5 shadow-[0_10px_20px_-8px_rgba(11,110,243,0.65)] cursor-pointer transition-all"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : mode === 'signup' ? (
                    <UserPlus className="w-5 h-5 stroke-[2.3]" />
                  ) : (
                    <LogIn className="w-5 h-5 stroke-[2.3]" />
                  )}
                  <span>{mode === 'signup' ? 'Sign Up' : 'Login'}</span>
                </button>
              </form>

              {/* Switch between Sign Up / Login */}
              <p className="mt-5 text-center text-[13.5px] font-medium text-[#35507D]">
                {mode === 'signup'
                  ? 'Already have an account? '
                  : "Don't have an account? "}
                <button
                  type="button"
                  onClick={() =>
                    switchMode(mode === 'signup' ? 'login' : 'signup')
                  }
                  className="font-extrabold text-[#0B6EF3] hover:text-[#0752D8] hover:underline cursor-pointer"
                >
                  {mode === 'signup' ? 'Login' : 'Sign Up'}
                </button>
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Field Sales Scene & Blue Wave Footer */}
        <div className="relative z-10 h-[126px] shrink-0 overflow-hidden select-none">
          {/* Soft city silhouette blocks */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-7 flex items-end justify-between px-4 opacity-70 pointer-events-none"
          >
            <div className="flex items-end gap-1.5">
              <div className="w-7 h-10 rounded-t-md bg-[#E6F0FD]" />
              <div className="w-5 h-16 rounded-t-md bg-[#DCEAFF]" />
              <div className="w-8 h-8 rounded-t-md bg-[#EEF4FE]" />
            </div>
            <div className="flex items-end gap-1.5">
              <div className="w-6 h-14 rounded-t-md bg-[#DCEAFF]" />
              <div className="w-9 h-10 rounded-t-md bg-[#E6F0FD]" />
              <div className="w-5 h-7 rounded-t-md bg-[#EEF4FE]" />
            </div>
          </div>

          {/* Crisp Field Sales Icon Row (MapPin · Store · Truck) */}
          <div
            aria-hidden="true"
            className="relative z-10 flex items-end justify-center gap-6 pt-3 px-6"
          >
            <div className="mb-2 w-10 h-10 rounded-full bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shadow-xs">
              <MapPin className="w-6 h-6 fill-[#0B6EF3]/15 stroke-[2.2]" />
            </div>
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#3B9EFF] to-[#0B6EF3] text-white flex items-center justify-center shadow-md border-4 border-white">
              <Store className="w-9 h-9 stroke-[2]" />
            </div>
            <div className="mb-2 w-11 h-11 rounded-2xl bg-[#EAF2FF] text-[#0B6EF3] flex items-center justify-center shadow-xs">
              <Truck className="w-6 h-6 stroke-[2.2]" />
            </div>
          </div>

          {/* Smooth Layered Blue Footer Waves */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-10 w-[68%] h-28 rounded-[50%] bg-gradient-to-tr from-[#0052CC] to-[#2B9BFF]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-10 w-[68%] h-28 rounded-[50%] bg-gradient-to-tl from-[#0046B8] to-[#1E88F5]"
          />
        </div>

        {/* Forgot Password Modal (Local Reset — ready for Firebase later) */}
        <AnimatePresence>
          {forgotOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setForgotOpen(false)}
              className="absolute inset-0 z-50 bg-black/45 flex items-center justify-center p-5"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 8 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full rounded-3xl bg-white p-5 shadow-2xl border border-[#DCE6F5] space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-[17px] font-extrabold text-[#0A2E6E]">
                    Reset Password
                  </h3>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    aria-label="Close"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#476088] hover:bg-[#F0F5FC] cursor-pointer"
                  >
                    <X className="w-4.5 h-4.5" />
                  </button>
                </div>

                <p className="text-[12.5px] text-[#52698E]">
                  Enter your registered mobile number and choose a new password.
                </p>

                {resetError && (
                  <p className="px-3 py-2 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[12px] font-semibold text-[#B91C1C]">
                    {resetError}
                  </p>
                )}

                <form onSubmit={handleResetPassword} className="space-y-3">
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#35507D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      value={resetMobile}
                      onChange={(e) =>
                        setResetMobile(e.target.value.replace(/[^\d+\s-]/g, ''))
                      }
                      placeholder="Registered Mobile Number"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] text-[#0A2E6E] tabular-nums focus:outline-none focus:border-[#0B6EF3]"
                    />
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#35507D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      value={resetNewPass}
                      onChange={(e) => setResetNewPass(e.target.value)}
                      placeholder="New Password"
                      className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#CED9EA] text-[14px] text-[#0A2E6E] focus:outline-none focus:border-[#0B6EF3]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="w-full h-11 rounded-xl bg-[#0B6EF3] hover:bg-[#0758D4] text-white text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {resetBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>Update Password</span>
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

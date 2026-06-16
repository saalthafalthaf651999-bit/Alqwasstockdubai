/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Lock, User as UserIcon, ShieldAlert, Landmark, ArrowRight, Eye, EyeOff, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from '../types';

const ddxEncrypt = (text: string): string => {
  if (!text) return '';
  try {
    return btoa(text);
  } catch (e) {
    return text;
  }
};

const ddxDecrypt = (text: string): string => {
  if (!text) return '';
  try {
    return atob(text);
  } catch (e) {
    return text;
  }
};

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const { users, setCurrentUser, updateUser } = useERP();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(true);
  
  // Show/Hide Password states
  const [showPin, setShowPin] = useState(false);
  const [showNewPin, setShowNewPin] = useState(false);
  
  // Account Recovery PIN States
  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [recoveryUsername, setRecoveryUsername] = useState('');
  const [recoveryPinInput, setRecoveryPinInput] = useState('');
  const [recoveredUser, setRecoveredUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);
    
    // Find the user by username or email
    const foundUser = users.find(
      (u) => 
        u.username.toLowerCase() === username.trim().toLowerCase() ||
        u.email.toLowerCase() === username.trim().toLowerCase()
    );

    if (foundUser) {
      const decryptedStoredPass = foundUser.password ? ddxDecrypt(foundUser.password) : (foundUser.role === 'Admin' ? 'sameer123' : 'staff123');
      if (decryptedStoredPass === password.trim()) {
        setCurrentUser(foundUser);
        onLoginSuccess();
      } else {
        setErrorCode('Incorrect security PIN/password. Please try again or use recovery.');
      }
    } else {
      setErrorCode('Invalid username or email identifier.');
    }
  };

  const startForgotFlow = () => {
    setMode('forgot');
    setErrorCode(null);
    setRecoveryUsername('');
    setRecoveryPinInput('');
    setRecoveredUser(null);
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorCode(null);

    // Look up the user
    const foundUser = users.find(
      (u) => 
        u.username.toLowerCase() === recoveryUsername.trim().toLowerCase() ||
        u.email.toLowerCase() === recoveryUsername.trim().toLowerCase()
    );

    if (!foundUser) {
      setErrorCode('Incorrect system identifier or recovery keycode.');
      return;
    }

    // Verify recovery PIN (default to '9999' if not set)
    const decryptedRecoveryPin = foundUser.recoveryPin ? ddxDecrypt(foundUser.recoveryPin) : '9999';
    if (decryptedRecoveryPin === recoveryPinInput.trim()) {
      setRecoveredUser(foundUser);
      setMode('reset');
    } else {
      setErrorCode('Incorrect Recovery PIN key override. Authorization denied.');
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 4) {
      setErrorCode('Security PINs must be at least 4 characters long.');
      return;
    }
    if (recoveredUser) {
      updateUser(recoveredUser.id, { password: ddxEncrypt(newPassword) });
      setMode('login');
      setErrorCode('Security code successfully re-written. Please login with your new PIN.');
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0A0D12] flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden font-sans text-slate-100" id="login-container">
      
      {/* Background Decorative Ambient glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-600/10 rounded-full blur-[120px] -z-10 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-600/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      {/* Futuristic Header grid */}
      <div className="max-w-md w-full text-center space-y-4 mb-2 relative z-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] tracking-widest text-[#ef4444] font-extrabold uppercase shadow-[0_0_15px_rgba(239,68,68,0.05)]">
          <Landmark size={12} className="text-red-500 animate-pulse" />
          <span>AL QWAS AL ZAHABAI • PREMIUM SHOWROOM ERP</span>
        </div>
        <h1 className="text-3xl font-black tracking-tight text-white uppercase bg-transparent">
          CYBER SHOWROOM PORTAL
        </h1>
        <p className="text-xs text-white/50 font-medium">
          Dubai Terminal Management Suite & Premium Security Logs
        </p>
      </div>

      {/* Cyber Glass Login Card */}
      <div className="mt-6 max-w-md w-full relative z-10">
        <div className="bg-white/5 backdrop-blur-md border border-white/10 p-8 rounded-2xl shadow-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_8px_#ef4444]"></div>
          
          <AnimatePresence mode="wait">
            {mode === 'login' && (
              <motion.form 
                key="login" 
                onSubmit={handleLogin}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">System Login</h3>
                  <p className="text-xs text-white/40">Provide staff cryptographic credentials</p>
                </div>

                {errorCode && (
                  <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start gap-2 text-xs text-red-400 font-medium animate-pulse" id="login-error-toast">
                    <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                    <span>{errorCode}</span>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Identity Field */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/60 uppercase tracking-wider block">Username or Email</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                        <UserIcon size={16} />
                      </div>
                      <input
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="sameer or staff_dxb"
                        className="w-full bg-[#0e1219]/80 border border-white/10 focus:border-red-500/50 rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-red-500/20 transition-all duration-300"
                        id="login-username-input"
                      />
                    </div>
                  </div>

                  {/* Cryptographic Pin Code with Toggle View Icon */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-white/60 uppercase tracking-wider block">Security Pin</label>
                      <button
                        type="button"
                        onClick={startForgotFlow}
                        className="text-[10px] font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                        id="login-recovery-link"
                      >
                        Recovery via PIN?
                      </button>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                        <Lock size={16} />
                      </div>
                      <input
                        type={showPin ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#0e1219]/80 border border-white/10 focus:border-red-500/50 rounded-xl py-2.5 pl-10 pr-12 text-sm font-medium text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-red-500/20 transition-all duration-300"
                        id="login-pin-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPin(!showPin)}
                        className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white transition-colors cursor-pointer"
                        id="login-pin-eye-toggle"
                      >
                        {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Remember state checkbox */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={() => setRememberMe(!rememberMe)}
                      className="rounded border-white/10 bg-[#0e1219] text-red-600 focus:ring-1 focus:ring-red-500 focus:ring-offset-slate-950"
                    />
                    <span className="text-xs font-semibold text-white/50">Remember session</span>
                  </label>
                </div>

                {/* Action button */}
                <button
                  type="submit"
                  className="w-full bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl border border-red-500/35 hover:border-red-400/50 shadow-[0_0_15px_rgba(239,68,68,0.25)] transition-all duration-300 inline-flex items-center justify-center gap-1 cursor-pointer text-sm"
                  id="login-submit-button"
                >
                  <span>Authenticate Terminal</span>
                  <ArrowRight size={14} />
                </button>
              </motion.form>
            )}

            {mode === 'forgot' && (
              <motion.form
                key="forgot"
                onSubmit={handleRecoverySubmit}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-5"
                id="forgot-password-form"
              >
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">Account Recovery Portal</h3>
                  <p className="text-xs text-white/40 font-semibold uppercase">Enter your Recovery ID and key code to reset authorization PIN</p>
                </div>

                {errorCode && (
                  <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start gap-2 text-xs text-red-400 font-medium animate-pulse" id="recovery-error-toast">
                    <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                    <span>{errorCode}</span>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Account Name input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-white/60 block tracking-wider uppercase">Username or Email Address</label>
                    <input
                      type="text"
                      required
                      value={recoveryUsername}
                      onChange={(e) => setRecoveryUsername(e.target.value)}
                      placeholder="e.g. sameer or sameersha2558@gmail.com"
                      className="w-full bg-[#0e1219]/80 border border-white/10 focus:border-red-500/50 rounded-xl py-2.5 px-4 text-sm font-medium text-white placeholder-white/30 focus:outline-none transition-all duration-300"
                      id="recovery-id-input"
                    />
                  </div>

                  {/* 4 Digit Security recovery PIN input */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <label className="text-xs font-bold text-white/60 block tracking-wider uppercase">Recovery PIN Code</label>
                      <span className="text-[10px] text-white/40 font-extrabold font-mono">DEFAULT: 9999</span>
                    </div>
                    <input
                      type="password"
                      required
                      maxLength={8}
                      value={recoveryPinInput}
                      onChange={(e) => setRecoveryPinInput(e.target.value)}
                      placeholder="••••"
                      className="w-full bg-[#0e1219]/80 border border-white/10 focus:border-red-500/50 rounded-xl py-2.5 px-4 font-mono tracking-widest text-[#ef4444] text-center text-lg focus:outline-none transition-all duration-300"
                      id="recovery-pin-input"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="px-4 py-2 border border-white/10 text-white/55 text-xs font-semibold rounded-xl hover:border-white/20 transition hover:bg-white/5 cursor-pointer"
                    id="recovery-cancel-button"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl transition shadow-[0_0_10px_rgba(239,68,68,0.2)] cursor-pointer"
                    id="recovery-submit-button"
                  >
                    Verify Recovery Override
                  </button>
                </div>
              </motion.form>
            )}

            {mode === 'reset' && (
              <motion.form
                key="reset"
                onSubmit={handleResetPassword}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                className="space-y-5"
                id="reset-password-form"
              >
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight">Overwrite Credentials Access</h3>
                  <p className="text-xs text-emerald-400 font-extrabold uppercase bg-emerald-500/5 p-2 rounded border border-emerald-500/20">
                    Authority Confirmed. User identity validated through Recovery PIN code.
                  </p>
                </div>

                {/* Show Current Password / Reset option */}
                <div className="bg-[#111622]/80 border border-red-500/10 p-4 rounded-xl space-y-2 mt-4 text-xs font-sans">
                  <span className="text-[#94a3b8] font-bold uppercase tracking-wider block text-[10px]">Current Credentials View:</span>
                  <div className="flex items-center gap-1 text-white">
                    <Key size={14} className="text-red-500" />
                    <span>Your current login Security PIN is: </span>
                    <strong className="text-red-400 select-all font-mono font-bold text-sm bg-black/40 px-2 py-0.5 rounded border border-white/5 ml-1">
                      {recoveredUser?.password || "sameer123"}
                    </strong>
                  </div>
                </div>

                {errorCode && (
                  <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start gap-2 text-xs text-red-400 font-medium" id="reset-error-toast">
                    <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                    <span>{errorCode}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-white/60 block tracking-wider uppercase">Set New Security PIN Code</label>
                  <div className="relative">
                    <input
                      type={showNewPin ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Overwrite new password/PIN"
                      className="w-full bg-[#0e1219]/80 border border-white/10 focus:border-red-500/50 rounded-xl py-2.5 pl-4 pr-12 text-sm font-medium text-white focus:outline-none transition-all duration-300"
                      id="reset-new-pin-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPin(!showNewPin)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white transition-colors cursor-pointer"
                      id="reset-pin-eye-toggle"
                    >
                      {showNewPin ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setErrorCode(null); }}
                    className="px-4 py-2 border border-white/10 text-white/55 text-xs font-semibold rounded-xl hover:border-white/20 transition hover:bg-white/5 cursor-pointer"
                    id="reset-cancel-button"
                  >
                    Retreat
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl transition shadow-[0_0_10px_rgba(16,185,129,0.2)] cursor-pointer hover:scale-105 active:scale-95"
                    id="reset-submit-button"
                  >
                    Apply New PIN override
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-8 text-[10px] text-[#475569] font-bold select-none uppercase tracking-widest text-center">
        AL QWAS AL ZAHABAI ERP v4.0.5 • DUBAI SHOWROOM CODES SECURED • LICENSE: ACTIVE
      </div>
    </div>
  );
};

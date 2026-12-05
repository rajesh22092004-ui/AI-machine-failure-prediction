import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-hot-toast';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Calendar,
  Shield,
  KeyRound,
  Save,
  Loader2,
  UserCheck,
  Edit3,
  X,
  Fingerprint,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { updateUserProfile, updateUserPassword } from '../redux/slices/authSlice';

const Profile = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // Edit profile toggle & form state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Change password toggle & form state
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Sync state whenever user data changes
  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
    }
  }, [user]);

  // Cancel edit profile and revert changes
  const handleCancelEditProfile = () => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setIsEditingProfile(false);
  };

  // Cancel change password
  const handleCancelPassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setIsChangingPassword(false);
  };

  // Handle Profile Update Submission
  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    // Check if nothing changed
    if (
      name.trim() === user?.name &&
      email.trim().toLowerCase() === user?.email?.toLowerCase()
    ) {
      toast('No changes made to your profile', { icon: 'ℹ️' });
      setIsEditingProfile(false);
      return;
    }

    try {
      setIsUpdatingProfile(true);
      const resultAction = await dispatch(
        updateUserProfile({ name: name.trim(), email: email.trim().toLowerCase() })
      );

      if (updateUserProfile.fulfilled.match(resultAction)) {
        toast.success(resultAction.payload.message || 'Profile updated successfully!');
        setIsEditingProfile(false);
      } else {
        toast.error(resultAction.payload || 'Failed to update profile');
      }
    } catch (err) {
      toast.error(err.message || 'An unexpected error occurred');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  // Handle Password Update Submission
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (!currentPassword) {
      toast.error('Please provide your current password');
      return;
    }
    if (!newPassword) {
      toast.error('Please enter a new password');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (currentPassword === newPassword) {
      toast.error('New password must be different from your current password');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      const resultAction = await dispatch(
        updateUserPassword({ currentPassword, newPassword })
      );

      if (updateUserPassword.fulfilled.match(resultAction)) {
        toast.success(resultAction.payload.message || 'Password updated successfully!');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setIsChangingPassword(false);
      } else {
        toast.error(resultAction.payload || 'Failed to update password');
      }
    } catch (err) {
      toast.error(err.message || 'An unexpected error occurred');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active';

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">User Profile</h1>
            <p className="text-sm text-slate-400 mt-0.5">
              View your account details and update your personal information or credentials
            </p>
          </div>
        </div>
      </div>

      {/* Top Profile Header Card */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 backdrop-blur-sm relative overflow-hidden shadow-xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white flex items-center justify-center font-bold text-3xl shadow-lg shadow-indigo-500/20 ring-4 ring-slate-800/80 flex-shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-2xl font-bold text-white tracking-tight">{user?.name || 'User'}</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active Account
                </span>
              </div>
              <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1.5">
                <Mail className="w-4 h-4 text-slate-500" />
                {user?.email || 'user@example.com'}
              </p>
              <div className="flex items-center gap-4 mt-2.5 text-xs text-slate-500 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Member since {formattedDate}
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  JWT Secured
                </span>
              </div>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {!isEditingProfile && (
              <button
                type="button"
                onClick={() => {
                  setName(user?.name || '');
                  setEmail(user?.email || '');
                  setIsEditingProfile(true);
                }}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition shadow-md shadow-indigo-600/20 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                Update Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Sections: Profile Details / Update Section & Password Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* SECTION 1: USER DETAILS / UPDATE FORM */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-7 backdrop-blur-sm flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">
                    {isEditingProfile ? 'Update Profile Details' : 'User Information'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {isEditingProfile
                      ? 'Modify your account name and email below'
                      : 'Current registered personal credentials'}
                  </p>
                </div>
              </div>

              {/* Toggle Update Button if in view mode */}
              {!isEditingProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setName(user?.name || '');
                    setEmail(user?.email || '');
                    setIsEditingProfile(true);
                  }}
                  className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 px-3 py-1.5 rounded-lg border border-indigo-500/30 transition cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Update
                </button>
              )}
            </div>

            {/* VIEW MODE: First show user details */}
            {!isEditingProfile ? (
              <div className="mt-6 space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Full Name
                  </span>
                  <p className="text-base font-semibold text-white">
                    {user?.name || 'Not provided'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Email Address
                  </span>
                  <p className="text-base font-semibold text-white">
                    {user?.email || 'Not provided'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                      Account Type
                    </span>
                    <p className="text-sm font-semibold text-indigo-400">
                      Standard Administrator
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                    <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                      User ID
                    </span>
                    <p className="text-sm font-mono text-slate-300 truncate" title={user?.id || user?._id}>
                      {user?.id || user?._id || 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Prominent Action Button to Update */}
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setName(user?.name || '');
                      setEmail(user?.email || '');
                      setIsEditingProfile(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/25 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    Update Profile Details
                  </button>
                </div>
              </div>
            ) : (
              /* EDIT MODE: Form to update profile data */
              <form onSubmit={handleProfileSubmit} className="mt-6 space-y-5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="name@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Your email address is also used for login authentication.
                  </p>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isUpdatingProfile}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
                  >
                    {isUpdatingProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving Changes...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelEditProfile}
                    disabled={isUpdatingProfile}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* SECTION 2: PASSWORD SECURITY & UPDATE */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-7 backdrop-blur-sm flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between pb-5 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Security & Password</h3>
                  <p className="text-xs text-slate-400">
                    {isChangingPassword
                      ? 'Enter your current and new password below'
                      : 'Account credentials protection status'}
                  </p>
                </div>
              </div>

              {!isChangingPassword && (
                <button
                  type="button"
                  onClick={() => setIsChangingPassword(true)}
                  className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  Change
                </button>
              )}
            </div>

            {/* PASSWORD VIEW MODE */}
            {!isChangingPassword ? (
              <div className="mt-6 space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                    Password Security
                  </span>
                  <div className="flex items-center justify-between pt-1">
                    <p className="text-sm font-mono text-slate-300 tracking-wider">••••••••••••</p>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                      Bcrypt Encrypted
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                    <Shield className="w-4 h-4 text-indigo-400" />
                    Security Recommendations
                  </div>
                  <ul className="text-xs text-slate-400 space-y-1 list-disc list-inside">
                    <li>Use at least 6 characters with mixed letters and numbers</li>
                    <li>Avoid reusing passwords across public services</li>
                    <li>Update your password periodically</li>
                  </ul>
                </div>

                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => setIsChangingPassword(true)}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-sm transition-all cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    Update Password
                  </button>
                </div>
              </div>
            ) : (
              /* PASSWORD EDIT MODE */
              <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
                {/* Current Password */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1.5">
                    Current Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      placeholder="Min. 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm New Password */}
                <div>
                  <label className="block text-xs font-medium text-slate-300 uppercase tracking-wider mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      placeholder="Repeat new password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-white placeholder-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 text-slate-200 font-medium text-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isUpdatingPassword ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving Password...
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        Save New Password
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancelPassword}
                    disabled={isUpdatingPassword}
                    className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-sm font-medium transition cursor-pointer border border-slate-800"
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Profile;
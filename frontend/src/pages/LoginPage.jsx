import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BellRing,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GraduationCap,
  Handshake,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useStudentContext } from '../context/StudentContext';
import { extractApiError } from '../services/api';
import {
  ACADEMIC_SEMESTERS,
  COURSES_BY_DEPARTMENT,
  DEPARTMENTS,
  GENDERS,
  YEARS_OF_STUDY,
  calculateAge,
} from '../utils/academicData';

const INITIAL_REGISTER = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  dateOfBirth: '',
  gender: '',
  department: '',
  course: '',
  yearOfStudy: '',
  academicSemester: '',
  registerNumber: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  parentName: '',
  admissionDate: new Date().toISOString().split('T')[0],
};

function FieldErr({ msg }) {
  if (!msg) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-500">
      <AlertCircle className="h-3 w-3 shrink-0" />
      <span>{msg}</span>
    </p>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, registerAccount } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { toast } = useToast();
  const { notifyDataChanged } = useStudentContext();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Sign-In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Create-Account (Student Registration without mobile number) state
  const [reg, setReg] = useState(INITIAL_REGISTER);

  const availableCourses = useMemo(() => {
    if (reg.department && COURSES_BY_DEPARTMENT[reg.department]) {
      return COURSES_BY_DEPARTMENT[reg.department];
    }
    return [];
  }, [reg.department]);

  const computedAge = useMemo(() => calculateAge(reg.dateOfBirth), [reg.dateOfBirth]);

  const handleRegChange = (e) => {
    const { name, value } = e.target;
    setReg((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'department') {
        const list = COURSES_BY_DEPARTMENT[value] || [];
        next.course = list[0] || '';
      }
      return next;
    });
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setBannerError('');
    setFieldErrors({});

    if (!loginEmail.trim() || !loginPassword) {
      setBannerError('Please enter both your email address and password.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await login({ email: loginEmail.trim(), password: loginPassword });
      toast.success(res.message || 'Signed in successfully.', 'Welcome to CourseFlow');
      notifyDataChanged();
      navigate('/', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to sign in.');
      setBannerError(parsed.message);
      toast.error(parsed.message, 'Sign In Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const validateCreateAccount = () => {
    const errs = {};
    const required = [
      ['fullName', 'Full name is required'],
      ['email', 'Email address is required'],
      ['password', 'Password is required'],
      ['dateOfBirth', 'Date of birth is required'],
      ['gender', 'Gender is required'],
      ['department', 'Department is required'],
      ['course', 'Course is required'],
      ['yearOfStudy', 'Year of study is required'],
      ['academicSemester', 'Academic semester is required'],
      ['registerNumber', 'Register number is required'],
      ['address', 'Address is required'],
      ['city', 'City is required'],
      ['state', 'State is required'],
      ['pincode', 'Pincode is required'],
      ['parentName', 'Parent/Guardian name is required'],
      ['admissionDate', 'Admission date is required'],
    ];
    required.forEach(([k, msg]) => {
      if (!reg[k] || String(reg[k]).trim() === '') errs[k] = msg;
    });

    if (!errs.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reg.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }
    if (!errs.password && reg.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    if (reg.password !== reg.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    if (!errs.pincode && !/^[0-9]{5,6}$/.test(reg.pincode.trim())) {
      errs.pincode = 'Pincode must be 5 or 6 digits';
    }
    if (!errs.registerNumber && !/^[A-Za-z0-9\-_]{4,25}$/.test(reg.registerNumber.trim())) {
      errs.registerNumber = 'Use 4–25 alphanumeric characters';
    }
    if (!errs.dateOfBirth) {
      const age = calculateAge(reg.dateOfBirth);
      if (age === null || age < 15 || age > 100) {
        errs.dateOfBirth = 'Student age must be between 15 and 100 years';
      }
    }
    return errs;
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setBannerError('');
    const errs = validateCreateAccount();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setBannerError('Please fix the highlighted fields to create your student account.');
      return;
    }

    try {
      setSubmitting(true);
      setFieldErrors({});
      const { confirmPassword: _cp, ...payload } = reg;
      const res = await registerAccount(payload);
      toast.success(res.message || 'Account created and student registered!', 'Account Ready');
      notifyDataChanged();
      navigate('/', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to create account.');
      setFieldErrors(parsed.errors || {});
      setBannerError(parsed.message);
      toast.error(parsed.message, 'Registration Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-mesh-light min-h-screen px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Bar */}
      <div className="mx-auto mb-6 flex max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-crimson-700 to-crimson-500 text-white shadow-crimson">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              CourseFlow
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-widest text-crimson-600 dark:text-crimson-300">
              Student OS & Campus Suite
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-all hover:border-crimson-300 hover:text-crimson-600 dark:border-rose-900/40 dark:bg-obsidian-800 dark:text-rose-200"
          aria-label="Toggle color mode"
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Crimson Hero Showcase */}
        <aside className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-crimson-700 p-7 text-white shadow-2xl lg:col-span-5 lg:p-8">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-crimson-500/25 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-rose-500/15 blur-3xl pointer-events-none" />

          <div className="relative space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-crimson-400/35 bg-crimson-500/20 px-3 py-1 text-xs font-semibold text-crimson-100">
                <Sparkles className="h-3.5 w-3.5" />
                Unified Academic & Career Portal
              </div>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight">
                Welcome to CourseFlow Student Portal
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-rose-100/85">
                Sign in or create your student account to unlock real-time campus analytics,
                technical skill assessments, personalized learning paths, and placement tracking.
              </p>
            </div>

            {/* CourseFlow Feature Grid */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {[
                {
                  icon: Terminal,
                  title: '500-Q Skill Assessments',
                  desc: '10 tech tracks • 20 randomized Qs per test',
                },
                {
                  icon: Compass,
                  title: '100-Course Matcher',
                  desc: 'Beginner to Advanced personalized paths',
                },
                {
                  icon: Globe,
                  title: 'Digital Portfolio',
                  desc: 'Shareable showcase link & verified badges',
                },
                {
                  icon: FileText,
                  title: 'PDF Resume Builder',
                  desc: 'Auto-synced academics & instant export',
                },
                {
                  icon: Briefcase,
                  title: 'Placement Tracker',
                  desc: 'CGPA eligibility, interviews & offers',
                },
                {
                  icon: Handshake,
                  title: 'Alumni Mentorship',
                  desc: '1:1 career guidance & industry referrals',
                },
                {
                  icon: Award,
                  title: 'Event Certificates',
                  desc: 'Verified CERT IDs & instant PDF awards',
                },
                {
                  icon: BellRing,
                  title: 'Smart Alerts & Docs',
                  desc: 'Exams, fees, attendance & ID verification',
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md transition-colors hover:border-crimson-300/40 hover:bg-white/10"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-crimson-500/25 text-crimson-200">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{title}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-rose-100/75">{desc}</p>
                </div>
              ))}
            </div>

            {/* 3-Step Onboarding Flow */}
            <div className="rounded-2xl border border-white/10 bg-black/20 p-4 backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase tracking-wider text-crimson-200">
                How CourseFlow Onboarding Works
              </p>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crimson-500 text-[10px] font-bold text-white">
                    1
                  </span>
                  <p className="text-rose-100/90">
                    <strong>Create Account:</strong> Enter your academic & personal details—no mobile number needed.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crimson-500 text-[10px] font-bold text-white">
                    2
                  </span>
                  <p className="text-rose-100/90">
                    <strong>Auto Student ID:</strong> CourseFlow generates your unique <code className="rounded bg-white/10 px-1 font-mono text-[10px]">STU-YYYY-XXXX</code> record in MongoDB.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-crimson-500 text-[10px] font-bold text-white">
                    3
                  </span>
                  <p className="text-rose-100/90">
                    <strong>Launch Workspace:</strong> Start taking skill tests, building resumes, and tracking placements immediately.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-rose-100/80">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              MongoDB Persistent Registry
            </span>
            <span>Instant PDF & CSV Exports • Dark / Light Mode</span>
          </div>
        </aside>

        {/* Right Authentication Card */}
        <section className="glass-card p-6 sm:p-8 lg:col-span-7">
          {/* Mode Tabs */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-rose-100 bg-rose-50/50 p-1.5 dark:border-rose-900/40 dark:bg-obsidian-900/60">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setBannerError('');
                setFieldErrors({});
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-crimson-700 to-crimson-500 text-white shadow-crimson'
                  : 'text-slate-600 hover:text-crimson-600 dark:text-slate-300'
              }`}
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setBannerError('');
                setFieldErrors({});
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-crimson-700 to-crimson-500 text-white shadow-crimson'
                  : 'text-slate-600 hover:text-crimson-600 dark:text-slate-300'
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </button>
          </div>

          {bannerError && (
            <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-50 p-3.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              <span>{bannerError}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Sign in to your account
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Enter your registered email and password to continue
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Email Address *</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="student@courseflow.edu"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold">Password *</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <LogIn className="h-4 w-4" />
                {submitting ? 'Signing In...' : 'Sign In to CourseFlow'}
              </button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                New student here?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setBannerError('');
                  }}
                  className="font-bold text-crimson-600 hover:underline dark:text-crimson-300"
                >
                  Create Account & Register Student
                </button>
              </p>
            </form>
          ) : (
            /* Create Account + Student Registration (NO mobile number fields) */
            <form onSubmit={handleRegisterSubmit} noValidate className="space-y-5">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Create Account & Register Student
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Complete your student profile below (no mobile number required)
                </p>
              </div>

              {/* Account Credentials & Personal */}
              <div className="space-y-3 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-700 dark:text-crimson-300">
                  <User className="h-3.5 w-3.5" /> Account & Personal Information
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">Full Name *</label>
                    <input
                      type="text"
                      name="fullName"
                      value={reg.fullName}
                      onChange={handleRegChange}
                      placeholder="e.g., Ananya Sharma"
                      className={`input-field ${fieldErrors.fullName ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.fullName} />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      value={reg.email}
                      onChange={handleRegChange}
                      placeholder="student@courseflow.edu"
                      className={`input-field ${fieldErrors.email ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.email} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Password *</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={reg.password}
                      onChange={handleRegChange}
                      placeholder="Min 6 characters"
                      className={`input-field ${fieldErrors.password ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.password} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Confirm Password *</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={reg.confirmPassword}
                      onChange={handleRegChange}
                      placeholder="Re-enter password"
                      className={`input-field ${fieldErrors.confirmPassword ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.confirmPassword} />
                  </div>

                  <div>
                    <label className="mb-1 flex items-center justify-between text-xs font-semibold">
                      <span>Date of Birth *</span>
                      {computedAge !== null && computedAge >= 0 && (
                        <span className="text-[11px] font-bold text-crimson-600 dark:text-crimson-300">
                          {computedAge} yrs
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={reg.dateOfBirth}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.dateOfBirth ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.dateOfBirth} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Gender *</label>
                    <select
                      name="gender"
                      value={reg.gender}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.gender ? 'input-error' : ''}`}
                    >
                      <option value="">Select gender</option>
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                    <FieldErr msg={fieldErrors.gender} />
                  </div>
                </div>
              </div>

              {/* Academic Enrollment */}
              <div className="space-y-3 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-700 dark:text-crimson-300">
                  <BookOpen className="h-3.5 w-3.5" /> Academic Details
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Department *</label>
                    <select
                      name="department"
                      value={reg.department}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.department ? 'input-error' : ''}`}
                    >
                      <option value="">Select department</option>
                      {DEPARTMENTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                    <FieldErr msg={fieldErrors.department} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Course *</label>
                    <select
                      name="course"
                      value={reg.course}
                      onChange={handleRegChange}
                      disabled={!reg.department}
                      className={`input-field disabled:opacity-60 ${
                        fieldErrors.course ? 'input-error' : ''
                      }`}
                    >
                      <option value="">
                        {reg.department ? 'Select course' : 'Select department first'}
                      </option>
                      {availableCourses.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <FieldErr msg={fieldErrors.course} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Register Number *</label>
                    <input
                      type="text"
                      name="registerNumber"
                      value={reg.registerNumber}
                      onChange={handleRegChange}
                      placeholder="REG2026CS001"
                      className={`input-field font-mono uppercase ${
                        fieldErrors.registerNumber ? 'input-error' : ''
                      }`}
                    />
                    <FieldErr msg={fieldErrors.registerNumber} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Admission Date *</label>
                    <input
                      type="date"
                      name="admissionDate"
                      value={reg.admissionDate}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.admissionDate ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.admissionDate} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Year of Study *</label>
                    <select
                      name="yearOfStudy"
                      value={reg.yearOfStudy}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.yearOfStudy ? 'input-error' : ''}`}
                    >
                      <option value="">Select year</option>
                      {YEARS_OF_STUDY.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <FieldErr msg={fieldErrors.yearOfStudy} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Academic Semester *</label>
                    <select
                      name="academicSemester"
                      value={reg.academicSemester}
                      onChange={handleRegChange}
                      className={`input-field ${fieldErrors.academicSemester ? 'input-error' : ''}`}
                    >
                      <option value="">Select semester</option>
                      {ACADEMIC_SEMESTERS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <FieldErr msg={fieldErrors.academicSemester} />
                  </div>
                </div>
              </div>

              {/* Address & Guardian (No Phone Number) */}
              <div className="space-y-3 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-700 dark:text-crimson-300">
                  <MapPin className="h-3.5 w-3.5" /> Address & Guardian Information
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">Street Address *</label>
                    <input
                      type="text"
                      name="address"
                      value={reg.address}
                      onChange={handleRegChange}
                      placeholder="House no., street, landmark"
                      className={`input-field ${fieldErrors.address ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.address} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">City *</label>
                    <input
                      type="text"
                      name="city"
                      value={reg.city}
                      onChange={handleRegChange}
                      placeholder="e.g., Bengaluru"
                      className={`input-field ${fieldErrors.city ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.city} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">State *</label>
                    <input
                      type="text"
                      name="state"
                      value={reg.state}
                      onChange={handleRegChange}
                      placeholder="e.g., Karnataka"
                      className={`input-field ${fieldErrors.state ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.state} />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Pincode *</label>
                    <input
                      type="text"
                      name="pincode"
                      value={reg.pincode}
                      onChange={handleRegChange}
                      placeholder="560001"
                      className={`input-field font-mono ${fieldErrors.pincode ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.pincode} />
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5 text-crimson-600" />
                      Parent / Guardian Name *
                    </label>
                    <input
                      type="text"
                      name="parentName"
                      value={reg.parentName}
                      onChange={handleRegChange}
                      placeholder="e.g., Rajesh Sharma"
                      className={`input-field ${fieldErrors.parentName ? 'input-error' : ''}`}
                    />
                    <FieldErr msg={fieldErrors.parentName} />
                  </div>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating Account...' : 'Create Account & Enter CourseFlow'}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

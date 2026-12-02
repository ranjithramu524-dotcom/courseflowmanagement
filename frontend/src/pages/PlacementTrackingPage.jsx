import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  MapPin,
  Plus,
  Send,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { systemsApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS, YEARS_OF_STUDY, formatDate } from '../utils/academicData';

const STAGES = ['Applied', 'Aptitude', 'Technical Interview', 'HR Interview', 'Offered', 'Rejected'];

export default function PlacementTrackingPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [cgpa, setCgpa] = useState('8.2');
  const [backlogs, setBacklogs] = useState('0');

  const [overview, setOverview] = useState({
    drives: [],
    applications: [],
    stats: {
      totalDrives: 0,
      totalApplications: 0,
      offersCount: 0,
      scheduledInterviews: 0,
      highestPackageLpa: 0,
      averagePackageLpa: 0,
    },
  });
  const [loading, setLoading] = useState(true);

  // New drive modal
  const [showAddDrive, setShowAddDrive] = useState(false);
  const [driveForm, setDriveForm] = useState({
    companyName: '',
    roleTitle: '',
    packageLpa: '12.0',
    location: 'Bengaluru, India',
    driveDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
    minCgpa: '7.0',
    maxBacklogs: '0',
    eligibleDepartments: [],
    eligibleYears: ['3rd Year', '4th Year'],
    description: '',
  });
  const [savingDrive, setSavingDrive] = useState(false);

  // Interview / Offer modal
  const [editingApp, setEditingApp] = useState(null);
  const [appPatch, setAppPatch] = useState({
    stage: 'Technical Interview',
    interviewDate: '',
    interviewMode: 'Online Video / Campus',
    offerPackageLpa: '',
    offerNotes: '',
  });

  const loadPlacements = useCallback(async () => {
    try {
      setLoading(true);
      const data = await systemsApi.getPlacementsOverview({
        studentId: selectedStudentId,
        cgpa,
        backlogs,
      });
      setOverview(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load placement tracking data.').message);
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId, cgpa, backlogs, toast]);

  useEffect(() => {
    loadPlacements();
  }, [loadPlacements]);

  const handleApply = async (drive) => {
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      const res = await systemsApi.applyToDrive({
        studentId: selectedStudentId,
        driveId: drive._id,
        cgpa: Number(cgpa),
        activeBacklogs: Number(backlogs),
      });
      toast.success(res.message, 'Application Submitted');
      loadPlacements();
    } catch (err) {
      toast.error(extractApiError(err, 'Application rejected.').message);
    }
  };

  const handleCreateDrive = async (e) => {
    e.preventDefault();
    try {
      setSavingDrive(true);
      const res = await systemsApi.createPlacementDrive(driveForm);
      toast.success(res.message, 'Drive Published');
      setShowAddDrive(false);
      loadPlacements();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create recruitment drive.').message);
    } finally {
      setSavingDrive(false);
    }
  };

  const openManageApp = (app) => {
    setEditingApp(app);
    setAppPatch({
      stage: app.stage,
      interviewDate: app.interviewDate ? new Date(app.interviewDate).toISOString().slice(0, 16) : '',
      interviewMode: app.interviewMode || 'Online Video / Campus',
      offerPackageLpa: app.offerPackageLpa || app.drive?.packageLpa || '',
      offerNotes: app.offerNotes || '',
    });
  };

  const handleSaveAppUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await systemsApi.updateApplication(editingApp._id, appPatch);
      toast.success(res.message, 'Schedule Updated');
      setEditingApp(null);
      loadPlacements();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update application.').message);
    }
  };

  const { stats, drives, applications } = overview;

  return (
    <div className="space-y-6">
      {/* KPI Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Recruitment Drives"
          value={stats.totalDrives}
          subtitle={`${stats.totalApplications} total applications`}
          icon={Building2}
          accent="crimson"
        />
        <StatCard
          title="Offers Extended"
          value={stats.offersCount}
          subtitle={`${stats.scheduledInterviews} scheduled interviews`}
          icon={Award}
          accent="emerald"
        />
        <StatCard
          title="Highest Package"
          value={`${stats.highestPackageLpa} LPA`}
          subtitle="Top campus offer recorded"
          icon={TrendingUp}
          accent="obsidian"
        />
        <StatCard
          title="Average Package"
          value={`${stats.averagePackageLpa} LPA`}
          subtitle="Across offered candidates"
          icon={Briefcase}
          accent="sky"
        />
      </div>

      {/* Student Selector & Eligibility Checker */}
      <div className="space-y-3">
        <StudentSelector
          selectedStudentId={selectedStudentId}
          onSelect={(id) => setSelectedStudentId(id)}
          label="Check Eligibility & Apply For Student"
        />

        <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Student CGPA (0–10)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={cgpa}
                onChange={(e) => setCgpa(e.target.value)}
                className="input-field w-28 py-1.5 font-mono text-xs font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Active Backlogs
              </label>
              <input
                type="number"
                min="0"
                max="20"
                value={backlogs}
                onChange={(e) => setBacklogs(e.target.value)}
                className="input-field w-28 py-1.5 font-mono text-xs font-bold"
              />
            </div>
          </div>

          <button type="button" onClick={() => setShowAddDrive(true)} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" />
            Add Company Drive
          </button>
        </div>
      </div>

      {/* Company Recruitment Drives */}
      {loading && drives.length === 0 ? (
        <LoadingSpinner fullPage label="Loading recruitment drives..." />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {drives.map((drive) => {
            const elig = drive.eligibility;
            const applied = drive.studentApplication;
            return (
              <div key={drive._id} className="glass-card-hover flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-crimson-500/12 px-2.5 py-0.5 text-[11px] font-bold text-crimson-700 dark:text-crimson-300">
                        {drive.status}
                      </span>
                      <h3 className="mt-2 text-lg font-extrabold text-slate-900 dark:text-white">
                        {drive.companyName} — {drive.roleTitle}
                      </h3>
                    </div>
                    <div className="rounded-2xl bg-gradient-to-br from-obsidian-900 to-crimson-700 px-3 py-1.5 text-center text-white shadow">
                      <span className="block font-mono text-sm font-extrabold">
                        {drive.packageLpa} LPA
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-crimson-500" />
                      {drive.location}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-crimson-500" />
                      Drive: {formatDate(drive.driveDate)}
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {drive.description}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                    <span className="rounded-md bg-rose-50 px-2 py-1 font-semibold text-slate-700 dark:bg-obsidian-900 dark:text-rose-100">
                      Min CGPA: {drive.minCgpa}
                    </span>
                    <span className="rounded-md bg-rose-50 px-2 py-1 font-semibold text-slate-700 dark:bg-obsidian-900 dark:text-rose-100">
                      Max Backlogs: {drive.maxBacklogs}
                    </span>
                    <span className="rounded-md bg-rose-50 px-2 py-1 font-semibold text-slate-700 dark:bg-obsidian-900 dark:text-rose-100">
                      Years: {(drive.eligibleYears || []).join(', ') || 'All'}
                    </span>
                  </div>

                  {elig && (
                    <div
                      className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                        elig.isEligible
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {elig.isEligible ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>{elig.eligibilityNotes}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-rose-100 pt-4 dark:border-rose-900/40">
                  <span className="text-[11px] text-slate-500">
                    {(drive.eligibleDepartments || []).length
                      ? drive.eligibleDepartments.join(', ')
                      : 'All Departments Eligible'}
                  </span>

                  {applied ? (
                    <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      Stage: {applied.stage}
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!selectedStudentId || (elig && !elig.isEligible)}
                      onClick={() => handleApply(drive)}
                      className="btn-primary py-2 text-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Apply Now
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interview Schedules & Offer Records */}
      <div className="glass-card p-6">
        <h3 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
          Interview Schedules & Placement Offer Records
        </h3>

        {applications.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No student applications recorded yet. Check eligibility and apply to a drive above.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-rose-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-rose-900/40 dark:text-rose-200/70">
                <tr>
                  <th className="py-3 pr-4">Student</th>
                  <th className="py-3 pr-4">Company & Role</th>
                  <th className="py-3 pr-4">CGPA</th>
                  <th className="py-3 pr-4">Stage</th>
                  <th className="py-3 pr-4">Interview Schedule</th>
                  <th className="py-3 pr-4">Offer CTC</th>
                  <th className="py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100/70 dark:divide-rose-950/50">
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td className="py-3 pr-4 font-bold text-slate-900 dark:text-white">
                      {app.student?.fullName}{' '}
                      <span className="font-mono text-[11px] text-crimson-600 dark:text-crimson-300">
                        ({app.student?.studentId})
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                      {app.drive?.companyName} — {app.drive?.roleTitle}
                    </td>
                    <td className="py-3 pr-4 font-mono">{app.cgpa}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          app.stage === 'Offered'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : app.stage === 'Rejected'
                            ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'bg-crimson-500/12 text-crimson-700 dark:text-crimson-300'
                        }`}
                      >
                        {app.stage}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {app.interviewDate
                        ? `${new Date(app.interviewDate).toLocaleString()} (${app.interviewMode})`
                        : 'Not scheduled yet'}
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {app.stage === 'Offered'
                        ? `${app.offerPackageLpa || app.drive?.packageLpa} LPA`
                        : '—'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openManageApp(app)}
                        className="btn-secondary py-1 px-3 text-[11px]"
                      >
                        Schedule / Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Company Drive Modal */}
      {showAddDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateDrive}
            className="glass-card max-h-[90vh] w-full max-w-xl overflow-y-auto border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/50 dark:bg-obsidian-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Add Company Recruitment Drive
              </h3>
              <button type="button" onClick={() => setShowAddDrive(false)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Company Name *"
                value={driveForm.companyName}
                onChange={(e) => setDriveForm({ ...driveForm, companyName: e.target.value })}
                className="input-field"
              />
              <input
                required
                placeholder="Role Title *"
                value={driveForm.roleTitle}
                onChange={(e) => setDriveForm({ ...driveForm, roleTitle: e.target.value })}
                className="input-field"
              />
              <input
                required
                type="number"
                step="0.5"
                placeholder="Package (LPA) *"
                value={driveForm.packageLpa}
                onChange={(e) => setDriveForm({ ...driveForm, packageLpa: e.target.value })}
                className="input-field"
              />
              <input
                required
                type="date"
                value={driveForm.driveDate}
                onChange={(e) => setDriveForm({ ...driveForm, driveDate: e.target.value })}
                className="input-field"
              />
              <input
                placeholder="Location"
                value={driveForm.location}
                onChange={(e) => setDriveForm({ ...driveForm, location: e.target.value })}
                className="input-field"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.1"
                  placeholder="Min CGPA"
                  value={driveForm.minCgpa}
                  onChange={(e) => setDriveForm({ ...driveForm, minCgpa: e.target.value })}
                  className="input-field"
                />
                <input
                  type="number"
                  placeholder="Max Backlogs"
                  value={driveForm.maxBacklogs}
                  onChange={(e) => setDriveForm({ ...driveForm, maxBacklogs: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Eligible Years (leave unchecked for all)
              </label>
              <div className="flex flex-wrap gap-2">
                {YEARS_OF_STUDY.map((yr) => {
                  const checked = driveForm.eligibleYears.includes(yr);
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() =>
                        setDriveForm({
                          ...driveForm,
                          eligibleYears: checked
                            ? driveForm.eligibleYears.filter((y) => y !== yr)
                            : [...driveForm.eligibleYears, yr],
                        })
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        checked
                          ? 'bg-crimson-600 text-white'
                          : 'border border-slate-200 dark:border-rose-900/40'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Eligible Departments (optional — empty = all)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DEPARTMENTS.map((dept) => {
                  const checked = driveForm.eligibleDepartments.includes(dept);
                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() =>
                        setDriveForm({
                          ...driveForm,
                          eligibleDepartments: checked
                            ? driveForm.eligibleDepartments.filter((d) => d !== dept)
                            : [...driveForm.eligibleDepartments, dept],
                        })
                      }
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        checked
                          ? 'bg-crimson-600 text-white'
                          : 'border border-slate-200 dark:border-rose-900/40'
                      }`}
                    >
                      {dept}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              placeholder="Role summary & recruitment rounds..."
              value={driveForm.description}
              onChange={(e) => setDriveForm({ ...driveForm, description: e.target.value })}
              className="input-field resize-none"
            />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddDrive(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={savingDrive} className="btn-primary">
                {savingDrive ? 'Publishing...' : 'Create Drive'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Interview / Offer Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian-950/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveAppUpdate}
            className="glass-card w-full max-w-md border border-rose-200 bg-white p-6 shadow-2xl dark:border-rose-900/50 dark:bg-obsidian-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {editingApp.student?.fullName} • {editingApp.drive?.companyName}
              </h3>
              <button type="button" onClick={() => setEditingApp(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Recruitment Stage</label>
              <select
                value={appPatch.stage}
                onChange={(e) => setAppPatch({ ...appPatch, stage: e.target.value })}
                className="input-field"
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Interview Date & Time</label>
              <input
                type="datetime-local"
                value={appPatch.interviewDate}
                onChange={(e) => setAppPatch({ ...appPatch, interviewDate: e.target.value })}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Interview Venue / Link</label>
              <input
                type="text"
                value={appPatch.interviewMode}
                onChange={(e) => setAppPatch({ ...appPatch, interviewMode: e.target.value })}
                className="input-field"
              />
            </div>

            {appPatch.stage === 'Offered' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Offered Package (LPA)</label>
                <input
                  type="number"
                  step="0.5"
                  value={appPatch.offerPackageLpa}
                  onChange={(e) => setAppPatch({ ...appPatch, offerPackageLpa: e.target.value })}
                  className="input-field"
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingApp(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Update
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

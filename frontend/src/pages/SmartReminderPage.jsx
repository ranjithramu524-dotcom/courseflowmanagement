import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  FileWarning,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { systemsApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/academicData';

const CATEGORIES = ['Exam', 'Fee Payment', 'Assignment', 'Attendance Warning'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const CATEGORY_META = {
  Exam: { icon: CalendarClock, color: 'text-crimson-600 bg-crimson-500/12 dark:text-crimson-300' },
  'Fee Payment': { icon: CreditCard, color: 'text-amber-600 bg-amber-500/12 dark:text-amber-300' },
  Assignment: { icon: BookOpen, color: 'text-emerald-600 bg-emerald-500/12 dark:text-emerald-300' },
  'Attendance Warning': {
    icon: AlertTriangle,
    color: 'text-rose-600 bg-rose-500/15 dark:text-rose-300',
  },
};

function getUrgencyTag(dueDate, status) {
  if (status !== 'Active') return { label: status, cls: 'bg-slate-500/12 text-slate-600 dark:text-slate-300' };
  const diffDays = Math.ceil((new Date(dueDate) - new Date()) / 86400000);
  if (diffDays < 0) return { label: `Overdue (${Math.abs(diffDays)}d)`, cls: 'bg-crimson-600 text-white' };
  if (diffDays === 0) return { label: 'Due Today', cls: 'bg-crimson-500 text-white' };
  if (diffDays <= 3) return { label: `Due in ${diffDays}d`, cls: 'bg-amber-500/20 text-amber-700 dark:text-amber-300' };
  return { label: `In ${diffDays} days`, cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };
}

export default function SmartReminderPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [reminders, setReminders] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    completed: 0,
    overdue: 0,
    critical: 0,
  });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    category: 'Exam',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    priority: 'High',
    amountDue: '',
    attendancePercentage: '',
  });

  const loadReminders = useCallback(async () => {
    try {
      setLoading(true);
      const data = await systemsApi.getReminders({
        studentId: selectedStudentId,
        category: categoryFilter,
      });
      setReminders(data.reminders || []);
      setSummary(data.summary || { total: 0, active: 0, completed: 0, overdue: 0, critical: 0 });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load reminders.').message);
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId, categoryFilter, toast]);

  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      setCreating(true);
      const res = await systemsApi.createReminder({
        studentId: selectedStudentId,
        ...form,
      });
      toast.success(res.message, 'Reminder Scheduled');
      setForm((prev) => ({ ...prev, title: '', description: '', amountDue: '', attendancePercentage: '' }));
      loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create reminder.').message);
    } finally {
      setCreating(false);
    }
  };

  const handleAutoGenerate = async () => {
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      const res = await systemsApi.generateSmartReminders(selectedStudentId);
      toast.success(res.message, 'Smart Alerts Generated');
      loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to generate smart alerts.').message);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const res = await systemsApi.updateReminder(id, { status });
      toast.success(res.message);
      loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update reminder.').message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await systemsApi.deleteReminder(id);
      toast.success(res.message);
      loadReminders();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete reminder.').message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Active Alerts" value={summary.active} icon={BellRing} accent="crimson" />
        <StatCard title="Overdue" value={summary.overdue} icon={FileWarning} accent="obsidian" />
        <StatCard title="High / Critical" value={summary.critical} icon={AlertTriangle} accent="amber" />
        <StatCard title="Completed" value={summary.completed} icon={CheckCircle2} accent="emerald" />
      </div>

      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Manage Smart Reminders For"
      />

      {/* Add Reminder + Smart Auto-Generate */}
      <form onSubmit={handleCreate} className="glass-card space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-3 dark:border-rose-900/40">
          <div className="flex items-center gap-2">
            <BellRing className="h-5 w-5 text-crimson-600" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Create Academic Alert or Deadline
            </h2>
          </div>

          <button
            type="button"
            onClick={handleAutoGenerate}
            disabled={!selectedStudentId}
            className="btn-secondary py-2 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-crimson-600" />
            Auto-Generate 4 Academic Alerts
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Alert Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Reminder Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Data Structures Mid-Term"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Due / Event Date *</label>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="input-field"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Instructions or notes (e.g., Hall Ticket required)"
            className="input-field sm:col-span-2"
          />
          {form.category === 'Fee Payment' ? (
            <input
              type="number"
              value={form.amountDue}
              onChange={(e) => setForm({ ...form, amountDue: e.target.value })}
              placeholder="Amount Due (e.g., 42500)"
              className="input-field"
            />
          ) : form.category === 'Attendance Warning' ? (
            <input
              type="number"
              min="0"
              max="100"
              value={form.attendancePercentage}
              onChange={(e) => setForm({ ...form, attendancePercentage: e.target.value })}
              placeholder="Current Attendance %"
              className="input-field"
            />
          ) : (
            <button type="submit" disabled={creating || !selectedStudentId} className="btn-primary">
              <Plus className="h-4 w-4" />
              {creating ? 'Adding...' : 'Add Reminder'}
            </button>
          )}
        </div>

        {(form.category === 'Fee Payment' || form.category === 'Attendance Warning') && (
          <div className="flex justify-end">
            <button type="submit" disabled={creating || !selectedStudentId} className="btn-primary">
              <Plus className="h-4 w-4" />
              {creating ? 'Adding...' : 'Add Reminder'}
            </button>
          </div>
        )}
      </form>

      {/* Reminders List */}
      <div className="glass-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Scheduled Alerts & Deadlines
          </h3>
          <div className="flex flex-wrap gap-2">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  categoryFilter === cat
                    ? 'bg-crimson-600 text-white shadow-crimson'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-rose-900/40 dark:bg-obsidian-900 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading smart reminders..." />
        ) : reminders.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No reminders found. Click &ldquo;Auto-Generate 4 Academic Alerts&rdquo; above to test all 4 alert types!
          </p>
        ) : (
          <div className="space-y-3">
            {reminders.map((rem) => {
              const meta = CATEGORY_META[rem.category] || CATEGORY_META.Exam;
              const Icon = meta.icon;
              const urgency = getUrgencyTag(rem.dueDate, rem.status);
              return (
                <div
                  key={rem._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.color}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {rem.title}
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${urgency.cls}`}>
                          {urgency.label}
                        </span>
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-obsidian-800 dark:text-rose-100">
                          {rem.priority}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {rem.category} • Due: {formatDate(rem.dueDate)}
                        {rem.amountDue ? ` • Fee Due: ₹${rem.amountDue.toLocaleString()}` : ''}
                        {rem.attendancePercentage !== null && rem.attendancePercentage !== undefined
                          ? ` • Attendance: ${rem.attendancePercentage}%`
                          : ''}
                      </p>
                      {rem.description && (
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {rem.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {rem.status === 'Active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rem._id, 'Completed')}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rem._id, 'Dismissed')}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(rem._id)}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-100 dark:hover:bg-obsidian-700"
                      title="Delete Reminder"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

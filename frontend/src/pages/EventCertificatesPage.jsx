import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  Download,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { hubApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { exportEventCertificatePdf } from '../utils/pdfExport';
import { formatDate } from '../utils/academicData';

const EVENT_CATEGORIES = [
  'Hackathon',
  'Technical Symposium',
  'Workshop',
  'Research Conference',
  'Cultural & Leadership',
];

const EVENT_ROLES = ['Winner', 'Runner-Up', 'Participant', 'Speaker', 'Coordinator'];

export default function EventCertificatesPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);

  const [form, setForm] = useState({
    eventName: '',
    eventCategory: 'Hackathon',
    role: 'Winner',
    eventDate: new Date().toISOString().split('T')[0],
    organizer: 'CourseFlow Innovation Cell',
    remarks: 'For outstanding technical creativity and teamwork.',
  });

  const loadCertificates = useCallback(async (studentId = '') => {
    try {
      setLoading(true);
      const data = await hubApi.getCertificates(studentId);
      setCertificates(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load certificates.').message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCertificates(selectedStudentId);
  }, [loadCertificates, selectedStudentId]);

  const handleIssue = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      setIssuing(true);
      const res = await hubApi.issueCertificate({
        studentId: selectedStudentId,
        ...form,
      });
      toast.success(res.message, 'Certificate Generated');
      setForm((prev) => ({ ...prev, eventName: '' }));
      loadCertificates(selectedStudentId);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to issue certificate.').message);
    } finally {
      setIssuing(false);
    }
  };

  const handleDelete = async (cert) => {
    try {
      const res = await hubApi.deleteCertificate(cert._id);
      toast.success(res.message);
      loadCertificates(selectedStudentId);
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete certificate.').message);
    }
  };

  const handleDownload = (cert) => {
    exportEventCertificatePdf(cert);
    toast.success(`Downloaded certificate ${cert.certificateId}.`, 'PDF Downloaded');
  };

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Generate Event Certificates For"
      />

      {/* Issue Certificate Form */}
      <form onSubmit={handleIssue} className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2.5 border-b border-rose-100 pb-3 dark:border-rose-900/40">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Generate Official Event Certificate
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Automatically assigns a verified certificate ID and creates a downloadable PDF award
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="mb-1 block text-xs font-semibold">College Event Name *</label>
            <input
              type="text"
              required
              value={form.eventName}
              onChange={(e) => setForm({ ...form, eventName: e.target.value })}
              placeholder="e.g., CrimsonHack National 2026"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Event Category</label>
            <select
              value={form.eventCategory}
              onChange={(e) => setForm({ ...form, eventCategory: e.target.value })}
              className="input-field"
            >
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Participation Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="input-field"
            >
              {EVENT_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Event Date *</label>
            <input
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Organizing Body</label>
            <input
              type="text"
              value={form.organizer}
              onChange={(e) => setForm({ ...form, organizer: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Citation / Remarks</label>
            <input
              type="text"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={issuing || !selectedStudentId}
            className="btn-primary"
          >
            <PlusCircle className="h-4 w-4" />
            {issuing ? 'Generating Certificate...' : 'Issue Event Certificate'}
          </button>
        </div>
      </form>

      {/* Issued Certificates Gallery */}
      {loading ? (
        <LoadingSpinner fullPage label="Loading issued certificates..." />
      ) : certificates.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Award className="mx-auto h-10 w-10 text-crimson-500/70" />
          <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
            No event certificates issued yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Fill out the event form above to automatically generate and download a verified PDF certificate.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {certificates.map((cert) => (
            <div
              key={cert._id}
              className="overflow-hidden rounded-2xl border-2 border-crimson-600/30 bg-white shadow-lg dark:border-crimson-500/40 dark:bg-obsidian-800"
            >
              {/* Ornate Crimson Certificate Header */}
              <div className="relative bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-700 p-5 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-bold text-crimson-100">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {cert.certificateId}
                  </span>
                  <span className="rounded-full bg-crimson-500/30 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    {cert.role}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-extrabold tracking-tight">{cert.eventName}</h3>
                <p className="mt-0.5 text-xs text-crimson-100/85">
                  Awarded to <strong>{cert.student?.fullName}</strong> ({cert.student?.studentId})
                </p>
              </div>

              <div className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span>{cert.eventCategory} • {cert.organizer}</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Calendar className="h-3.5 w-3.5 text-crimson-500" />
                    {formatDate(cert.eventDate)}
                  </span>
                </div>

                {cert.remarks && (
                  <p className="rounded-xl bg-rose-50/60 px-3 py-2 text-xs italic text-slate-600 dark:bg-obsidian-900/60 dark:text-slate-300">
                    “{cert.remarks}”
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 border-t border-rose-100 pt-3 dark:border-rose-900/40">
                  <button
                    type="button"
                    onClick={() => handleDelete(cert)}
                    className="btn-secondary py-1.5 text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(cert)}
                    className="btn-primary py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Certificate PDF
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

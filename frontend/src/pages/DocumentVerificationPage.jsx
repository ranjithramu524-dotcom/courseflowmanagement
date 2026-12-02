import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileWarning,
  ShieldCheck,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { systemsApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate, getPhotoUrl } from '../utils/academicData';

const DOCUMENT_TYPES = [
  'Government ID Proof',
  'College ID Card',
  'Academic Transcript / Marksheet',
  'Transfer / Migration Certificate',
  'Skill / Event Certificate',
  'Internship Offer Letter',
];

const STATUS_BADGE = {
  Verified: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Pending: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Rejected: 'bg-crimson-500/15 text-crimson-700 dark:text-crimson-300',
};

export default function DocumentVerificationPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [documents, setDocuments] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, verified: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  const [documentType, setDocumentType] = useState(DOCUMENT_TYPES[0]);
  const [documentTitle, setDocumentTitle] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const [reviewRemarks, setReviewRemarks] = useState({});

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await systemsApi.getDocuments({
        studentId: selectedStudentId,
        status: statusFilter,
      });
      setDocuments(data.documents || []);
      setSummary(data.summary || { total: 0, pending: 0, verified: 0, rejected: 0 });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load verification documents.').message);
    } finally {
      setLoading(false);
    }
  }, [selectedStudentId, statusFilter, toast]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    if (!file) {
      toast.warning('Please select a PDF or image file to upload.');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('studentId', selectedStudentId);
      formData.append('documentType', documentType);
      formData.append('documentTitle', documentTitle);
      formData.append('documentNumber', documentNumber);
      formData.append('file', file);

      const res = await systemsApi.uploadDocument(formData);
      toast.success(res.message, 'Document Uploaded');
      setDocumentTitle('');
      setDocumentNumber('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      loadDocuments();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload document.').message);
    } finally {
      setUploading(false);
    }
  };

  const handleReview = async (doc, verificationStatus) => {
    try {
      const remarks =
        reviewRemarks[doc._id] ||
        (verificationStatus === 'Verified'
          ? 'Verified against official university records.'
          : 'Document illegible or mismatched; please re-upload.');
      const res = await systemsApi.reviewDocument(doc._id, {
        verificationStatus,
        adminRemarks: remarks,
      });
      toast.success(res.message, `Document ${verificationStatus}`);
      loadDocuments();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to update verification status.').message);
    }
  };

  const handleDelete = async (doc) => {
    try {
      const res = await systemsApi.deleteDocument(doc._id);
      toast.success(res.message);
      loadDocuments();
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to delete document.').message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Documents" value={summary.total} icon={FileCheck2} accent="crimson" />
        <StatCard title="Pending Review" value={summary.pending} icon={Clock} accent="amber" />
        <StatCard title="Verified" value={summary.verified} icon={ShieldCheck} accent="emerald" />
        <StatCard title="Rejected" value={summary.rejected} icon={FileWarning} accent="obsidian" />
      </div>

      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Verify Documents For Student"
      />

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="glass-card space-y-4 p-6">
        <div className="flex items-center gap-2.5 border-b border-rose-100 pb-3 dark:border-rose-900/40">
          <UploadCloud className="h-5 w-5 text-crimson-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Upload Certificate or ID Proof
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports PDF, JPG, PNG, and WEBP up to 10MB for administrative verification
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Document Type</label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              className="input-field"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Document Title *</label>
            <input
              type="text"
              required
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              placeholder="e.g., National ID / Semester 4 Marksheet"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Document / Reference No.</label>
            <input
              type="text"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              placeholder="Optional ID / Serial No."
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Select File *</label>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="input-field py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading || !selectedStudentId}
            className="btn-primary"
          >
            <UploadCloud className="h-4 w-4" />
            {uploading ? 'Uploading...' : 'Submit for Verification'}
          </button>
        </div>
      </form>

      {/* Verification Queue & Tracking */}
      <div className="glass-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Verification Status & Admin Approval Queue
          </h3>
          <div className="flex flex-wrap gap-2">
            {['All', 'Pending', 'Verified', 'Rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  statusFilter === st
                    ? 'bg-crimson-600 text-white shadow-crimson'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-rose-900/40 dark:bg-obsidian-900 dark:text-slate-300'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading verification queue..." />
        ) : documents.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            No documents found for the current filter.
          </p>
        ) : (
          <div className="space-y-3.5">
            {documents.map((doc) => (
              <div
                key={doc._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50 lg:flex-row lg:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {doc.documentTitle}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[doc.verificationStatus] || STATUS_BADGE.Pending
                      }`}
                    >
                      {doc.verificationStatus}
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-obsidian-800 dark:text-rose-100">
                      {doc.documentType}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Student: <strong>{doc.student?.fullName}</strong> ({doc.student?.studentId})
                    {doc.documentNumber ? ` • Ref: ${doc.documentNumber}` : ''} • Uploaded{' '}
                    {formatDate(doc.createdAt)}
                  </p>

                  {doc.adminRemarks && (
                    <p className="text-xs font-medium text-crimson-700 dark:text-crimson-300">
                      Admin Remarks: {doc.adminRemarks}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={getPhotoUrl(doc.fileUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary py-1.5 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Inspect File
                  </a>
                  <input
                    type="text"
                    placeholder="Admin remarks..."
                    value={reviewRemarks[doc._id] ?? ''}
                    onChange={(e) =>
                      setReviewRemarks((prev) => ({ ...prev, [doc._id]: e.target.value }))
                    }
                    className="input-field w-44 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleReview(doc, 'Verified')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(doc, 'Rejected')}
                    className="inline-flex items-center gap-1 rounded-xl bg-crimson-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-crimson-800"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc)}
                    className="rounded-lg p-2 text-rose-500 hover:bg-rose-100 dark:hover:bg-obsidian-700"
                    title="Delete Document"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

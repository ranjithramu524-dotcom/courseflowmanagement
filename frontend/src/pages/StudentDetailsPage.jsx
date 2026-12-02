import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Download,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Power,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { studentApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useStudentContext } from '../context/StudentContext';
import { calculateAge, formatDate } from '../utils/academicData';
import { exportStudentProfilePdf } from '../utils/pdfExport';
import Avatar from '../components/common/Avatar';
import StatusBadge from '../components/common/StatusBadge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ConfirmModal from '../components/common/ConfirmModal';
import StudentForm from '../components/students/StudentForm';

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-slate-100 py-2.5 last:border-b-0 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      <span
        className={`text-sm font-semibold text-slate-900 dark:text-white ${
          mono ? 'font-mono' : ''
        }`}
      >
        {value || '—'}
      </span>
    </div>
  );
}

export default function StudentDetailsPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { notifyDataChanged } = useStudentContext();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(searchParams.get('edit') === 'true');
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [serverMessage, setServerMessage] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadStudent = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await studentApi.getStudentById(id);
      setStudent(data);
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to load student profile.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadStudent();
  }, [loadStudent]);

  useEffect(() => {
    setIsEditing(searchParams.get('edit') === 'true');
  }, [searchParams]);

  const openEditMode = () => {
    setServerErrors({});
    setServerMessage('');
    setSearchParams({ edit: 'true' });
    setIsEditing(true);
  };

  const closeEditMode = () => {
    setSearchParams({});
    setIsEditing(false);
  };

  const handleUpdate = async (formData) => {
    try {
      setSubmitting(true);
      setServerErrors({});
      setServerMessage('');
      const res = await studentApi.updateStudent(student._id, formData);
      setStudent(res.data);
      toast.success(res.message || 'Student profile updated.', 'Changes Saved');
      notifyDataChanged();
      closeEditMode();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to update student profile.');
      setServerErrors(parsed.errors);
      setServerMessage(parsed.message);
      toast.error(parsed.message, 'Update Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!student) return;
    try {
      const nextStatus = student.status === 'Active' ? 'Inactive' : 'Active';
      const res = await studentApi.updateStudentStatus(student._id, nextStatus);
      setStudent(res.data);
      toast.success(res.message, 'Status Updated');
      notifyDataChanged();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to update status.');
      toast.error(parsed.message);
    }
  };

  const handleDelete = async () => {
    if (!student) return;
    try {
      setDeleting(true);
      const res = await studentApi.deleteStudent(student._id);
      toast.success(res.message, 'Student Deleted');
      notifyDataChanged();
      navigate('/students');
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to delete student.');
      toast.error(parsed.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!student) return;
    exportStudentProfilePdf(student);
    toast.success(`Downloaded PDF dossier for ${student.fullName}.`, 'PDF Generated');
  };

  if (loading) {
    return <LoadingSpinner fullPage label="Loading student profile..." />;
  }

  if (error || !student) {
    return (
      <div className="glass-card p-8 text-center">
        <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
          {error || 'Student record not found'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/students')}
          className="btn-primary mt-5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Students
        </button>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <button type="button" onClick={closeEditMode} className="btn-secondary py-2 text-xs">
            <ArrowLeft className="h-4 w-4" />
            Back to Profile View
          </button>
        </div>

        <StudentForm
          mode="edit"
          initialStudent={student}
          onSubmit={handleUpdate}
          onCancel={closeEditMode}
          submitting={submitting}
          serverErrors={serverErrors}
          serverMessage={serverMessage}
        />
      </div>
    );
  }

  const age = calculateAge(student.dateOfBirth);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/students')}
          className="btn-secondary py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" />
          All Students
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleStatus}
            className="btn-secondary py-2 text-xs"
          >
            <Power className="h-4 w-4" />
            Set {student.status === 'Active' ? 'Inactive' : 'Active'}
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
          <button type="button" onClick={openEditMode} className="btn-primary py-2 text-xs">
            <Pencil className="h-4 w-4" />
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="btn-danger py-2 text-xs"
          >
            <Trash2 className="h-4 w-4" />
            Delete Student
          </button>
        </div>
      </div>

      {/* Hero Profile Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-crimson-700 p-6 text-white shadow-xl sm:p-8">
        <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-crimson-500/25 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar
              src={student.profilePhoto}
              name={student.fullName}
              size="xl"
              className="ring-4 ring-white/20"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-crimson-100 ring-1 ring-white/15">
                  {student.studentId}
                </span>
                <StatusBadge status={student.status} />
              </div>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {student.fullName}
              </h2>
              <p className="mt-1 text-sm text-rose-100/80">
                {student.course} • {student.department}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-crimson-100">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {student.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {student.mobileNumber}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-crimson-200">
              Register Number
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold text-white">
              {student.registerNumber}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-rose-100/80">
              <Calendar className="h-3 w-3" />
              Registered: {formatDate(student.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Detailed Profile Sections */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
              <User className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Personal Information
            </h3>
          </div>
          <InfoRow label="Full Name" value={student.fullName} />
          <InfoRow label="Student ID" value={student.studentId} mono />
          <InfoRow
            label="Date of Birth"
            value={`${formatDate(student.dateOfBirth)}${age !== null ? ` (${age} years)` : ''}`}
          />
          <InfoRow label="Gender" value={student.gender} />
          <InfoRow label="Registration Date" value={formatDate(student.createdAt)} />
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300">
              <GraduationCap className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Academic Information
            </h3>
          </div>
          <InfoRow label="Register Number" value={student.registerNumber} mono />
          <InfoRow label="Department" value={student.department} />
          <InfoRow label="Course" value={student.course} />
          <InfoRow label="Year of Study" value={student.yearOfStudy} />
          <InfoRow label="Academic Semester" value={student.academicSemester} />
          <InfoRow label="Admission Date" value={formatDate(student.admissionDate)} />
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
              <MapPin className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Contact Information
            </h3>
          </div>
          <InfoRow label="Email Address" value={student.email} />
          <InfoRow label="Mobile Number" value={student.mobileNumber} />
          <InfoRow label="Street Address" value={student.address} />
          <InfoRow label="City" value={student.city} />
          <InfoRow label="State" value={student.state} />
          <InfoRow label="Pincode" value={student.pincode} mono />
        </div>

        <div className="glass-card p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Guardian Information
            </h3>
          </div>
          <InfoRow label="Parent / Guardian Name" value={student.parentName} />
          <InfoRow label="Parent Contact Number" value={student.parentContactNumber} />
          <InfoRow label="Current Status" value={student.status} />
          <InfoRow label="Last Updated" value={formatDate(student.updatedAt)} />
        </div>
      </div>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Student Profile"
        message={`Are you sure you want to permanently delete ${student.fullName} (${student.studentId}) from the database?`}
        confirmText="Delete Student"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}

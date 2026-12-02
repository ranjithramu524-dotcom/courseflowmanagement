import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Code2,
  ExternalLink,
  FolderGit2,
  Globe,
  Mail,
  MapPin,
  Share2,
} from 'lucide-react';
import { systemsApi, extractApiError } from '../services/api';
import Avatar from '../components/common/Avatar';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useToast } from '../context/ToastContext';

export default function PublicPortfolioPage() {
  const { slug } = useParams();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await systemsApi.getPortfolio(slug);
        if (active) setData(res);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Portfolio not found.').message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-mesh-light p-8">
        <LoadingSpinner fullPage label="Loading student digital portfolio..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-mesh-light p-6">
        <div className="glass-card max-w-md p-8 text-center">
          <p className="text-lg font-bold text-crimson-600">{error || 'Portfolio unavailable'}</p>
          <Link to="/portfolio-builder" className="btn-primary mt-5">
            <ArrowLeft className="h-4 w-4" />
            Return to Portfolio Builder
          </Link>
        </div>
      </div>
    );
  }

  const { student, portfolio, verifiedAssessments = [], issuedCertificates = [] } = data;

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Portfolio URL copied to clipboard!');
    } catch {
      toast.info(window.location.href);
    }
  };

  return (
    <div className="min-h-screen bg-mesh-light px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Utility Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/portfolio-builder" className="btn-secondary py-2 text-xs">
            <ArrowLeft className="h-4 w-4" />
            Back to CourseFlow
          </Link>
          <button type="button" onClick={copyUrl} className="btn-primary py-2 text-xs">
            <Share2 className="h-4 w-4" />
            Share Portfolio URL
          </button>
        </div>

        {/* Hero Showcase Card */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-obsidian-950 via-obsidian-900 to-crimson-700 p-8 text-white shadow-2xl">
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-crimson-500/25 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar
                src={student.profilePhoto}
                name={student.fullName}
                size="xl"
                className="ring-4 ring-white/25"
              />
              <div>
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-bold text-crimson-100">
                  {student.studentId} • {student.department}
                </span>
                <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight">{student.fullName}</h1>
                <p className="mt-1 text-sm font-medium text-crimson-100">
                  {portfolio.tagline || `${student.course} (${student.yearOfStudy})`}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-rose-100/85">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {student.email}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {student.city}, {student.state}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {portfolio.socialLinks?.github && (
                <a
                  href={portfolio.socialLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
                >
                  GitHub <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {portfolio.socialLinks?.linkedin && (
                <a
                  href={portfolio.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
                >
                  LinkedIn <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {portfolio.socialLinks?.website && (
                <a
                  href={portfolio.socialLinks.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold hover:bg-white/20"
                >
                  <Globe className="h-3 w-3" /> Website
                </a>
              )}
            </div>
          </div>

          {portfolio.about && (
            <p className="relative mt-6 border-t border-white/10 pt-5 text-sm leading-relaxed text-rose-50/90">
              {portfolio.about}
            </p>
          )}
        </section>

        {/* Technical Skills & Verified Assessments */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="glass-card p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Code2 className="h-5 w-5 text-crimson-600" />
              Technical Skills
            </h2>
            <div className="flex flex-wrap gap-2">
              {(portfolio.skills || []).map((skill) => (
                <span
                  key={skill}
                  className="rounded-xl bg-crimson-500/12 px-3 py-1.5 text-xs font-bold text-crimson-700 dark:text-crimson-200"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Verified Skill Assessments
            </h2>
            {verifiedAssessments.length === 0 ? (
              <p className="text-xs text-slate-400">No verified assessments recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {verifiedAssessments.slice(0, 4).map((a) => (
                  <div
                    key={a._id}
                    className="flex items-center justify-between rounded-xl bg-rose-50/50 px-3 py-2 text-xs dark:bg-obsidian-900/60"
                  >
                    <span className="font-semibold text-slate-800 dark:text-white">
                      {a.topicTitle}
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      {a.proficiencyLevel} ({a.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Projects Showcase */}
        <div className="glass-card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <FolderGit2 className="h-5 w-5 text-crimson-600" />
            Featured Projects
          </h2>
          {!(portfolio.projects || []).length ? (
            <p className="text-xs text-slate-400">No projects published yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {portfolio.projects.map((proj, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-rose-200/70 bg-white/80 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {proj.title}
                    </h3>
                    {proj.techStack && (
                      <span className="rounded-md bg-crimson-500/10 px-2 py-0.5 text-[11px] font-semibold text-crimson-700 dark:text-crimson-300">
                        {proj.techStack}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {proj.description}
                  </p>
                  <div className="mt-3 flex gap-3 text-xs font-semibold text-crimson-600 dark:text-crimson-300">
                    {proj.liveUrl && (
                      <a href={proj.liveUrl} target="_blank" rel="noreferrer" className="hover:underline">
                        Live Demo ↗
                      </a>
                    )}
                    {proj.repoUrl && (
                      <a href={proj.repoUrl} target="_blank" rel="noreferrer" className="hover:underline">
                        Source Code ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Certificates & Achievements */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="glass-card p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Award className="h-5 w-5 text-crimson-600" />
              Certificates
            </h2>
            <div className="space-y-2">
              {(portfolio.certificates || []).map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-rose-50/50 px-3 py-2 text-xs dark:bg-obsidian-900/60"
                >
                  <span className="font-bold text-slate-800 dark:text-white">{c.title}</span>
                  <span className="text-slate-500">
                    {c.issuer} {c.year ? `(${c.year})` : ''}
                  </span>
                </div>
              ))}
              {issuedCertificates.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-3 py-2 text-xs dark:bg-emerald-950/30"
                >
                  <span className="font-bold text-slate-800 dark:text-white">
                    {c.eventName} ({c.role})
                  </span>
                  <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    {c.certificateId}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Award className="h-5 w-5 text-crimson-600" />
              Achievements & Honors
            </h2>
            {!(portfolio.achievements || []).length ? (
              <p className="text-xs text-slate-400">No achievements listed yet.</p>
            ) : (
              <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-700 dark:text-slate-200">
                {portfolio.achievements.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

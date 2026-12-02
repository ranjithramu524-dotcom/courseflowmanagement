import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FolderGit2,
  Globe,
  Plus,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { systemsApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';

const EMPTY_PROJECT = { title: '', techStack: '', description: '', liveUrl: '', repoUrl: '' };
const EMPTY_CERT = { title: '', issuer: '', year: '2026', credentialUrl: '' };

export default function DigitalPortfolioPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState('');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [slug, setSlug] = useState('');
  const [tagline, setTagline] = useState('');
  const [about, setAbout] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([{ ...EMPTY_PROJECT }]);
  const [certificates, setCertificates] = useState([{ ...EMPTY_CERT }]);
  const [achInput, setAchInput] = useState('');
  const [achievements, setAchievements] = useState([]);
  const [socialLinks, setSocialLinks] = useState({ github: '', linkedin: '', website: '' });
  const [isPublic, setIsPublic] = useState(true);
  const [verifiedAssessments, setVerifiedAssessments] = useState([]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const data = await systemsApi.getPortfolio(selectedId);
        if (!active) return;
        setStudent(data.student);
        const p = data.portfolio;
        setSlug(p.slug || data.student.studentId.toLowerCase());
        setTagline(p.tagline || '');
        setAbout(p.about || '');
        setSkills(p.skills || []);
        setProjects(p.projects?.length ? p.projects : [{ ...EMPTY_PROJECT }]);
        setCertificates(p.certificates?.length ? p.certificates : [{ ...EMPTY_CERT }]);
        setAchievements(p.achievements || []);
        setSocialLinks(p.socialLinks || { github: '', linkedin: '', website: '' });
        setIsPublic(p.isPublic !== false);
        setVerifiedAssessments(data.verifiedAssessments || []);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load digital portfolio.').message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedId, toast]);

  const shareUrl = `${window.location.origin}/portfolio/${slug || student?.studentId?.toLowerCase() || ''}`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success('Shareable portfolio URL copied to clipboard!', 'Link Copied');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.info(shareUrl, 'Shareable Portfolio Link');
    }
  };

  const handleSave = async () => {
    if (!selectedId) return;
    try {
      setSaving(true);
      const res = await systemsApi.savePortfolio(selectedId, {
        slug,
        tagline,
        about,
        skills,
        projects: projects.filter((p) => p.title.trim()),
        certificates: certificates.filter((c) => c.title.trim()),
        achievements,
        isPublic,
        socialLinks,
      });
      setSlug(res.data.slug);
      toast.success(res.message, 'Portfolio Published');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save portfolio.').message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedId}
        onSelect={(id, st) => {
          setSelectedId(id);
          if (st) setStudent(st);
        }}
        label="Manage Digital Portfolio For"
      />

      {!selectedId ? null : loading ? (
        <LoadingSpinner fullPage label="Loading digital portfolio..." />
      ) : (
        <div className="space-y-6">
          {/* Shareable Link Banner */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-700 p-5 text-white">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-crimson-200">
                <Share2 className="h-4 w-4" />
                Shareable Digital Portfolio Link
              </div>
              <p className="mt-1 truncate font-mono text-sm font-bold text-white">{shareUrl}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Share Link'}
              </button>
              <Link
                to={`/portfolio/${slug || student?.studentId?.toLowerCase()}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-bold text-obsidian-900 shadow-md hover:bg-crimson-50"
              >
                <ExternalLink className="h-4 w-4 text-crimson-600" />
                Open Public Portfolio
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Portfolio Profile & Skills */}
            <div className="glass-card space-y-4 p-6 xl:col-span-5">
              <div className="flex items-center justify-between border-b border-rose-100 pb-3 dark:border-rose-900/40">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Globe className="h-5 w-5 text-crimson-600" />
                  Portfolio Identity & Skills
                </h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="h-4 w-4 accent-crimson-600"
                  />
                  Publicly Shareable
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Custom Portfolio Slug</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '-'))}
                  placeholder="stu-2026-0001"
                  className="input-field font-mono text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Portfolio Tagline</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g., Full-Stack Engineer • Open Source Contributor"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">About / Bio</label>
                <textarea
                  rows={3}
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  className="input-field resize-none"
                />
              </div>

              {/* Technical Skills */}
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                  <Code2 className="h-3.5 w-3.5 text-crimson-600" /> Technical Skills
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const v = skillInput.trim();
                        if (v && !skills.includes(v)) setSkills([...skills, v]);
                        setSkillInput('');
                      }
                    }}
                    placeholder="Add skill (e.g., TypeScript, Docker)"
                    className="input-field"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = skillInput.trim();
                      if (v && !skills.includes(v)) setSkills([...skills, v]);
                      setSkillInput('');
                    }}
                    className="btn-secondary px-3"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {skills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1 rounded-lg bg-crimson-500/12 px-2.5 py-1 text-xs font-semibold text-crimson-700 dark:text-crimson-200"
                    >
                      {sk}
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((item) => item !== sk))}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Verified Assessment Badges */}
              {verifiedAssessments.length > 0 && (
                <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-3.5 dark:border-rose-900/40 dark:bg-obsidian-900/60">
                  <p className="text-xs font-bold text-crimson-700 dark:text-crimson-300">
                    Verified Skill Badges (Auto-Synced)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {verifiedAssessments.map((a) => (
                      <span
                        key={a._id}
                        className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300"
                      >
                        {a.topicTitle}: {a.proficiencyLevel} ({a.percentage}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Social Links */}
              <div className="grid grid-cols-1 gap-2.5">
                <input
                  type="url"
                  value={socialLinks.github}
                  onChange={(e) => setSocialLinks({ ...socialLinks, github: e.target.value })}
                  placeholder="GitHub URL"
                  className="input-field py-2 text-xs"
                />
                <input
                  type="url"
                  value={socialLinks.linkedin}
                  onChange={(e) => setSocialLinks({ ...socialLinks, linkedin: e.target.value })}
                  placeholder="LinkedIn URL"
                  className="input-field py-2 text-xs"
                />
                <input
                  type="url"
                  value={socialLinks.website}
                  onChange={(e) => setSocialLinks({ ...socialLinks, website: e.target.value })}
                  placeholder="Personal Website URL"
                  className="input-field py-2 text-xs"
                />
              </div>
            </div>

            {/* Projects, Certificates & Achievements */}
            <div className="space-y-5 xl:col-span-7">
              <div className="glass-card space-y-3 p-6">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <FolderGit2 className="h-5 w-5 text-crimson-600" />
                    Showcase Projects
                  </h3>
                  <button
                    type="button"
                    onClick={() => setProjects([...projects, { ...EMPTY_PROJECT }])}
                    className="text-xs font-semibold text-crimson-600 hover:underline dark:text-crimson-300"
                  >
                    + Add Project
                  </button>
                </div>

                {projects.map((proj, idx) => (
                  <div
                    key={idx}
                    className="space-y-2.5 rounded-2xl border border-rose-100 bg-rose-50/30 p-4 dark:border-rose-900/40 dark:bg-obsidian-900/50"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setProjects(next);
                        }}
                        placeholder="Project Title"
                        className="input-field py-2 text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={proj.techStack}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...next[idx], techStack: e.target.value };
                          setProjects(next);
                        }}
                        placeholder="Tech Stack"
                        className="input-field py-2 text-xs"
                      />
                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setProjects(projects.filter((_, i) => i !== idx))}
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-100 dark:hover:bg-obsidian-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setProjects(next);
                      }}
                      placeholder="Project highlights and measurable outcomes..."
                      className="input-field resize-none py-2 text-xs"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="url"
                        value={proj.liveUrl}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...next[idx], liveUrl: e.target.value };
                          setProjects(next);
                        }}
                        placeholder="Live Demo URL"
                        className="input-field py-1.5 text-xs"
                      />
                      <input
                        type="url"
                        value={proj.repoUrl}
                        onChange={(e) => {
                          const next = [...projects];
                          next[idx] = { ...next[idx], repoUrl: e.target.value };
                          setProjects(next);
                        }}
                        placeholder="GitHub Repo URL"
                        className="input-field py-1.5 text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="glass-card space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Award className="h-5 w-5 text-crimson-600" />
                    Certificates & Achievements
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCertificates([...certificates, { ...EMPTY_CERT }])}
                    className="text-xs font-semibold text-crimson-600 hover:underline dark:text-crimson-300"
                  >
                    + Add Certificate
                  </button>
                </div>

                {certificates.map((cert, idx) => (
                  <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <input
                      type="text"
                      value={cert.title}
                      onChange={(e) => {
                        const next = [...certificates];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setCertificates(next);
                      }}
                      placeholder="Certificate Title"
                      className="input-field py-2 text-xs sm:col-span-5"
                    />
                    <input
                      type="text"
                      value={cert.issuer}
                      onChange={(e) => {
                        const next = [...certificates];
                        next[idx] = { ...next[idx], issuer: e.target.value };
                        setCertificates(next);
                      }}
                      placeholder="Issuer"
                      className="input-field py-2 text-xs sm:col-span-4"
                    />
                    <input
                      type="text"
                      value={cert.year}
                      onChange={(e) => {
                        const next = [...certificates];
                        next[idx] = { ...next[idx], year: e.target.value };
                        setCertificates(next);
                      }}
                      placeholder="Year"
                      className="input-field py-2 text-xs sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => setCertificates(certificates.filter((_, i) => i !== idx))}
                      className="flex items-center justify-center rounded-lg p-2 text-rose-500 hover:bg-rose-50 sm:col-span-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                <div>
                  <label className="mb-1 block text-xs font-semibold">Achievements</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={achInput}
                      onChange={(e) => setAchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const v = achInput.trim();
                          if (v && !achievements.includes(v)) setAchievements([...achievements, v]);
                          setAchInput('');
                        }
                      }}
                      placeholder="Add honor or award (e.g., Smart India Hackathon Finalist)"
                      className="input-field"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const v = achInput.trim();
                        if (v && !achievements.includes(v)) setAchievements([...achievements, v]);
                        setAchInput('');
                      }}
                      className="btn-secondary px-3"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {achievements.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-obsidian-900 dark:text-rose-100"
                      >
                        {a}
                        <button
                          type="button"
                          onClick={() => setAchievements(achievements.filter((x) => x !== a))}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-rose-100 pt-4 dark:border-rose-900/40">
                  <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
                    <Save className="h-4 w-4" />
                    {saving ? 'Publishing...' : 'Save & Publish Portfolio'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

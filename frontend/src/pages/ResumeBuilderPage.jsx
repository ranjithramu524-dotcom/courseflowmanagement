import { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  Save,
  Plus,
  Trash2,
  Sparkles,
  Award,
  Code2,
  Briefcase,
  Link2,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { hubApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { exportResumePdf } from '../utils/pdfExport';
import { formatDate } from '../utils/academicData';

const EMPTY_PROJECT = { title: '', techStack: '', description: '', link: '' };

export default function ResumeBuilderPage() {
  const { toast } = useToast();
  const [selectedId, setSelectedId] = useState('');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [headline, setHeadline] = useState('');
  const [summary, setSummary] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([{ ...EMPTY_PROJECT }]);
  const [achievementInput, setAchievementInput] = useState('');
  const [achievements, setAchievements] = useState([]);
  const [certInput, setCertInput] = useState('');
  const [certifications, setCertifications] = useState([]);
  const [links, setLinks] = useState({ github: '', linkedin: '', portfolio: '' });
  const [template, setTemplate] = useState('executive');

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const data = await hubApi.getResume(selectedId);
        if (!active) return;
        const st = data.student;
        const res = data.resume;
        setStudent(st);
        if (res) {
          setHeadline(res.headline || '');
          setSummary(res.summary || '');
          setSkills(res.skills || []);
          setProjects(res.projects?.length ? res.projects : [{ ...EMPTY_PROJECT }]);
          setAchievements(res.achievements || []);
          setCertifications(res.certifications || []);
          setLinks(res.links || { github: '', linkedin: '', portfolio: '' });
          setTemplate(res.template || 'executive');
        } else {
          setHeadline(`${st.course} Candidate • ${st.department}`);
          setSummary(
            `Motivated ${st.yearOfStudy} ${st.course} student in ${st.department} passionate about building impactful software and solving real-world engineering challenges.`
          );
          setSkills(['JavaScript', 'React.js', 'Node.js', 'MongoDB']);
          setProjects([{ ...EMPTY_PROJECT }]);
          setAchievements([]);
          setCertifications([]);
          setLinks({ github: '', linkedin: '', portfolio: '' });
          setTemplate('executive');
        }
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load student resume.').message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [selectedId, toast]);

  const addTag = (value, setValue, list, setList) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) {
      setList([...list, trimmed]);
    }
    setValue('');
  };

  const handleSave = async () => {
    if (!selectedId) return;
    try {
      setSaving(true);
      const res = await hubApi.saveResume(selectedId, {
        headline,
        summary,
        skills,
        projects: projects.filter((p) => p.title.trim()),
        achievements,
        certifications,
        links,
        template,
      });
      toast.success(res.message, 'Resume Saved');
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to save resume.').message);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!student) return;
    exportResumePdf(student, {
      headline,
      summary,
      skills,
      projects: projects.filter((p) => p.title.trim()),
      achievements,
      certifications,
      links,
      template,
    });
    toast.success(`Generated PDF resume for ${student.fullName}.`, 'Resume Downloaded');
  };

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedId}
        onSelect={(id, st) => {
          setSelectedId(id);
          if (st) setStudent(st);
        }}
        label="Build Resume For Student"
      />

      {!selectedId ? null : loading ? (
        <LoadingSpinner fullPage label="Loading resume workspace..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left Editor Panel */}
          <div className="space-y-5 xl:col-span-6">
            <div className="glass-card space-y-4 p-6">
              <div className="flex items-center justify-between border-b border-rose-100 pb-3 dark:border-rose-900/40">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-crimson-600 dark:text-crimson-300" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Resume Content Editor
                  </h2>
                </div>
                <select
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="input-field w-auto py-1.5 text-xs"
                >
                  <option value="executive">Executive Crimson</option>
                  <option value="modern">Modern Split</option>
                  <option value="minimal">Clean Minimal</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Professional Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Full-Stack Developer & AI Enthusiast"
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Career Summary
                </label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize your technical focus, strengths, and career objective..."
                  className="input-field resize-none"
                />
              </div>

              {/* Skills */}
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                        addTag(skillInput, setSkillInput, skills, setSkills);
                      }
                    }}
                    placeholder="Add skill (e.g., React, Python, SQL)"
                    className="input-field"
                  />
                  <button
                    type="button"
                    onClick={() => addTag(skillInput, setSkillInput, skills, setSkills)}
                    className="btn-secondary shrink-0 px-3"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded-lg bg-crimson-500/12 px-2.5 py-1 text-xs font-semibold text-crimson-700 dark:text-crimson-200"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((s) => s !== skill))}
                        className="hover:text-crimson-900 dark:hover:text-white"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Briefcase className="h-3.5 w-3.5 text-crimson-600" /> Key Projects
                  </label>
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
                    className="space-y-2.5 rounded-2xl border border-rose-100 bg-rose-50/30 p-3.5 dark:border-rose-900/40 dark:bg-obsidian-900/50"
                  >
                    <div className="flex items-center justify-between gap-2">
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
                    <input
                      type="text"
                      value={proj.techStack}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...next[idx], techStack: e.target.value };
                        setProjects(next);
                      }}
                      placeholder="Tech Stack (e.g., React, Express, MongoDB)"
                      className="input-field py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) => {
                        const next = [...projects];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setProjects(next);
                      }}
                      placeholder="Impact & key engineering accomplishments..."
                      className="input-field resize-none py-2 text-xs"
                    />
                  </div>
                ))}
              </div>

              {/* Achievements & Certifications */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Award className="h-3.5 w-3.5 text-crimson-600" /> Achievements
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={achievementInput}
                      onChange={(e) => setAchievementInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(achievementInput, setAchievementInput, achievements, setAchievements);
                        }
                      }}
                      placeholder="e.g., 1st Place Hackathon"
                      className="input-field py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addTag(achievementInput, setAchievementInput, achievements, setAchievements)
                      }
                      className="btn-secondary px-2.5 py-2"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {achievements.map((item) => (
                      <li
                        key={item}
                        className="flex items-center justify-between rounded-lg bg-rose-50/50 px-2.5 py-1 text-xs dark:bg-obsidian-900/60"
                      >
                        <span className="truncate">{item}</span>
                        <button
                          type="button"
                          onClick={() => setAchievements(achievements.filter((a) => a !== item))}
                          className="ml-2 text-rose-500"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <Sparkles className="h-3.5 w-3.5 text-crimson-600" /> Certifications
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={certInput}
                      onChange={(e) => setCertInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(certInput, setCertInput, certifications, setCertifications);
                        }
                      }}
                      placeholder="e.g., AWS Cloud Practitioner"
                      className="input-field py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        addTag(certInput, setCertInput, certifications, setCertifications)
                      }
                      className="btn-secondary px-2.5 py-2"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1">
                    {certifications.map((item) => (
                      <li
                        key={item}
                        className="flex items-center justify-between rounded-lg bg-rose-50/50 px-2.5 py-1 text-xs dark:bg-obsidian-900/60"
                      >
                        <span className="truncate">{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setCertifications(certifications.filter((c) => c !== item))
                          }
                          className="ml-2 text-rose-500"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Links */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Link2 className="h-3.5 w-3.5 text-crimson-600" /> Developer & Social Links
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="url"
                    value={links.github}
                    onChange={(e) => setLinks({ ...links, github: e.target.value })}
                    placeholder="GitHub URL"
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={links.linkedin}
                    onChange={(e) => setLinks({ ...links, linkedin: e.target.value })}
                    placeholder="LinkedIn URL"
                    className="input-field py-2 text-xs"
                  />
                  <input
                    type="url"
                    value={links.portfolio}
                    onChange={(e) => setLinks({ ...links, portfolio: e.target.value })}
                    placeholder="Portfolio URL"
                    className="input-field py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-rose-100 pt-4 dark:border-rose-900/40">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="btn-secondary"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-primary"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Resume to MongoDB'}
                </button>
              </div>
            </div>
          </div>

          {/* Right Live Resume Sheet Preview */}
          <div className="xl:col-span-6">
            <div className="sticky top-24 overflow-hidden rounded-2xl border border-rose-200/80 bg-white text-slate-900 shadow-2xl">
              {/* Sheet Header */}
              <div
                className={`p-7 text-white ${
                  template === 'minimal'
                    ? 'border-b-4 border-crimson-600 bg-obsidian-950'
                    : 'bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-700'
                }`}
              >
                <h3 className="text-2xl font-extrabold tracking-tight">
                  {student?.fullName || 'Student Name'}
                </h3>
                <p className="mt-1 text-sm font-medium text-crimson-200">
                  {headline || `${student?.course} • ${student?.department}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-rose-100/85">
                  <span>{student?.email}</span>
                  <span>•</span>
                  <span>{student?.mobileNumber}</span>
                  <span>•</span>
                  <span>
                    {student?.city}, {student?.state}
                  </span>
                </div>
              </div>

              <div className="space-y-5 p-7 text-sm">
                {summary && (
                  <div>
                    <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                      Professional Summary
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">{summary}</p>
                  </div>
                )}

                <div>
                  <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                    Academic Education
                  </h4>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">
                      {student?.course} — {student?.department}
                    </p>
                    <span className="font-mono text-[11px] text-slate-500">
                      {student?.yearOfStudy} • {student?.academicSemester}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Register No: {student?.registerNumber} • Admitted {formatDate(student?.admissionDate)}
                  </p>
                </div>

                {skills.length > 0 && (
                  <div>
                    <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                      Technical Skills
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-crimson-200 bg-crimson-50 px-2 py-0.5 text-[11px] font-semibold text-crimson-800"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {projects.some((p) => p.title.trim()) && (
                  <div>
                    <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                      Projects
                    </h4>
                    <div className="mt-2 space-y-2.5">
                      {projects
                        .filter((p) => p.title.trim())
                        .map((p, idx) => (
                          <div key={idx}>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900">{p.title}</p>
                              {p.techStack && (
                                <span className="text-[11px] font-medium italic text-crimson-700">
                                  {p.techStack}
                                </span>
                              )}
                            </div>
                            {p.description && (
                              <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                                {p.description}
                              </p>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {achievements.length > 0 && (
                  <div>
                    <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                      Achievements
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {achievements.map((a) => (
                        <li key={a}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {certifications.length > 0 && (
                  <div>
                    <h4 className="border-b border-crimson-600/30 pb-1 text-xs font-extrabold uppercase tracking-widest text-crimson-700">
                      Certifications
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-700">
                      {certifications.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

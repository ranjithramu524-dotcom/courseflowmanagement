import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Code,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import StudentSelector from '../components/common/StudentSelector';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { hubApi, extractApiError } from '../services/api';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/academicData';

const LEVEL_BADGE = {
  Expert: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Advanced: 'bg-crimson-500/15 text-crimson-700 dark:text-crimson-300',
  Intermediate: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Beginner: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
};

export default function SkillAssessmentPage() {
  const { toast } = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [topics, setTopics] = useState([]);
  const [meta, setMeta] = useState({ totalBankQuestions: 500, questionsPerTest: 20, totalTracks: 10 });
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startingTest, setStartingTest] = useState(false);

  const [activeTopic, setActiveTopic] = useState(null);
  const [answers, setAnswers] = useState({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const loadData = useCallback(
    async (studentId = '') => {
      try {
        setLoading(true);
        const [topicsRes, attemptList] = await Promise.all([
          hubApi.getAssessmentTopics(),
          hubApi.getAssessmentHistory(studentId),
        ]);
        setTopics(topicsRes.topics || []);
        if (topicsRes.meta && topicsRes.meta.totalBankQuestions) {
          setMeta(topicsRes.meta);
        }
        setHistory(attemptList);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load skill assessments.').message);
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadData(selectedStudentId);
  }, [loadData, selectedStudentId]);

  useEffect(() => {
    if (!activeTopic || result) return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTopic, result]);

  const startTest = async (topic) => {
    if (!selectedStudentId) {
      toast.warning('Please register and select a student first.');
      return;
    }
    try {
      setStartingTest(true);
      const sessionTopic = await hubApi.startAssessment(topic.id);
      setActiveTopic(sessionTopic);
      setAnswers({});
      setElapsedSeconds(0);
      setResult(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to start assessment session.').message);
    } finally {
      setStartingTest(false);
    }
  };

  const handleSubmitTest = async () => {
    if (!activeTopic || !selectedStudentId) return;
    try {
      setSubmitting(true);
      const res = await hubApi.submitAssessment({
        studentId: selectedStudentId,
        topicId: activeTopic.id,
        questionIds: activeTopic.questions.map((q) => q.id),
        answers,
        durationSeconds: elapsedSeconds,
      });
      setResult(res.data);
      toast.success(res.message, 'Assessment Completed');
      const updatedHistory = await hubApi.getAssessmentHistory(selectedStudentId);
      setHistory(updatedHistory);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(extractApiError(err, 'Unable to submit assessment.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const scrollToQuestion = (qId) => {
    const el = document.getElementById(`question-${qId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="space-y-6">
      <StudentSelector
        selectedStudentId={selectedStudentId}
        onSelect={(id) => setSelectedStudentId(id)}
        label="Evaluate Technical Skills For"
      />

      {loading && topics.length === 0 ? (
        <LoadingSpinner fullPage label="Loading 500-question technical assessment bank..." />
      ) : activeTopic ? (
        <div className="space-y-5">
          {/* Active Test Header */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-800 p-5 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-crimson-200">
                {activeTopic.category} • {activeTopic.difficulty} • {activeTopic.questionCount} Randomized Questions (Pool: {activeTopic.poolSize})
              </p>
              <h2 className="mt-1 text-xl font-extrabold">{activeTopic.title}</h2>
            </div>

            <div className="flex items-center gap-3">
              {!result && (
                <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 font-mono text-sm font-bold">
                  <Clock className="h-4 w-4 text-crimson-300" />
                  {formatTimer(elapsedSeconds)}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveTopic(null);
                  setResult(null);
                }}
                className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Exit Test
              </button>
            </div>
          </div>

          {result ? (
            /* Result Breakdown */
            <div className="space-y-5">
              <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-6">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
                    <Award className="h-8 w-8" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Assessment Result
                    </p>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                      {result.attempt.score} / {result.attempt.totalQuestions} Correct (
                      {result.attempt.percentage}%)
                    </h3>
                    <span
                      className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${
                        LEVEL_BADGE[result.attempt.proficiencyLevel] || LEVEL_BADGE.Beginner
                      }`}
                    >
                      Proficiency: {result.attempt.proficiencyLevel}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => startTest(activeTopic)}
                    disabled={startingTest}
                    className="btn-secondary"
                  >
                    <RotateCcw className="h-4 w-4" />
                    New 20-Question Set
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTopic(null);
                      setResult(null);
                    }}
                    className="btn-primary"
                  >
                    Back to All Tracks
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {result.breakdown.map((q, idx) => (
                  <div key={q.questionId} className="glass-card p-5">
                    <div className="flex items-start gap-3">
                      {q.isCorrect ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-crimson-500" />
                      )}
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          Q{idx + 1}. {q.prompt}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Your answer:{' '}
                          <span className="font-semibold">
                            {q.selectedIndex >= 0 ? q.options[q.selectedIndex] : 'Unanswered'}
                          </span>{' '}
                          • Correct answer:{' '}
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {q.options[q.correctIndex]}
                          </span>
                        </p>
                        <p className="rounded-xl bg-rose-50/50 px-3 py-2 text-xs text-slate-600 dark:bg-obsidian-900/60 dark:text-slate-300">
                          {q.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Live 20-Question Assessment + Question Palette */
            <div className="space-y-4">
              <div className="glass-card sticky top-20 z-20 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    Question Navigator ({Object.keys(answers).length} / {activeTopic.questions.length} answered)
                  </span>
                  <div className="h-2 w-48 overflow-hidden rounded-full bg-rose-100 dark:bg-obsidian-900">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-crimson-700 to-crimson-400 transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          (Object.keys(answers).length / activeTopic.questions.length) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeTopic.questions.map((q, idx) => {
                    const isAnswered = answers[q.id] !== undefined;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => scrollToQuestion(q.id)}
                        className={`h-7 w-7 rounded-lg font-mono text-xs font-bold transition-all ${
                          isAnswered
                            ? 'bg-crimson-600 text-white shadow-sm'
                            : 'border border-slate-200 bg-white text-slate-600 hover:border-crimson-400 dark:border-rose-900/40 dark:bg-obsidian-900 dark:text-slate-300'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeTopic.questions.map((q, idx) => (
                <div key={q.id} id={`question-${q.id}`} className="glass-card p-5">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    <span className="mr-2 font-mono text-crimson-600 dark:text-crimson-300">
                      Q{idx + 1}.
                    </span>
                    {q.prompt}
                  </p>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const chosen = answers[q.id] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                          className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                            chosen
                              ? 'border-crimson-500 bg-crimson-50 text-crimson-800 ring-2 ring-crimson-500/20 dark:bg-crimson-900/35 dark:text-crimson-100'
                              : 'border-slate-200 bg-white/80 text-slate-700 hover:border-crimson-300 dark:border-rose-900/40 dark:bg-obsidian-900/60 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold ${
                              chosen
                                ? 'bg-crimson-600 text-white'
                                : 'bg-slate-100 text-slate-600 dark:bg-obsidian-800 dark:text-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-4">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Answered{' '}
                  <strong className="text-crimson-600 dark:text-crimson-300">
                    {Object.keys(answers).length}
                  </strong>{' '}
                  of {activeTopic.questions.length} questions
                </p>
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  disabled={submitting}
                  className="btn-primary"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? 'Grading 20 Questions...' : 'Submit 20-Question Assessment'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Assessment Tracks + History */
        <div className="space-y-6">
          {/* 500 Question Bank Banner */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-obsidian-950 via-obsidian-900 to-crimson-700 p-5 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Layers className="h-5 w-5 text-crimson-200" />
              </div>
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-crimson-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  CourseFlow Technical Question Bank
                </p>
                <h2 className="text-lg font-extrabold">
                  {meta.totalBankQuestions} Questions Across {meta.totalTracks} Tracks •{' '}
                  {meta.questionsPerTest} Questions Per Test
                </h2>
              </div>
            </div>
            <span className="rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-crimson-100 ring-1 ring-white/15">
              Randomized from 50-question track pools
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {topics.map((topic) => (
              <div key={topic.id} className="glass-card-hover flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-crimson-500/12 px-2.5 py-1 text-[11px] font-bold text-crimson-700 dark:text-crimson-300">
                      <Terminal className="h-3.5 w-3.5" />
                      {topic.category}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {topic.questionCount} Questions / Test (Pool: {topic.poolSize}) •{' '}
                      {topic.durationMinutes} min
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                    {topic.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {topic.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-rose-100 pt-4 dark:border-rose-900/40">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Level: {topic.difficulty}
                  </span>
                  <button
                    type="button"
                    disabled={startingTest}
                    onClick={() => startTest(topic)}
                    className="btn-primary py-2 text-xs"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {startingTest ? 'Loading...' : `Start ${topic.questionCount}-Q Test`}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Assessment History */}
          <div className="glass-card p-6">
            <div className="mb-4 flex items-center gap-2">
              <Code className="h-5 w-5 text-crimson-600 dark:text-crimson-300" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recorded Assessment History
              </h3>
            </div>

            {history.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No technical assessments completed yet for this student.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-rose-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-rose-900/40 dark:text-rose-200/70">
                    <tr>
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Assessment Track</th>
                      <th className="py-3 pr-4">Score</th>
                      <th className="py-3 pr-4">Proficiency</th>
                      <th className="py-3 pr-4">Duration</th>
                      <th className="py-3">Completed On</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose-100/70 dark:divide-rose-950/50">
                    {history.map((item) => (
                      <tr key={item._id}>
                        <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">
                          {item.student?.fullName || 'Student'}{' '}
                          <span className="font-mono text-[11px] text-crimson-600 dark:text-crimson-300">
                            ({item.student?.studentId})
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                          {item.topicTitle}
                        </td>
                        <td className="py-3 pr-4 font-mono font-bold text-slate-900 dark:text-white">
                          {item.score}/{item.totalQuestions} ({item.percentage}%)
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              LEVEL_BADGE[item.proficiencyLevel] || LEVEL_BADGE.Beginner
                            }`}
                          >
                            {item.proficiencyLevel}
                          </span>
                        </td>
                        <td className="py-3 pr-4 font-mono text-slate-500">
                          {formatTimer(item.durationSeconds || 0)}
                        </td>
                        <td className="py-3 text-slate-500">{formatDate(item.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

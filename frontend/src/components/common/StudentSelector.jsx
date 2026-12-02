import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, UserPlus } from 'lucide-react';
import { studentApi } from '../../services/api';
import { useStudentContext } from '../../context/StudentContext';

export default function StudentSelector({
  selectedStudentId,
  onSelect,
  label = 'Active Student Profile',
}) {
  const { refreshTick } = useStudentContext();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const res = await studentApi.getStudents({ page: 1, limit: 100, sortBy: 'fullName', sortOrder: 'asc' });
        if (!active) return;
        const list = res.data || [];
        setStudents(list);
        if (!selectedStudentId && list.length > 0) {
          onSelect(list[0]._id, list[0]);
        } else if (selectedStudentId) {
          const match = list.find((s) => s._id === selectedStudentId);
          if (match) onSelect(match._id, match);
        }
      } catch {
        if (active) setStudents([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick]);

  return (
    <div className="glass-card flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-crimson-500/15 text-crimson-600 dark:text-crimson-300">
          <UserCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {loading
              ? 'Loading registered students...'
              : students.length
              ? `${students.length} registered student(s) available`
              : 'No registered students found in MongoDB'}
          </p>
        </div>
      </div>

      {students.length > 0 ? (
        <select
          value={selectedStudentId || ''}
          onChange={(e) => {
            const found = students.find((s) => s._id === e.target.value);
            onSelect(e.target.value, found || null);
          }}
          className="input-field max-w-sm"
        >
          {students.map((s) => (
            <option key={s._id} value={s._id}>
              {s.fullName} ({s.studentId} • {s.department})
            </option>
          ))}
        </select>
      ) : (
        !loading && (
          <Link to="/register" className="btn-primary py-2 text-xs">
            <UserPlus className="h-4 w-4" />
            Register First Student
          </Link>
        )
      )}
    </div>
  );
}

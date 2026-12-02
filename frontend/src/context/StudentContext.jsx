import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { studentApi, extractApiError } from '../services/api';

const StudentContext = createContext(null);

const emptyStats = {
  summary: {
    totalStudents: 0,
    activeStudents: 0,
    inactiveStudents: 0,
    recentlyRegisteredCount: 0,
    recentlyRegistered7d: 0,
  },
  genderStats: { Male: 0, Female: 0, Other: 0 },
  departmentStats: [],
  courseStats: [],
  yearStats: [],
  registrationTrend: [],
  recentStudents: [],
  activityTimeline: [],
};

export function StudentProvider({ children }) {
  const [stats, setStats] = useState(emptyStats);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refreshStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      setStatsError(null);
      const data = await studentApi.getStats();
      setStats(data);
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to load dashboard statistics.');
      setStatsError(parsed.message);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const notifyDataChanged = useCallback(() => {
    setRefreshTick((t) => t + 1);
    refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return (
    <StudentContext.Provider
      value={{
        stats,
        statsLoading,
        statsError,
        refreshStats,
        notifyDataChanged,
        refreshTick,
      }}
    >
      {children}
    </StudentContext.Provider>
  );
}

export function useStudentContext() {
  const ctx = useContext(StudentContext);
  if (!ctx) {
    throw new Error('useStudentContext must be used within StudentProvider');
  }
  return ctx;
}

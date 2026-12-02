import { useCallback, useEffect, useState } from 'react';
import { studentApi, extractApiError } from '../services/api';
import { useStudentContext } from '../context/StudentContext';

export function useStudents(initialParams = {}) {
  const { refreshTick } = useStudentContext();
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: initialParams.limit || 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [params, setParams] = useState(initialParams);

  const fetchStudents = useCallback(async (overrideParams) => {
    const activeParams = overrideParams || params;
    try {
      setLoading(true);
      setError(null);
      const response = await studentApi.getStudents(activeParams);
      setStudents(response.data || []);
      if (response.pagination) {
        setPagination(response.pagination);
      }
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to fetch student records.');
      setError(parsed.message);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents, refreshTick]);

  return {
    students,
    pagination,
    loading,
    error,
    params,
    setParams,
    refetch: fetchStudents,
  };
}

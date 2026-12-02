import { useEffect, useState } from 'react';
import { getApplications } from '../models/applicationModel';

export function useApplications() {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    getApplications().then(setApplications).catch(result => setError(result.message));
  }, []);
  return { applications, error };
}

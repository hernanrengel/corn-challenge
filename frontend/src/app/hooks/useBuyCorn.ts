import { useState, useEffect } from 'react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export function useBuyCorn(clientId: string) {
  const [cornCount, setCornCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [animate, setAnimate] = useState(false);

  const buyCorn = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${BACKEND_URL}/api/buy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || 'Something went wrong');
        return;
      }

      setCornCount((prev) => prev + 1);
      setAnimate(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown network error';
      setError(`Network error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(''), 5000);
    return () => clearTimeout(timer);
  }, [error]);

  useEffect(() => {
    if (!animate) return;
    const timer = setTimeout(() => setAnimate(false), 500);
    return () => clearTimeout(timer);
  }, [animate]);

  return { cornCount, loading, error, animate, buyCorn };
}

export function useGetCorn() {
  const [totalCornCount, setTotalCornCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getCorn = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${BACKEND_URL}/api/corn`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || 'Something went wrong');
        return;
      }

      setTotalCornCount(() => data.total);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Unknown network error';
      setError(`Network error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return { totalCornCount, loading, error, getCorn };
}

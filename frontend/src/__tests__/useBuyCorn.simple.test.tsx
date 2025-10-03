import { renderHook, act, waitFor } from '@testing-library/react';
import { useBuyCorn, useGetCorn } from '../app/hooks/useBuyCorn';

// Mock fetch
const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('useBuyCorn Hook - Simple Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with correct default values', () => {
    const { result } = renderHook(() => useBuyCorn('test-client'));

    expect(result.current.cornCount).toBe(0);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
    expect(result.current.animate).toBe(false);
    expect(typeof result.current.buyCorn).toBe('function');
  });

  it('should successfully buy corn', async () => {
    const mockResponse = {
      ok: true,
      json: jest.fn().mockResolvedValue({ message: 'total corn', total: 1 }),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useBuyCorn('test-client'));

    await act(async () => {
      await result.current.buyCorn();
    });

    expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/buy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: 'test-client' }),
    });

    await waitFor(() => {
      expect(result.current.cornCount).toBe(1);
      expect(result.current.animate).toBe(true);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('');
    });
  });

  it('should handle rate limit error (429)', async () => {
    const mockResponse = {
      ok: false,
      status: 429,
      json: jest.fn().mockResolvedValue({ error: 'Too Many Requests' }),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useBuyCorn('test-client'));

    await act(async () => {
      await result.current.buyCorn();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Something went wrong');
      expect(result.current.cornCount).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle network errors', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useBuyCorn('test-client'));

    await act(async () => {
      await result.current.buyCorn();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Network error: Network error');
      expect(result.current.cornCount).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle API errors without message', async () => {
    const mockResponse = {
      ok: false,
      status: 500,
      json: jest.fn().mockResolvedValue({}),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useBuyCorn('test-client'));

    await act(async () => {
      await result.current.buyCorn();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Something went wrong');
      expect(result.current.cornCount).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should set loading state during API call', async () => {
    let resolvePromise: (value: any) => void;
    const promise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    
    mockFetch.mockReturnValue(promise as any);

    const { result } = renderHook(() => useBuyCorn('test-client'));

    act(() => {
      result.current.buyCorn();
    });

    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBe('');

    await act(async () => {
      resolvePromise!({
        ok: true,
        json: jest.fn().mockResolvedValue({ message: 'total corn', total: 1 }),
      });
      await promise;
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });
});

describe('useGetCorn Hook - Simple Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with correct default values', () => {
    const { result } = renderHook(() => useGetCorn());

    expect(result.current.totalCornCount).toBe(0);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
    expect(typeof result.current.getCorn).toBe('function');
  });

  it('should successfully get corn count', async () => {
    const mockResponse = {
      ok: true,
      json: jest.fn().mockResolvedValue({ message: 'total corn', total: 42 }),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useGetCorn());

    await act(async () => {
      await result.current.getCorn();
    });

    expect(mockFetch).toHaveBeenCalledWith('http://localhost:5000/api/corn', {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    await waitFor(() => {
      expect(result.current.totalCornCount).toBe(42);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('');
    });
  });

  it('should handle API errors', async () => {
    const mockResponse = {
      ok: false,
      status: 500,
      json: jest.fn().mockResolvedValue({ error: 'Internal server error' }),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useGetCorn());

    await act(async () => {
      await result.current.getCorn();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Something went wrong');
      expect(result.current.totalCornCount).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle network errors', async () => {
    mockFetch.mockRejectedValue(new Error('Network failure'));

    const { result } = renderHook(() => useGetCorn());

    await act(async () => {
      await result.current.getCorn();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Network error: Network failure');
      expect(result.current.totalCornCount).toBe(0);
      expect(result.current.loading).toBe(false);
    });
  });

  it('should handle zero corn count', async () => {
    const mockResponse = {
      ok: true,
      json: jest.fn().mockResolvedValue({ message: 'total corn', total: 0 }),
    };
    mockFetch.mockResolvedValue(mockResponse as any);

    const { result } = renderHook(() => useGetCorn());

    await act(async () => {
      await result.current.getCorn();
    });

    await waitFor(() => {
      expect(result.current.totalCornCount).toBe(0);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe('');
    });
  });
});

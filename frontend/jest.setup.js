import '@testing-library/jest-dom';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    };
  },
  useSearchParams() {
    return new URLSearchParams();
  },
  usePathname() {
    return '/';
  },
}));

// Mock environment variables
process.env.NEXT_PUBLIC_BACKEND_URL = 'http://localhost:5000';

// Mock fetch globally
global.fetch = jest.fn();

// Mock toast notifications
jest.mock('react-toastify', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
    info: jest.fn(),
  },
  ToastContainer: ({ children, ...props }) => {
    // Filter out unknown props to avoid React warnings
    const { autoClose, hideProgressBar, newestOnTop, closeOnClick, rtl, pauseOnFocusLoss, pauseOnHover, ...validProps } = props;
    return <div data-testid="toast-container" {...validProps}>{children}</div>;
  },
}));

// Setup and teardown
beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

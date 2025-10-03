import React from 'react';
import { render, screen } from '@testing-library/react';
import CornBuyer from '../app/components/CornBuyer';

// Mock the hooks
jest.mock('../app/hooks/useBuyCorn', () => ({
  useBuyCorn: jest.fn(() => ({
    cornCount: 0,
    loading: false,
    error: '',
    animate: false,
    buyCorn: jest.fn(),
  })),
  useGetCorn: jest.fn(() => ({
    totalCornCount: 0,
    loading: false,
    error: '',
    getCorn: jest.fn(),
  })),
}));

describe('CornBuyer Component - Basic Tests', () => {
  it('should render without crashing', () => {
    render(<CornBuyer clientId="test-client" />);
    
    // Just check that the component renders
    expect(document.body).toBeInTheDocument();
  });

  it('should contain the main title', () => {
    render(<CornBuyer clientId="test-client" />);
    
    // Use a more flexible approach to find the title
    const titleElement = screen.getByRole('heading', { level: 1 });
    expect(titleElement).toHaveTextContent(/Bob.*Corn/);
  });

  it('should render the buy button', () => {
    render(<CornBuyer clientId="test-client" />);
    
    const button = screen.getByRole('button');
    expect(button).toHaveTextContent('Buy Corn');
  });

  it('should show corn count text', () => {
    render(<CornBuyer clientId="test-client" />);
    
    // Look for the corn count paragraph
    const cornText = screen.getByText(/corn bought/i);
    expect(cornText).toBeInTheDocument();
  });

  it('should show instruction text', () => {
    render(<CornBuyer clientId="test-client" />);
    
    const instructionText = screen.getByText(/you can buy 1 corn per minute/i);
    expect(instructionText).toBeInTheDocument();
  });

  it('should have toast container', () => {
    render(<CornBuyer clientId="test-client" />);
    
    const toastContainer = screen.getByTestId('toast-container');
    expect(toastContainer).toBeInTheDocument();
  });
});

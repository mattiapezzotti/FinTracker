import { render, screen, fireEvent } from '@testing-library/react';
import Homepage from '../pages/Homepage';
import { MemoryRouter } from 'react-router';

const mockNavigate = jest.fn();
jest.mock('react-router', () => ({
    useParams: () => ({ portfolioID: 'p1' }),
    useNavigate: () => mockNavigate,
    Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}));

jest.mock('../utils/authUtils', () => ({
  isAuthenticated: jest.fn(),
}));

jest.mock('../components/FeatureCard', () => (props) => (
  <div data-testid="feature-card">{props.feature.name}</div>
));
jest.mock('../components/DemoSection', () => (props) => (
  <div data-testid="demo-section">{props.demoData.name}</div>
));

describe('Homepage', () => {
  let navigateMock;
  let isAuthenticatedMock;

  beforeEach(() => {
    jest.resetModules();
    navigateMock = jest.fn();
    isAuthenticatedMock = require('../utils/authUtils').isAuthenticated;
  });

  it('renders app name, description, features, demo, CTA, and footer', () => {
    isAuthenticatedMock.mockReturnValue(false);
    render(<Homepage />, { wrapper: MemoryRouter });

    expect(screen.getByText(/monitorare, analizzare e gestire/i)).toBeInTheDocument();
    expect(screen.getByText(/Funzionalità principali/i)).toBeInTheDocument();
    expect(screen.getAllByTestId('feature-card').length).toBeGreaterThan(0);
    expect(screen.getByTestId('demo-section')).toBeInTheDocument();
    expect(screen.getByText(/Pronto a iniziare/i)).toBeInTheDocument();
    expect(screen.getByText(/Tutti i diritti riservati/i)).toBeInTheDocument();
  });

  it('navigates to /registrati when "Inizia gratis" is clicked', () => {
    isAuthenticatedMock.mockReturnValue(false);
    render(<Homepage />, { wrapper: MemoryRouter });

    const btn = screen.getAllByRole('button', { name: /Inizia gratis/i })[0];
    fireEvent.click(btn);
    expect(require('react-router').useNavigate()).toHaveBeenCalledWith('/registrati');
  });

  it('navigates to /accedi when "Accedi" is clicked', () => {
    isAuthenticatedMock.mockReturnValue(false);
    render(<Homepage />, { wrapper: MemoryRouter });

    const btn = screen.getAllByRole('button', { name: /Accedi/i })[0];
    fireEvent.click(btn);
    expect(require('react-router').useNavigate()).toHaveBeenCalledWith('/accedi');
  });
});
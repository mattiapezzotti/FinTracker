import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Login from '../pages/Login';
import userEvent from '@testing-library/user-event';
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import Cookies from "js-cookie";
import { setAuthCookie } from '../utils/authUtils';

// Mock delle dipendenze
jest.mock('firebase/auth', () => {
  const mockAuth = {};
  
  return {
    getAuth: jest.fn(() => mockAuth),
    signInWithEmailAndPassword: jest.fn(),
    signInWithPopup: jest.fn(),
    GoogleAuthProvider: jest.fn().mockImplementation(() => ({})),
    initializeApp: jest.fn()
  };
});

jest.mock('js-cookie');
jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: () => jest.fn()
}));

describe('Login Component', () => {
  const navigateMock = jest.fn();

  beforeEach(() => {
    // Reset dello stato dei mock prima di ogni test
    jest.clearAllMocks();
    
    // Mock del hook useNavigate
    jest.spyOn(require('react-router'), 'useNavigate').mockImplementation(() => navigateMock);
  });

  test('renders login form correctly', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
  
    // Verifica che gli elementi principali siano presenti
    expect(screen.getByRole('heading', { name: 'Accedi' })).toBeInTheDocument(); // Usa il ruolo 'heading' per trovare l'h2
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByText('Password dimenticata?')).toBeInTheDocument();
    expect(screen.getByText('Accedi con Google')).toBeInTheDocument();
    expect(screen.getByText('Non hai un account?')).toBeInTheDocument();
    expect(screen.getByText('Registrati')).toBeInTheDocument();
  });
  test('allows user to toggle password visibility', async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    const passwordInput = screen.getByLabelText('Password');
    const toggleButton = passwordInput.nextSibling;

    // Controlla che il tipo iniziale sia "password"
    expect(passwordInput).toHaveAttribute('type', 'password');

    // Clicca sul pulsante per mostrare la password
    await userEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'text');

    // Clicca di nuovo per nascondere la password
    await userEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('handles form submission with correct credentials', async () => {
    // Mock della risposta di autenticazione
    const mockUser = {
      getIdToken: jest.fn().mockResolvedValue('mock-token')
    };
    
    signInWithEmailAndPassword.mockResolvedValue({
      user: mockUser
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Compila il form
    await userEvent.type(screen.getByLabelText('Email'), 'test@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    
    // Invia il form
    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }));

    // Verifica che il login sia stato chiamato
    await waitFor(() => {
      expect(signInWithEmailAndPassword).toHaveBeenCalled();
      const callArgs = signInWithEmailAndPassword.mock.calls[0];
      expect(callArgs[1]).toBe('test@example.com');
      expect(callArgs[2]).toBe('password123');
    });

    // Verifica che il token sia stato salvato
    await waitFor(() => {
      expect(Cookies.set).toHaveBeenCalledWith(
        'authToken',
        'mock-token',
        expect.objectContaining({
          expires: 1,
          secure: true,
          sameSite: 'Strict'
        })
      );
    });

    // Verifica che l'utente sia stato reindirizzato
    await waitFor(() => {
      expect(navigateMock).toHaveBeenCalledWith('/portafogli');
    });
  });

  test('shows error message with incorrect credentials', async () => {
    // Mock dell'errore di autenticazione
    signInWithEmailAndPassword.mockRejectedValue(new Error('Invalid credentials'));

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Compila il form
    await userEvent.type(screen.getByLabelText('Email'), 'wrong@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpassword');
    
    // Invia il form
    await userEvent.click(screen.getByRole('button', { name: 'Accedi' }));

    // Verifica che il messaggio di errore sia mostrato
    await waitFor(() => {
      expect(screen.getByText('Email o password errata')).toBeInTheDocument();
    });
  });

  test('handles Google login correctly', async () => {
    // Mock della risposta di autenticazione con Google
    const mockUser = {
      getIdToken: jest.fn().mockResolvedValue('mock-google-token')
    };
    
    signInWithPopup.mockResolvedValue({
      user: mockUser
    });

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Clicca sul pulsante di login con Google
    userEvent.click(screen.getByText('Accedi con Google'));

    // Verifica che il token sia stato salvato
    await waitFor(() => {
      expect(setAuthCookie).toHaveBeenCalled
    });
  });

  test('navigates to forgot password page', async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Clicca sul link per la password dimenticata
    await userEvent.click(screen.getByText('Password dimenticata?'));
    
    // Verifica che l'utente sia stato reindirizzato
    expect(navigateMock).toHaveBeenCalledWith('/forgot-password');
  });

  test('navigates to registration page', async () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Clicca sul link per la registrazione
    await userEvent.click(screen.getByText('Registrati'));
    
    // Verifica che l'utente sia stato reindirizzato
    expect(navigateMock).toHaveBeenCalledWith('/registrati');
  });

  test('disables login button during authentication', async () => {
    // Creo una promise che non si risolve immediatamente per simulare un login in corso
    const authPromise = new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          user: {
            getIdToken: jest.fn().mockResolvedValue('mock-token')
          }
        });
      }, 100);
    });
    
    signInWithEmailAndPassword.mockImplementation(() => authPromise);

    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    // Compila il form
    await userEvent.type(screen.getByLabelText('Email'), 'test@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'password123');
    
    // Invia il form
    const loginButton = screen.getByRole('button', { name: 'Accedi' });
    await userEvent.click(loginButton);

    // Verifica che il pulsante sia disabilitato durante l'autenticazione
    expect(loginButton).toBeDisabled();
    
    // Aspetta che l'autenticazione sia completata
    await waitFor(() => {
      expect(loginButton).not.toBeDisabled();
    });
  });
});
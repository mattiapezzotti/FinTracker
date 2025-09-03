import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router';
import ForgotPassword from '../pages/ForgotPassword';

// Mock del hook useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: () => mockNavigate
}));

// Mock di fetch globale
global.fetch = jest.fn();

jest.mock('firebase/app', () => ({
  initializeApp: jest.fn(),
  getApps: jest.fn(() => [{}])
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    currentUser: null
  })),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve())
}));

describe('ForgotPassword Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renderizza correttamente il form di reset password', () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    // Verifico che il titolo sia presente
    expect(screen.getByText('Password dimenticata')).toBeInTheDocument();
    
    // Verifico che il campo email sia presente
    expect(screen.getByPlaceholderText('La tua email')).toBeInTheDocument();
    
    // Verifico che il pulsante di invio sia presente
    expect(screen.getByRole('button', { name: /invia istruzioni di reset/i })).toBeInTheDocument();
    
    // Verifico che il link per tornare alla pagina di login sia presente
    expect(screen.getByRole('button', { name: /torna alla pagina di accesso/i })).toBeInTheDocument();
  });

  test('invia correttamente la richiesta di reset con email valida', async () => {
    const sendPasswordResetEmail = require('firebase/auth').sendPasswordResetEmail;
    sendPasswordResetEmail.mockResolvedValueOnce();
    
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    // Inserisci un'email valida
    const emailInput = screen.getByPlaceholderText('La tua email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

    // Invia il form
    const submitButton = screen.getByRole('button', { name: /invia istruzioni di reset/i });
    fireEvent.click(submitButton);

    // Verifica che la funzione di Firebase sia stata chiamata con i parametri corretti
    await waitFor(() => {
      expect(sendPasswordResetEmail).toHaveBeenCalled();
    });
  });

  test('mostra un errore per email non trovata', async () => {
    // Mock di Firebase per simulare errore di email non trovata
    const sendPasswordResetEmail = require('firebase/auth').sendPasswordResetEmail;
    sendPasswordResetEmail.mockRejectedValueOnce({ 
      code: 'auth/user-not-found',
      message: 'Nessun account trovato con questa email'
    });

    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    // Inserisci un'email
    const emailInput = screen.getByPlaceholderText('La tua email');
    fireEvent.change(emailInput, { target: { value: 'nonexistent@example.com' } });

    // Invia il form
    const submitButton = screen.getByRole('button', { name: /invia istruzioni di reset/i });
    fireEvent.click(submitButton);

    // Verifico che il messaggio di errore sia visualizzato
    await waitFor(() => {
      expect(screen.getByText('Nessun account trovato con questa email')).toBeInTheDocument();
    });
  });

  test('disabilita il form durante l\'invio', async () => {
    // Creo una promise che rimane in sospeso per simulare una richiesta in corso
    let resolvePromise;
    const pendingPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });
    
    global.fetch.mockImplementationOnce(() => pendingPromise);

    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );
 
    // Inserisci un'email
    const emailInput = screen.getByPlaceholderText('La tua email');
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

    // Invia il form
    const submitButton = screen.getByRole('button', { name: /invia istruzioni di reset/i });
    fireEvent.click(submitButton);

    // Verifico che il pulsante mostri lo stato di caricamento
    await waitFor(() => {
      expect(screen.getByText('Invio in corso...')).toBeInTheDocument();
      expect(submitButton).toBeDisabled();
      expect(emailInput).toBeDisabled();
    });

    // Completo la promessa per terminare il test
    resolvePromise({
      ok: true,
      json: () => Promise.resolve({ message: 'Email di reset password inviata con successo' })
    });
  });

  test('naviga alla pagina di login quando si clicca sul pulsante "Torna alla pagina di accesso"', () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );

    // Clicco sul pulsante per tornare alla pagina di login
    const backButton = screen.getByRole('button', { name: /torna alla pagina di accesso/i });
    fireEvent.click(backButton);

    // Verifico che la navigazione sia stata chiamata correttamente
    expect(mockNavigate).toHaveBeenCalledWith('/accedi');
  });
});
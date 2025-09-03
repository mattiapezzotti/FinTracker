import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router'; 
import Profile from '../pages/Profile';
import { fetchCurrentUser } from '../utils/authUtils';
  
// Mock delle dipendenze
jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn(),
  isGoogleAccount: jest.fn(),
  changeUserPassword: jest.fn(),
  getLoggedUserData: jest.fn()
}));

// Mock per document.querySelector
document.querySelector = jest.fn().mockImplementation(() => ({
  textContent: 'testuser'
}));
 
// Mock globale per fetch
global.fetch = jest.fn();

describe('Profile component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock del cookie di autenticazione
    Object.defineProperty(document, 'cookie', {
      writable: true,
      value: 'authToken=fake-token',
    });
  });

  test('mostra il loader durante il caricamento dei dati', async () => {
    // Imposto fetchCurrentUser per ritornare una promise che non si risolve immediatamente
    fetchCurrentUser.mockImplementation(() => new Promise(() => {}));
    
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    );
    
    // Verifico che lo spinner e il messaggio di caricamento siano presenti
    expect(screen.getByText('Caricamento profilo...')).toBeInTheDocument();
    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
  });

  test('mostra i dati del profilo utente', async () => {
    // Mock dei dati utente
    const mockUserData = {
      username: 'testuser',
      email: 'test@example.com',
      createdAt: 1620000000,
      photoURL: 'url.com'
    };
    
    // Imposto le mock functions per risolvere con dati di test
    fetchCurrentUser.mockResolvedValue('user123');
    require('../utils/authUtils').isGoogleAccount.mockReturnValue(false);
    require('../utils/authUtils').getLoggedUserData.mockReturnValue(mockUserData);
    
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    );
    
    // Attendo che i dati siano caricati
    await waitFor(() => {
      expect(screen.queryByText('Caricamento profilo...')).not.toBeInTheDocument();
    });
    
    // Verifico che i dati del profilo siano visualizzati
    expect(screen.getByText('Il tuo profilo')).toBeInTheDocument();
  
    expect(screen.getByText(/test@example.com/)).toBeInTheDocument();
    
    // Verifico la presenza del tab per cambiare password
    expect(screen.getByRole('tab', { name: /password/i })).toBeInTheDocument();
  });

  test('mostra errore per utente non autenticato', async () => {
    // Imposto fetchCurrentUser per simulare un utente non autenticato
    fetchCurrentUser.mockResolvedValue(null);
    
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    );
    
    // Attendo che l'errore sia visualizzato
    await waitFor(() => {
      expect(screen.getByText('Si è verificato un errore')).toBeInTheDocument();
      expect(screen.getByText('Utente non autenticato')).toBeInTheDocument();
    });
  });

  test('mostra form di cambio password e gestisce invio', async () => {
    // Mock dei dati utente
    const mockUserData = {
      username: 'testuser',
      email: 'test@example.com',
      createdAt: 1620000000,
      photoURL: 'url.com'
    };
    
    // Imposto le mock functions per risolvere con dati di test
    fetchCurrentUser.mockResolvedValue('user123');
    require('../utils/authUtils').isGoogleAccount.mockReturnValue(false);
    require('../utils/authUtils').changeUserPassword.mockResolvedValue(true);
    require('../utils/authUtils').getLoggedUserData.mockResolvedValue(mockUserData);
    
    render(
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    );
    
    // Attendo che i dati siano caricati
    await waitFor(() => {
      expect(screen.queryByText('Caricamento profilo...')).not.toBeInTheDocument();
    });
    // Clicco sul tab "Cambio password"
    fireEvent.click(screen.getByRole('tab', { name: /Cambio password/i }));
    
    // Verifico che il form sia visualizzato
    expect(screen.getByText(/Inserisci la nuova password/i)).toBeInTheDocument();
    
    // Inserisco le password
    const newPasswordInput = screen.getByPlaceholderText('Inserisci la nuova password');
    const confirmPasswordInput = screen.getByPlaceholderText('Conferma la nuova password');
    
    fireEvent.change(newPasswordInput, { target: { value: 'NewPassword123' } });
    fireEvent.change(confirmPasswordInput, { target: { value: 'NewPassword123' } });
    
    // Invio il form
    const submitButton = screen.getByText('Cambia password');
    fireEvent.click(submitButton);
    
    // Verifico che la funzione changeUserPassword sia stata chiamata
    await waitFor(() => {
      expect(require('../utils/authUtils').changeUserPassword).toHaveBeenCalledWith('NewPassword123');
    });
     
    // Verifico che il messaggio di successo appaia
    await waitFor(() => {
      expect(screen.getByText('Password aggiornata!')).toBeInTheDocument();
    }); 
  });
});
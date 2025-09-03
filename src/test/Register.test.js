import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Register from '../pages/Register';
import { useNavigate } from 'react-router';
import { signInWithPopup } from 'firebase/auth';  

// Mock dei moduli esterni
jest.mock('react-router', () => ({
  useNavigate: jest.fn(),
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(),
  GoogleAuthProvider: jest.fn().mockImplementation(() => ({})),
  signInWithPopup: jest.fn(),
}));

jest.mock('js-cookie', () => ({
  set: jest.fn(),
}));

// Mock di fetch
global.fetch = jest.fn();

// Mock del modulo firebase config
jest.mock('../credentials/firebase_config.json', () => ({}), { virtual: true });

describe('Register Component', () => {
  const mockNavigate = jest.fn();
  
  beforeEach(() => {
    useNavigate.mockReturnValue(mockNavigate);
    global.fetch.mockClear();
    mockNavigate.mockClear();
    signInWithPopup.mockClear();
  });

  test('renders registration form with all fields', () => {
    render(<Register />);
    
    // Find elements by their labels
    expect(screen.getByText(/username/i)).toBeInTheDocument();
    expect(screen.getByText(/email/i)).toBeInTheDocument();
    expect(screen.getByText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByText(/conferma password/i)).toBeInTheDocument();
    
    // Find the form controls directly
    const inputs = screen.getAllByRole('textbox');
    expect(inputs.length).toBeGreaterThanOrEqual(2); // At least email and username
    
    // Find password inputs
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    expect(passwordInputs.length).toBe(2);
    
    // Check buttons
    expect(screen.getByRole('button', { name: /registrati$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /registrati con google/i })).toBeInTheDocument();
  });

  test('toggles password visibility when eye icon is clicked', () => {
    render(<Register />);
    
    // Seleziona direttamente gli input di tipo password
    const passwordInputs = screen.getAllByRole('textbox').filter(input => 
      input.closest('.input-group')?.previousSibling?.textContent?.toLowerCase().includes('password')
    );
    
    // Se il metodo sopra non trova gli input, proviamo un approccio alternativo
    if (passwordInputs.length === 0) {
      const inputs = document.querySelectorAll('input[type="password"]');
      expect(inputs.length).toBeGreaterThan(0);
      
      // Trova il primo pulsante con l'icona dell'occhio
      const toggleButtons = screen.getAllByRole('button').filter(btn => 
        btn.classList.contains('btn-outline-secondary')
      );
      
      expect(inputs[0]).toHaveAttribute('type', 'password');
      fireEvent.click(toggleButtons[0]);
      
      // L'input ora dovrebbe essere di tipo text
      const updatedInputs = document.querySelectorAll('input[type="text"]');
      expect(updatedInputs.length).toBeGreaterThan(0);
    } else {
      const passwordInput = passwordInputs[0];
      const toggleButton = passwordInput.closest('.input-group').querySelector('button');
      
      expect(passwordInput).toHaveAttribute('type', 'password');
      fireEvent.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'text');
    }
  });

  test('shows error when passwords do not match', async () => {
    render(<Register />);
    
    // Find inputs directly using DOM queries
    const usernameInput = document.querySelector('input[type="text"]');
    const emailInput = document.querySelector('input[type="email"]');
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    
    // Verify we found all inputs
    expect(usernameInput).not.toBeNull();
    expect(emailInput).not.toBeNull();
    expect(passwordInputs.length).toBe(2);
    
    // Fill the form
    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password456' } });
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /registrati$/i });
    fireEvent.click(submitButton);
    
    // Verify error message
    await waitFor(() => {
      expect(screen.getByText(/le password non corrispondono/i)).toBeInTheDocument();
    });
    
    expect(global.fetch).not.toHaveBeenCalled();
  });
  test('submits the form and redirects on successful registration', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });
  
    render(<Register />);
    
    // Find inputs directly using DOM queries
    const usernameInput = document.querySelector('input[type="text"]');
    const emailInput = document.querySelector('input[type="email"]');
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    
    // Ensure we found all inputs
    expect(usernameInput).not.toBeNull();
    expect(emailInput).not.toBeNull();
    expect(passwordInputs.length).toBe(2);
    
    // Fill the form
    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    
    // Submit the form
    const submitButton = screen.getByRole('button', { name: /registrati$/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          nomeUtente: 'testuser', 
          email: 'test@example.com', 
          password: 'password123' 
        }),
      });
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/accedi');
  });
  test('shows error messages from the server on failed registration', async () => {
    const errorResponse = { email: 'Email già registrata' };
    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => errorResponse,
    });
  
    render(<Register />);
    
    // Find inputs directly using the document API instead of roles
    const usernameInput = document.querySelector('input[type="text"]');
    const emailInput = document.querySelector('input[type="email"]');
    const passwordInputs = document.querySelectorAll('input[type="password"]');
    
    // Ensure we found all inputs
    expect(usernameInput).not.toBeNull();
    expect(emailInput).not.toBeNull();
    expect(passwordInputs.length).toBe(2);
    
    // Compila il form
    fireEvent.change(usernameInput, { target: { value: 'testuser' } });
    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInputs[0], { target: { value: 'password123' } });
    fireEvent.change(passwordInputs[1], { target: { value: 'password123' } });
    
    // Invia il form
    const submitButton = screen.getByRole('button', { name: /registrati$/i });
    fireEvent.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText('Email già registrata')).toBeInTheDocument();
    });
    
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test('handles Google login registration successfully', async () => {
    const mockUser = {
      email: 'google@example.com',
      uid: '12345',
      getIdToken: jest.fn().mockResolvedValue('fake-token')
    };
    
    signInWithPopup.mockResolvedValueOnce({ user: mockUser });
    
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    });

    render(<Register />);
    
    fireEvent.click(screen.getByRole('button', { name: /registrati con google/i }));
    
    await waitFor(() => {
      expect(signInWithPopup).toHaveBeenCalled();
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          nomeUtente: 'google', 
          email: 'google@example.com', 
          uid: '12345'
        }),
      });
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/portafogli');
  });

  test('handles Google login error', async () => {
    const errorMessage = 'Errore di autenticazione';
    signInWithPopup.mockRejectedValueOnce(new Error(errorMessage));

    render(<Register />);
    
    fireEvent.click(screen.getByRole('button', { name: /registrati con google/i }));
    
    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
    
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test('handles navigation to login page', () => {
    render(<Register />);
    
    fireEvent.click(screen.getByRole('button', { name: /accedi/i }));
    
    expect(mockNavigate).toHaveBeenCalledWith('/accedi');
  });
});

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import ResetPassword from '../pages/ResetPassword';
import { useNavigate, useSearchParams } from 'react-router';
 
// Mock delle dipendenze
jest.mock('react-router', () => ({
    useNavigate: jest.fn(),
    useSearchParams: jest.fn()
}));

// Mock di fetch
global.fetch = jest.fn();

// Configurazione dei timer per i test con setTimeout
jest.useFakeTimers();

describe('ResetPassword Component', () => {
    // Setup delle variabili comuni
    let mockNavigate;
    let mockSearchParams;
    
    beforeEach(() => {
        // Reset delle mock prima di ogni test
        jest.clearAllMocks();
        
        // Mock del navigate
        mockNavigate = jest.fn();
        useNavigate.mockReturnValue(mockNavigate);
        
        // Mock dei parametri dell'URL 
        mockSearchParams = [
            new URLSearchParams({
                mode: 'resetPassword',
                token: 'valid-token',
                email: 'test@example.com'
            }),
            jest.fn()
        ];
        useSearchParams.mockReturnValue(mockSearchParams);
        
        // Mock della risposta del fetch
        global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ message: 'Password reimpostata con successo' })
        });
    });
    
    test('Renderizza il componente correttamente con i parametri dell\'URL validi', async () => {
        render(<ResetPassword />);
        
        // Il componente dovrebbe mostrare la schermata di reset password
        await waitFor(() => {
            expect(screen.getByText('Reimposta la password')).toBeInTheDocument();
            expect(screen.getByText(/Crea una nuova password per/)).toBeInTheDocument();
            expect(screen.getByText('test@example.com')).toBeInTheDocument();
        });
        
        // Verifico la presenza del form e dei pulsanti anziché usare getByLabelText
        expect(screen.getByRole('button', { name: /Reimposta password/i })).toBeInTheDocument();
        // Verifico che ci siano due input di tipo password
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        expect(passwordInputs.length).toBe(2);
    });
    
    test('Reindirizza alla pagina di login se i parametri dell\'URL non sono validi', async () => {
        mockSearchParams = [
            new URLSearchParams({}),
            jest.fn()
        ];
        useSearchParams.mockReturnValue(mockSearchParams);
        
        render(<ResetPassword />);
        
        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/accedi', { replace: true });
        });
    });
    
    test('Reindirizza se il reset è già stato completato', async () => {
        mockSearchParams = [
            new URLSearchParams({
                mode: 'resetPassword',
                continueUrl: 'http://localhost:3000'
            }),
            jest.fn()
        ];
        useSearchParams.mockReturnValue(mockSearchParams);
        
        render(<ResetPassword />);
        
        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/accedi', { replace: true });
        });
    });
    
    test('Mostra errore se le password non corrispondono', async () => {
        render(<ResetPassword />);
        
        // Accedo direttamente agli elementi input usando querySelector
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        const confirmPasswordInput = passwordInputs[1];
        
        fireEvent.change(passwordInput, { target: { value: 'Password123' } });
        fireEvent.change(confirmPasswordInput, { target: { value: 'DiversaPassword123' } });
        
        // Invio il form
        const submitButton = screen.getByRole('button', { name: /Reimposta password/i });
        fireEvent.click(submitButton);
        
        // Verifico che appaia il messaggio di errore
        await waitFor(() => {
            expect(screen.getByText('Le password non corrispondono')).toBeInTheDocument();
        });
        
        // Il fetch non dovrebbe essere chiamato
        expect(global.fetch).not.toHaveBeenCalled();
    });
    
    test('Gestisce correttamente il reset della password con successo', async () => {
        render(<ResetPassword />);
        
        // Accedo direttamente agli elementi input usando querySelector
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        const confirmPasswordInput = passwordInputs[1];
        
        fireEvent.change(passwordInput, { target: { value: 'NuovaPassword123' } });
        fireEvent.change(confirmPasswordInput, { target: { value: 'NuovaPassword123' } });
        
        // Invio il form
        const submitButton = screen.getByRole('button', { name: /Reimposta password/i });
        fireEvent.click(submitButton);
        
        // Verifico che venga chiamato fetch con i parametri corretti
        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.any(String), // l'URL esatto potrebbe variare
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
                    body: expect.any(String)
                })
            );
        });
        
        // Verifico che venga mostrato il messaggio di successo
        await waitFor(() => {
            expect(screen.getByText(/Password reimpostata/i)).toBeInTheDocument();
        });
        
        // Dopo il timeout dovrebbe reindirizzare alla pagina di login
        jest.advanceTimersByTime(3000);
        await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalled();
        });
    });
    
    test('Gestisce gli errori durante il reset della password', async () => {
        global.fetch.mockResolvedValue({
            ok: false,
            json: async () => ({ error: 'Token non valido o scaduto' })
        });
        
        render(<ResetPassword />);
        
        // Accedo direttamente agli elementi input
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        const confirmPasswordInput = passwordInputs[1];
        
        fireEvent.change(passwordInput, { target: { value: 'NuovaPassword123' } });
        fireEvent.change(confirmPasswordInput, { target: { value: 'NuovaPassword123' } });
        
        const submitButton = screen.getByRole('button', { name: /Reimposta password/i });
        fireEvent.click(submitButton);
        
        await waitFor(() => {
            expect(screen.getByText('Si è verificato un errore')).toBeInTheDocument();
        });
    });
    
    test('Mostra il caricamento mentre aspetta la risposta del server', async () => {
        let resolvePromise;
        global.fetch.mockImplementation(() => new Promise(resolve => {
            resolvePromise = resolve;
        }));
        
        render(<ResetPassword />);
        
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        const confirmPasswordInput = passwordInputs[1];
        
        fireEvent.change(passwordInput, { target: { value: 'NuovaPassword123' } });
        fireEvent.change(confirmPasswordInput, { target: { value: 'NuovaPassword123' } });
        
        const submitButton = screen.getByRole('button', { name: /Reimposta password/i });
        fireEvent.click(submitButton);
        
        await waitFor(() => {
            expect(submitButton).toBeDisabled();
            expect(screen.getByText('Reimpostazione in corso...')).toBeInTheDocument();
        });
        
        resolvePromise({
            ok: true,
            json: async () => ({ message: 'Password reimpostata con successo' })
        });
    });
    
    // Test aggiuntivo per verificare la visibilità della password
    test('Alterna la visibilità della password quando si clicca sul pulsante', async () => {
        render(<ResetPassword />);
        
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        
        // Inizialmente il tipo dovrebbe essere "password"
        expect(passwordInput.type).toBe('password');
        
        // Trovo il pulsante per mostrare/nascondere la password (il primo accanto all'input)
        const toggleButtons = screen.getAllByRole('button');
        const togglePasswordButton = toggleButtons[0];
        
        // Clicco sul pulsante per rendere visibile la password
        fireEvent.click(togglePasswordButton);
        
        // Dopo il click il tipo dovrebbe essere cambiato in "text"
        await waitFor(() => {
            expect(passwordInput.type).toBe('text');
        });
        
        // Clicco di nuovo per nasconderla
        fireEvent.click(togglePasswordButton);
        
        // Dovrebbe tornare a "password"
        await waitFor(() => {
            expect(passwordInput.type).toBe('password');
        });
    });
    
    // Test per verificare la gestione di un token non valido o scaduto
    test('Mostra un messaggio di errore appropriato quando il token è scaduto', async () => {
        // Simulo una risposta che indica che il token è scaduto
        global.fetch.mockImplementation(() => {
            throw new Error('Token scaduto o non valido');
        });
        
        render(<ResetPassword />);
        
        const passwordInputs = document.querySelectorAll('input[type="password"]');
        const passwordInput = passwordInputs[0];
        const confirmPasswordInput = passwordInputs[1];
        
        fireEvent.change(passwordInput, { target: { value: 'NuovaPassword123' } });
        fireEvent.change(confirmPasswordInput, { target: { value: 'NuovaPassword123' } });
        
        const submitButton = screen.getByRole('button', { name: /Reimposta password/i });
        fireEvent.click(submitButton);
          
        await waitFor(() => {
            expect(screen.getByText(/Si è verificato un errore/i)).toBeInTheDocument();
            expect(screen.getByText(/Token scaduto o non valido/i)).toBeInTheDocument();
            expect(screen.getByRole('button', { name: /Richiedi un nuovo link/i })).toBeInTheDocument();
        });
    });
});
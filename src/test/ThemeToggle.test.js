import { render, screen, fireEvent } from '@testing-library/react';
import ThemeToggle from '../components/ThemeToggle';

describe('ThemeToggle', () => {
    beforeEach(() => {
        localStorage.clear();
        document.documentElement.removeAttribute('data-bs-theme');
    });

    afterEach(() => {
        localStorage.clear();
    });

    test('imposta il tema iniziale in base a localStorage', () => {
        localStorage.setItem('theme', 'dark');
        render(<ThemeToggle />);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
        expect(screen.getByTestId('moon-icon')).toBeInTheDocument();
    });

    test('cambia il tema quando il pulsante viene cliccato', () => {
        render(<ThemeToggle />);
        const button = screen.getByRole('button');

        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
        expect(screen.getByTestId('sun-icon')).toBeInTheDocument();

        fireEvent.click(button);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect(screen.getByTestId('moon-icon')).toBeInTheDocument();

        fireEvent.click(button);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');
        expect(localStorage.getItem('theme')).toBe('light');
        expect(screen.getByTestId('sun-icon')).toBeInTheDocument();
    });

    test('aggiorna correttamente l\'attributo data-bs-theme', () => {
        render(<ThemeToggle />);
        const button = screen.getByRole('button');

        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('light');

        fireEvent.click(button);
        expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    });
});

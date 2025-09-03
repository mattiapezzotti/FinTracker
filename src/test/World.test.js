import { render, screen, waitFor } from '@testing-library/react';
import World from '../pages/World';

// Mock globale di fetch
beforeEach(() => {
  global.fetch = jest.fn();
});
afterEach(() => {
  jest.resetAllMocks();
});

describe('World page', () => {
  it('mostra lo spinner durante il caricamento', () => {
    fetch.mockImplementation(() => new Promise(() => {})); // fetch non risponde mai
    render(<World />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('mostra un messaggio di errore se la fetch fallisce', async () => {
    fetch.mockRejectedValueOnce(new Error('Errore di rete'));
    render(<World />);
    await waitFor(() => {
      expect(screen.getByText(/Errore: Errore di rete/)).toBeInTheDocument();
    });
  });

  it('mostra la tabella degli asset dopo il caricamento', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { nome: 'Apple', capitalizzazione: '2T' },
        { nome: 'Microsoft', capitalizzazione: '1.8T' }
      ]
    });
    render(<World />);
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
      expect(screen.getByText('Microsoft')).toBeInTheDocument();
      expect(screen.getByText('2T')).toBeInTheDocument();
      expect(screen.getByText('1.8T')).toBeInTheDocument();
    });
  });

  it('mostra errore se la risposta non è ok', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500
    });
    render(<World />);
    await waitFor(() => {
      expect(screen.getByText(/Errore: HTTP error: 500/)).toBeInTheDocument();
    });
  });

  it('mostra la tabella vuota se non ci sono asset', async () => {
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => []
    });
    render(<World />);
    await waitFor(() => {
      // La tabella è presente ma nessun asset
      expect(screen.getByRole('table')).toBeInTheDocument();
      expect(screen.queryByRole('row', { name: /1/ })).not.toBeInTheDocument();
    });
  });
});
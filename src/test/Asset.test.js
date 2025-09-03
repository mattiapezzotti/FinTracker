import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Asset from '../pages/Asset';
import { fetchCurrentUser } from '../utils/authUtils';

jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn(),
}));

const mockNavigate = jest.fn();

jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: () => mockNavigate,
}));

describe('Asset Component', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockNavigate.mockClear();
  });

  test('rende correttamente il titolo e il campo di input', () => {
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { name: 'Asset' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Es. TSLA, NVDA')).toBeInTheDocument();
  });

  test('mostra i risultati se il ticker è valido', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        close: '$64000.00',
        high: '$64500.00',
        low: '$63000.00',
        open: '$63500.00',
        volume: 12000,
      }),
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'BTC' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('BTC')).toBeInTheDocument();
    });
    expect(screen.getByText('$64000.00')).toBeInTheDocument();
    expect(screen.getByText('$64500.00')).toBeInTheDocument();
    expect(screen.getByText('$63000.00')).toBeInTheDocument();
    expect(screen.getByText('$63500.00')).toBeInTheDocument();
  });

  test('mostra messaggio di errore asset non trovato (404)', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({ error: 'Nessun dato trovato per XYZ' }),
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'XYZ' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Asset "XYZ" non trovato.')).toBeInTheDocument();
    });
  });

  test('mostra messaggio di errore interno server (500) con messaggio specifico', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Errore interno al server' }),
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'ERR' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Errore interno al server')).toBeInTheDocument();
    });
  });

  test('mostra messaggio di errore interno server (500) con messaggio generico se json non valido', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => { throw new Error('json parse error'); },
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'ERR2' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Errore interno al server.')).toBeInTheDocument();
    });
  });

  test('mostra messaggio di errore rete se fetch fallisce', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('Network error'));
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'ETH' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Errore di rete o server non raggiungibile')).toBeInTheDocument();
    });
  });

  test('mostra messaggio errore generico per status sconosciuto', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: async () => ({}),
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'FORBIDDEN' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Errore sconosciuto: 403')).toBeInTheDocument();
    });
  });

  test('renderizza correttamente le intestazioni della tabella', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        close: '$3100.00',
        high: '$3150.00',
        low: '$3050.00',
        open: '$3080.00',
        volume: 8500,
      }),
    });
    render(
      <MemoryRouter>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText('Es. TSLA, NVDA'), { target: { value: 'ETH' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('Ticker')).toBeInTheDocument();
      expect(screen.getByText('Close')).toBeInTheDocument();
      expect(screen.getByText('High')).toBeInTheDocument();
      expect(screen.getByText('Low')).toBeInTheDocument();
      expect(screen.getByText('Open')).toBeInTheDocument();
      expect(screen.getByText('Volume')).toBeInTheDocument();
    });
  });

  test('aggiunge un asset correttamente e mostra il modal di successo', async () => {
    fetchCurrentUser.mockResolvedValue('user123');
    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          close: 100,
          high: 110,
          low: 90,
          open: 95,
          volume: 1000,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          Portafogli: [
            { id: 'portfolio1', name: 'Portafoglio 1' },
            { id: 'portfolio2', name: 'Portafoglio 2' },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true });
    render(
      <MemoryRouter initialEntries={['/asset']}>
        <Asset />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByPlaceholderText(/Es\. TSLA, NVDA/i), { target: { value: 'TEST' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));
    await waitFor(() => {
      expect(screen.getByText('TEST')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /aggiungi al portafoglio/i }));
    expect(screen.getByText(/Aggiungi Asset: TEST/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Es\. 100000/i), { target: { value: '5000' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'portfolio1' } });
    fireEvent.click(screen.getByRole('button', { name: /aggiungi asset/i }));
    await waitFor(() => {
      expect(screen.getByText(/Asset aggiunto con successo/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/Aggiungi Asset: TEST/i)).not.toBeInTheDocument();
  });

  test('naviga alla pagina del portafoglio se utente conferma nel modal di successo', async () => {
    fetchCurrentUser.mockResolvedValue('user123');

    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          close: 100,
          high: 110,
          low: 90,
          open: 95,
          volume: 1000,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          Portafogli: [
            { id: '9SjmX3tx8wf533K7UoLM', name: 'Portafoglio 1' },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true });

    mockNavigate.mockClear();

    render(
      <MemoryRouter initialEntries={['/asset']}>
        <Asset />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/Es\. TSLA, NVDA/i), { target: { value: 'TEST' } });
    fireEvent.click(screen.getByRole('button', { name: /cerca/i }));

    await waitFor(() => {
      expect(screen.getByText('TEST')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /aggiungi al portafoglio/i }));
    fireEvent.change(screen.getByPlaceholderText(/Es\. 100000/i), { target: { value: '5000' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '9SjmX3tx8wf533K7UoLM' } });
    fireEvent.click(screen.getByRole('button', { name: /aggiungi asset/i }));

    await waitFor(() => {
      expect(screen.getByText(/Asset aggiunto con successo/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /sì/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/portafogli/9SjmX3tx8wf533K7UoLM');
    });
  });
});


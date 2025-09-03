import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import PortafoglioTotaleView from '../pages/PortafoglioTotaleView';
import { fetchCurrentUser } from '../utils/authUtils';

jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn(),
}));

const mockTransazioni = [
  { id: '1', asset: 'AAPL', quantità: 10, value: 1500 },
  { id: '2', asset: 'AAPL', quantità: 5, value: 750 },
  { id: '3', asset: 'TSLA', quantità: 2, value: 1200 },
];

const mockPrezzi = {
  AAPL: 180.00,
  TSLA: 700.00,
};

const mockFetch = () => {
  jest.spyOn(global, 'fetch').mockImplementation((url) => {
    if (url.includes('/transazioni')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockTransazioni,
      });
    }

    if (url.includes('/getRealValueMultipleAsset')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockPrezzi,
      });
    }

    return Promise.resolve({ ok: false });
  });
};

describe('PortafoglioTotaleView con azioni', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  test('mostra tabella aggregata con azioni', async () => {
    fetchCurrentUser.mockResolvedValue('user123');
    mockFetch();

    render(
      <MemoryRouter>
        <PortafoglioTotaleView />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('AAPL')).toBeInTheDocument();
      expect(screen.getByText('TSLA')).toBeInTheDocument();

      // Match parziale contenuto combinato
      expect(screen.getByText((content) =>
        content.includes('Valore Totale all\'Acquisto') && content.includes('3450.00')
      )).toBeInTheDocument();

      expect(screen.getByText((content) =>
        content.includes('Valore Totale Attuale') && content.includes('4100.00')
      )).toBeInTheDocument();

      expect(screen.getByText('18.84%')).toBeInTheDocument();
    });

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  test('calcola correttamente il valore attuale del portafoglio', async () => {
    fetchCurrentUser.mockResolvedValue('user123');
    mockFetch();

    render(
      <MemoryRouter>
        <PortafoglioTotaleView />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText((text) =>
        text.includes('Valore Totale Attuale') && text.includes('4100.00')
      )).toBeInTheDocument();
    });
  });

  test('calcola correttamente il rendimento del portafoglio', async () => {
    fetchCurrentUser.mockResolvedValue('user123');
    mockFetch();

    render(
      <MemoryRouter>
        <PortafoglioTotaleView />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('18.84%')).toBeInTheDocument();
    });
  });
  test('gestisce correttamente il caso con nessuna transazione', async () => {
    fetchCurrentUser.mockResolvedValue('user123');

    jest.spyOn(global, 'fetch').mockImplementation((url) => {
      if (url.includes('/transazioni')) {
        return Promise.resolve({
          ok: true,
          json: async () => [], // Nessuna transazione
        });
      }

      if (url.includes('/getRealValueMultipleAsset')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({}), // Nessun prezzo
        });
      }

      return Promise.resolve({ ok: false });
    });

    render(
      <MemoryRouter>
        <PortafoglioTotaleView />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Non hai transazioni all\'attivo')).toBeInTheDocument();
      expect(screen.getByText('0.00%')).toBeInTheDocument();
      expect(screen.getByText((content) =>
        content.includes('Valore Totale all\'Acquisto') && content.includes('0.00')
      )).toBeInTheDocument();
      expect(screen.getByText((content) =>
        content.includes('Valore Totale Attuale') && content.includes('0.00')
      )).toBeInTheDocument();
    });

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

});

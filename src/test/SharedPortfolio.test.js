import { render, screen, waitFor } from '@testing-library/react';
import SharedPortfolio from '../pages/SharedPortfolio';

jest.mock('react-router', () => ({
  useParams: () => ({ sharedID: '123' }),
}));

jest.mock('../utils/prezziUtils', () => ({
  fetchPrezziMultipli: jest.fn(),
}));

const mockFetch = (responses) => {
  global.fetch = jest.fn()
    .mockImplementationOnce(() =>
      Promise.resolve({
        json: () => Promise.resolve(responses.shared),
      })
    )
    .mockImplementationOnce(() =>
      Promise.resolve({
        json: () => Promise.resolve(responses.portfolio),
      })
    )
    .mockImplementationOnce(() =>
      Promise.resolve({
        json: () => Promise.resolve(responses.owner),
      })
    );
};

describe('SharedPortfolio', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  test('mostra lo spinner durante il caricamento', async () => {
    global.fetch = jest.fn(() => new Promise(() => {}));
    render(<SharedPortfolio />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  test('mostra il messaggio di errore se la fetch fallisce', async () => {
    global.fetch = jest.fn(() => Promise.reject('API error'));
    render(<SharedPortfolio />);
    await waitFor(() =>
      expect(screen.getByText(/Non trovo quel che stai cercando/i)).toBeInTheDocument()
    );
  });

  test('mostra i dati del portafoglio e le transazioni', async () => {
    // Mock fetch API responses
    global.fetch
      .mockResolvedValueOnce({
        json: async () => ({
          user: 'u1',
          portfolio: 'p1',
        }),
        ok: true,
      })
      .mockResolvedValueOnce({
        json: async () => ({
          name: 'Portafoglio Test',
          Transazioni: [
            { id: 1, value: 100, asset: 'BTC', timestamp: 1700000000000, quantità: 1 },
            { id: 2, value: 50, asset: 'ETH', timestamp: 1700001000000, quantità: 2 },
          ],
        }),
        ok: true,
      })
      .mockResolvedValueOnce({
        json: async () => ({ username: 'MarioRossi' }),
        ok: true,
      });

    // Mock prezziUtils
    const { fetchPrezziMultipli } = require('../utils/prezziUtils');
    fetchPrezziMultipli.mockImplementation((assets, setPrezziAttuali) => {
      setPrezziAttuali({ BTC: 100, ETH: 25 }); // valore totale: 100*1 + 25*2 = 150
    });

    render(<SharedPortfolio />);

    expect(await screen.findByText('Valore Totale all\'Acquisto: $ 150.00')).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    const btcRow = rows.find(row => row.textContent.includes('BTC'));
    const ethRow = rows.find(row => row.textContent.includes('ETH'));

    expect(btcRow).toBeTruthy();
    expect(ethRow).toBeTruthy();
  });

  test('mostra il messaggio se non ci sono transazioni', async () => {
    mockFetch({
      shared: { user: 'u1', portfolio: 'p1' },
      portfolio: {
        name: 'Portafoglio Vuoto',
        Transazioni: [],
      },
      owner: { username: 'MarioRossi' },
    });

    render(<SharedPortfolio />);
    expect(await screen.findByText(/Portafoglio Vuoto di MarioRossi/)).toBeInTheDocument();
  });
});

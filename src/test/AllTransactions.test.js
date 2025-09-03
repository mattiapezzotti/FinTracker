import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import AllTransactions from '../pages/AllTransactions';
import { fetchCurrentUser } from "../utils/authUtils";
import { act } from 'react-dom/test-utils';
import userEvent from '@testing-library/user-event';

// Mock delle dipendenze
jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn()
}));

const mockTransactions = [
  {
    id: '1',
    timestamp: '2025-01-01T10:00:00',
    portfolioId: 'p1',
    portfolioName: 'Bitcoin',
    asset: 'BTC',
    value: 100.5
  },
  {
    id: '2',
    timestamp: '2025-01-02T11:00:00',
    portfolioId: 'p1',
    portfolioName: 'Bitcoin',
    asset: 'ETH',
    value: 20.3
  },
  {
    id: '3',
    timestamp: '2025-01-03T12:00:00',
    portfolioId: 'p2',
    portfolioName: 'Gold',
    asset: 'ETH',
    value: 50.75
  }
];

describe('AllTransactions component', () => {
  beforeEach(() => {
    fetchCurrentUser.mockResolvedValue('user123');
    
    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockTransactions),
      })
    );
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test('renders loading spinner before data is loaded', async () => {

    global.fetch = jest.fn(() => new Promise(resolve => {
      setTimeout(() => {
        resolve({
          ok: true,
          json: () => Promise.resolve(mockTransactions)
        });
      }, 500);
    }));

    render(
      <MemoryRouter>
        <AllTransactions />
      </MemoryRouter>
    );

    // Verifico che lo spinner sia visibile
    expect(screen.getByText(/caricamento transazioni/i)).toBeInTheDocument();
  });

  test('renders all transactions after fetch', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <AllTransactions />
        </MemoryRouter>
      );
    });

    await waitFor(() => expect(screen.getByText("Tutte le transazioni")).toBeInTheDocument());
    
    // Verifico le transazioni mostrate usando un approccio più specifico
    const btcCell = screen.getAllByText("BTC").find(el => el.tagName.toLowerCase() === 'td');
    expect(btcCell).toBeInTheDocument();
    
    const ethCells = screen.getAllByText("ETH").filter(el => el.tagName.toLowerCase() === 'td');
    expect(ethCells).toHaveLength(2);
    
    const bitcoinLinks = screen.getAllByText("Bitcoin").filter(el => el.tagName.toLowerCase() === 'a');
    expect(bitcoinLinks).toHaveLength(2);
    
    const goldLink = screen.getAllByText("Gold").find(el => el.tagName.toLowerCase() === 'a');
    expect(goldLink).toBeInTheDocument();
    
    // Verifico i valori delle transazioni
    expect(screen.getByText("$ 100.50")).toBeInTheDocument();
    expect(screen.getByText("$ 20.30")).toBeInTheDocument();
    
    // Verifico i totali usando un approccio più specifico
    expect(screen.getByText("Totale transazioni:")).toBeInTheDocument();
    const totalCount = screen.getByText("3");
    expect(totalCount).toBeInTheDocument();
    const totalValue = screen.getByText("$ 171.55");
    expect(totalValue).toBeInTheDocument();
    
    // Verifico i pulsanti di navigazione
    expect(screen.getByText("Torna ai portafogli")).toBeInTheDocument();
  });

  test('filters transactions correctly', async () => {
    await act(async () => {
      render(
        <MemoryRouter>
          <AllTransactions />
        </MemoryRouter>
      );
    });

    await waitFor(() => expect(screen.getByText("Tutte le transazioni")).toBeInTheDocument());
    
    // Filtro per portafoglio
    const portfolioSelect = await waitFor(() => 
      screen.getAllByRole('combobox')[0]
    );
    
    await act(async () => {
      await userEvent.selectOptions(portfolioSelect, 'Gold');
    });
    
    // Verifico che solo le transazioni di quel portafoglio siano visibili nella tabella
    await waitFor(() => {
      const bitcoinLinks = screen.queryAllByText("Bitcoin").filter(
        el => el.tagName.toLowerCase() === 'a'
      );
      expect(bitcoinLinks).toHaveLength(0);
    });
    
    // Verifico che Gold e ETH siano ancora visibili
    const goldLinks = screen.getAllByText("Gold").filter(
      el => el.tagName.toLowerCase() === 'a'
    );
    expect(goldLinks).toHaveLength(1);
    
    // Verifico che BTC non sia visibile nella tabella
    const btcCells = screen.queryAllByText("BTC").filter(
      el => el.tagName.toLowerCase() === 'td'
    );
    expect(btcCells).toHaveLength(0);
    
    // Verifico i totali aggiornati
    const totalCountStr = screen.getByText("1");
    expect(totalCountStr).toBeInTheDocument();
    
    const totalValueElements = screen.getAllByText("$ 50.75");
    // Verifico che almeno un elemento con il testo "50.75" esista
    expect(totalValueElements.length).toBeGreaterThan(0);
    
    // Cancello i filtri
    const clearButton = screen.getByText("Cancella filtri");
    
    await act(async () => {
      await userEvent.click(clearButton);
    });
    
    // Verifico che tutte le transazioni siano nuovamente visibili
    await waitFor(() => {
      const bitcoinLinks = screen.getAllByText("Bitcoin").filter(
        el => el.tagName.toLowerCase() === 'a'
      );
      expect(bitcoinLinks.length).toBeGreaterThan(0);
    });
    
    const goldElements = screen.getAllByText("Gold");
    expect(goldElements.length).toBeGreaterThan(0);
    
    const btcElements = screen.getAllByText("BTC");
    expect(btcElements.length).toBeGreaterThan(0);
  });

  test('handles case when user is not authenticated', async () => {
    fetchCurrentUser.mockResolvedValueOnce(null);
    
    await act(async () => {
      render(
        <MemoryRouter>
          <AllTransactions />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(fetchCurrentUser).toHaveBeenCalledTimes(1);
      expect(global.fetch).not.toHaveBeenCalled();
    });
  });

  test('handles API error gracefully', async () => {
    fetchCurrentUser.mockResolvedValueOnce('user123');
    global.fetch = jest.fn(() => Promise.reject(new Error("Errore di rete")));
    
    console.error = jest.fn();

    await act(async () => {
      render(
        <MemoryRouter>
          <AllTransactions />
        </MemoryRouter>
      );
    });

    await waitFor(() => {
      expect(screen.getByText(/impossibile caricare le transazioni/i)).toBeInTheDocument();
    });
  });
  test('mostra messaggio se non ci sono transazioni al caricamento iniziale', async () => {
    fetchCurrentUser.mockResolvedValueOnce('user123');

    global.fetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve([]), // Nessuna transazione da backend
      })
    );

    await act(async () => {
      render(
        <MemoryRouter>
          <AllTransactions />
        </MemoryRouter>
      );
    });

    expect(await screen.findByText(/Tutte le transazioni/i)).toBeInTheDocument();
    expect(screen.getByText(/nessuna transazione trovata con i filtri selezionati/i)).toBeInTheDocument();

    // Controlli sui totali
    expect(screen.getByText('Totale transazioni:')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getAllByText('$ 0.00').length).toBeGreaterThanOrEqual(1);
  });

}); 
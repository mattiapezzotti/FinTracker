import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import PortfolioList from '../pages/PortfolioList';
import { fetchCurrentUser } from '../utils/authUtils';
import Cookies from 'js-cookie';

// Mock delle dipendenze
jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn(),
}));

jest.mock('js-cookie', () => ({
  get: jest.fn().mockReturnValue('fake-token')
}));

// Mock per Link (per evitare errori con react-router)
jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  Link: ({ children, to }) => <a href={to}>{children}</a>
}));

// Configurazione del mock per fetch
global.fetch = jest.fn();

beforeEach(() => {
  Cookies.get.mockReturnValue('fake-token');
});

// Reset dei mock dopo ogni test
afterEach(() => {
  jest.clearAllMocks();
});

// Test per il loading spinner
test('mostra il loading spinner durante il caricamento', async () => {
  // Ritarda la risoluzione della promessa per simulare il caricamento
  global.fetch = jest.fn().mockImplementation(() => 
    new Promise(resolve => setTimeout(() => {
      resolve({
        ok: true,
        json: () => Promise.resolve({ Portafogli: [] })
      });
    }, 100))
  );
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Verifico che lo spinner sia presente durante il caricamento
  expect(screen.getByRole('status')).toBeInTheDocument();
});

test('mostra un messaggio quando non ci sono portafogli', async () => {
  global.fetch.mockResolvedValue({
    ok: true,
    json: jest.fn().mockResolvedValue({ Portafogli: [] })
  });

  fetchCurrentUser.mockResolvedValue('user1');

  // Mock temporaneo della funzione fetchPrezziMultipli
  const { fetchPrezziMultipli } = require('../utils/prezziUtils');
  const spy = jest.spyOn(require('../utils/prezziUtils'), 'fetchPrezziMultipli')
    .mockImplementation((_, setPrezziAttuali) => {
      setPrezziAttuali({});
    });

  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );

  const message = await screen.findByText('Non hai ancora portafogli. Crea il tuo primo portafoglio!');
  expect(message).toBeInTheDocument();

  expect(screen.getByText('Crea Nuovo Portafoglio')).toBeInTheDocument();

  // Ripristina l’implementazione originale per non rompere altri test
  spy.mockRestore();
});

// Test per la visualizzazione della lista portafogli
test('renderizza la lista dei portafogli quando ci sono dati', async () => {
  const mockData = {
    Portafogli: [
      { id: '1', name: 'Portafoglio Test', Transazioni: [{ id: 1, value: 1000 }] }
    ]
  };
  
  global.fetch.mockResolvedValue({
    ok: true,
    json: jest.fn().mockResolvedValue(mockData)
  });
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Attendo che la lista dei portafogli venga caricata
  await waitFor(() => {
    const portfolioName = screen.queryByText('Portafoglio Test');
    expect(portfolioName).toBeInTheDocument();
  });
  
  // Verifico la presenza di elementi chiave nella UI
  expect(screen.getByText('I Miei Portafogli')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Cerca Portafoglio')).toBeInTheDocument();
  expect(screen.getByText('Crea Nuovo Portafoglio')).toBeInTheDocument();
});

// Test per il filtro di ricerca
test('filtra i portafogli in base al testo di ricerca', async () => {
  const mockData = {
    Portafogli: [
      { id: '1', name: 'Portafoglio Bitcoin', Transazioni: [{ id: 1, value: 1000 }] },
      { id: '2', name: 'Portafoglio Ethereum', Transazioni: [{ id: 2, value: 2000 }] }
    ]
  };
  
  global.fetch.mockResolvedValue({
    ok: true,
    json: jest.fn().mockResolvedValue(mockData)
  });
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Attendo che la lista dei portafogli venga caricata
  await waitFor(() => {
    expect(screen.queryByText('Portafoglio Bitcoin')).toBeInTheDocument();
    expect(screen.queryByText('Portafoglio Ethereum')).toBeInTheDocument();
  });
  
  // Trovo l'input di ricerca e inserisco un testo
  const searchInput = screen.getByPlaceholderText('Cerca Portafoglio');
  fireEvent.change(searchInput, { target: { value: 'Bitcoin' } });
  
  // Verifico che solo il portafoglio Bitcoin sia visibile
  expect(screen.queryByText('Portafoglio Bitcoin')).toBeInTheDocument();
  expect(screen.queryByText('Portafoglio Ethereum')).not.toBeInTheDocument();
});

// Test per la funzionalità di eliminazione portafoglio
test('mostra il modal di conferma quando si clicca sul pulsante elimina', async () => {
  const mockData = {
    Portafogli: [
      { id: '1', name: 'Portafoglio Test', Transazioni: [{ id: 1, value: 1000 }] }
    ]
  };
  
  global.fetch.mockResolvedValue({
    ok: true,
    json: jest.fn().mockResolvedValue(mockData)
  });
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Attendo che la lista dei portafogli venga caricata
  await waitFor(() => {
    const portfolioName = screen.queryByText('Portafoglio Test');
    expect(portfolioName).toBeInTheDocument();
  });
  
  // Trovo il pulsante elimina (tramite aria-label)
  const deleteButtons = screen.getAllByRole('button');
  const deleteButton = deleteButtons.find(
    button => button.getAttribute('aria-label') === 'Elimina portafoglio Portafoglio Test'
  );
  
  // Verifico che il pulsante esista e cliccalo
  expect(deleteButton).toBeInTheDocument();
  fireEvent.click(deleteButton);
  
  // Verifico che il modal di conferma sia visibile
  const modalTitle = await screen.findByText('Conferma Eliminazione');
  expect(modalTitle).toBeInTheDocument();
  
  // Verifico che il modal contenga il nome del portafoglio
  const modalContent = screen.queryByText(/Sei sicuro di voler eliminare il portafoglio/i);
  expect(modalContent).toBeInTheDocument();
  
  // Verifico che ci sia almeno un elemento con il nome del portafoglio nel modal
  const modalElement = screen.getByRole('dialog');
  const portfolioNameInModal = within(modalElement).queryByText(/Portafoglio Test/i);
  expect(portfolioNameInModal).toBeInTheDocument();
  
  // Verifico che ci siano i pulsanti "Annulla" ed "Elimina"
  const cancelButton = screen.getByText('Annulla');
  const confirmButton = screen.getByText('Elimina');
  expect(cancelButton).toBeInTheDocument();
  expect(confirmButton).toBeInTheDocument();
});

test('chiude il modal quando si clicca su annulla', async () => {
  const mockData = {
    Portafogli: [
      { id: '1', name: 'Portafoglio Test', Transazioni: [{ id: 1, value: 1000 }] }
    ]
  };
  
  global.fetch.mockResolvedValue({
    ok: true,
    json: jest.fn().mockResolvedValue(mockData)
  });
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Attendo che la lista dei portafogli venga caricata
  await waitFor(() => {
    const portfolioName = screen.queryByText('Portafoglio Test');
    expect(portfolioName).toBeInTheDocument();
  });
  
  // Trovo il pulsante elimina (tramite aria-label)
  const deleteButtons = screen.getAllByRole('button');
  const deleteButton = deleteButtons.find(
    button => button.getAttribute('aria-label') === 'Elimina portafoglio Portafoglio Test'
  );
  
  // Verifico che il pulsante esista e cliccalo
  expect(deleteButton).toBeInTheDocument();
  fireEvent.click(deleteButton);
  
  // Verifico che il modal sia visibile
  const modalTitle = await screen.findByText('Conferma Eliminazione');
  expect(modalTitle).toBeInTheDocument();
  
  // Clicco sul pulsante Annulla
  const cancelButton = screen.getByText('Annulla');
  fireEvent.click(cancelButton);
  
  // Verifico che il modal sia stato chiuso
  await waitFor(() => {
    const modalElement = screen.queryByText('Conferma Eliminazione');
    expect(modalElement).not.toBeInTheDocument();
  });
  
  // Verifico che il portafoglio sia ancora nella lista
  const portfolioName = screen.queryByText('Portafoglio Test');
  expect(portfolioName).toBeInTheDocument();
});

test('elimina il portafoglio quando si conferma', async () => {
  const mockData = {
    Portafogli: [
      { id: '1', name: 'Portafoglio Test', Transazioni: [{ id: 1, value: 1000 }] },
      { id: '2', name: 'Portafoglio Due', Transazioni: [{ id: 2, value: 2000 }] }
    ]
  };
  
  // Mock della fetch per l'eliminazione
  global.fetch = jest.fn().mockImplementation((url, options) => {
    if (options && options.method === 'DELETE') {
      return Promise.resolve({
        ok: true,
        json: jest.fn().mockResolvedValue({ message: 'Portafoglio eliminato con successo' })
      });
    }
    return Promise.resolve({
      ok: true,
      json: jest.fn().mockResolvedValue(mockData)
    });
  });
  
  fetchCurrentUser.mockResolvedValue('user1');
  
  render(
    <MemoryRouter>
      <PortfolioList />
    </MemoryRouter>
  );
  
  // Attendo che la lista dei portafogli venga caricata
  await waitFor(() => {
    const portfolio1 = screen.queryByText('Portafoglio Test');
    const portfolio2 = screen.queryByText('Portafoglio Due');
    expect(portfolio1).toBeInTheDocument();
    expect(portfolio2).toBeInTheDocument();
  });
  
  // Trovo il pulsante elimina (tramite aria-label)
  const deleteButtons = screen.getAllByRole('button');
  const deleteButton = deleteButtons.find(
    button => button.getAttribute('aria-label') === 'Elimina portafoglio Portafoglio Test'
  );
  
  // Verifico che il pulsante esista e cliccalo
  expect(deleteButton).toBeInTheDocument();
  fireEvent.click(deleteButton);
  
  // Verifico che il modal sia visibile
  const modalTitle = await screen.findByText('Conferma Eliminazione');
  expect(modalTitle).toBeInTheDocument();
  
  // Clicco sul pulsante "Elimina" nel modal
  const confirmButton = screen.getByText('Elimina');
  fireEvent.click(confirmButton);
  
  // Verifico che la richiesta DELETE sia stata effettuata
  await waitFor(() => {
    // Verifico che fetch sia stato chiamato
    expect(global.fetch).toHaveBeenCalled();
    
    // Estraggo i parametri della chiamata
    const fetchCall = global.fetch.mock.calls.find(
      call => call[0].includes('/api/users/user1/portfolios/')
      && call[1]?.method === 'DELETE'
    );
    
    // Verifico che la chiamata esista
    expect(fetchCall).toBeTruthy();
    
    // Verifico il metodo e le intestazioni
    expect(fetchCall[1].method).toBe('DELETE');
    expect(fetchCall[1].headers.Authorization).toBe('Bearer fake-token');
  });
  
  // Aspetto che il componente si aggiorni dopo l'eliminazione
  await waitFor(() => {
    // Uso queryByText che non genera errori se l'elemento non è presente
    const deletedPortfolio = screen.queryByText('Portafoglio Test');
    expect(deletedPortfolio).not.toBeInTheDocument();
  });
   
  // Verifico che il secondo portafoglio sia ancora presente in un'istruzione separata
  const remainingPortfolio = screen.queryByText('Portafoglio Due');
  expect(remainingPortfolio).toBeInTheDocument();
});
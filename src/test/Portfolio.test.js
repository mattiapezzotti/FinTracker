import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import Portfolio from '../pages/Portfolio';
const { fetchCurrentUser, getAuthCookie } = require('../utils/authUtils');

// Mock react-router
const mockNavigate = jest.fn();
jest.mock('react-router', () => ({
    useParams: () => ({ portfolioID: 'p1' }),
    useNavigate: () => mockNavigate,
    Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>,
}));

// Mock authUtils
jest.mock('../utils/authUtils', () => ({
    fetchCurrentUser: jest.fn(),
    getAuthCookie: jest.fn(),
}));


// Mock Discovery component
jest.mock('../components/Discovery', () => () => <div data-testid="discovery" />);

describe('Portfolio', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        fetchCurrentUser.mockResolvedValue('user1');
        getAuthCookie.mockReturnValue('token');
        global.fetch = jest.fn();
        // Mock clipboard and alert
        Object.assign(navigator, {
            clipboard: { writeText: jest.fn() }
        });
        window.alert = jest.fn();
    });

    test('mostra lo spinner durante il caricamento', async () => {
        global.fetch.mockImplementation(() => new Promise(() => {}));
        render(<Portfolio />);
        expect(screen.getByRole('status')).toBeInTheDocument();
    });

    test('mostra i dati del portafoglio e le transazioni', async () => {
    global.fetch
        .mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Test',
                Transazioni: [
                    { id: 1, value: 100, asset: 'BTC', timestamp: 1700000000000, quantità: 1 },
                    { id: 2, value: 50, asset: 'ETH', timestamp: 1700001000000, quantità: 2 },
                ],
                isVisible: true,
                shareID: 'share123'
            }),
            ok: true
        })
        .mockResolvedValueOnce({
            json: async () => ({
                BTC: 100,
                ETH: 25
            }),
            ok: true
        });

    render(<Portfolio />);
    expect(await screen.findByText('Portafoglio Test')).toBeInTheDocument();
    expect(await screen.findByText('Valore Totale all\'Acquisto: $ 150.00')).toBeInTheDocument();

    const rows = screen.getAllByRole('row');
    const btcRow = rows.find(row => row.textContent.includes('BTC'));
    const ethRow = rows.find(row => row.textContent.includes('ETH'));

    expect(btcRow).toBeTruthy();
    expect(ethRow).toBeTruthy();

});
    test('mostra il messaggio se non ci sono transazioni', async () => {
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Vuoto',
                Transazioni: [],
                isVisible: false,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        expect(await screen.findByText('Portafoglio Vuoto')).toBeInTheDocument();
    });

    test('bottone "Condividi Portfolio" visibile solo se isVisible', async () => {
        // isVisible true
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Pubblico',
                Transazioni: [],
                isVisible: true,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        expect(await screen.findByText(/Condividi Portfolio/)).toBeInTheDocument();

        // isVisible false
        jest.clearAllMocks();
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Privato',
                Transazioni: [],
                isVisible: false,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        expect(await screen.findByText('Imposta come Pubblico')).toBeInTheDocument();
    });

    test('funzione di copia link (handleShare)', async () => {
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Test',
                Transazioni: [],
                isVisible: true,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        const shareBtn = await screen.findByText(/Condividi Portfolio/);
        fireEvent.click(shareBtn);
        await waitFor(() => {
            expect(navigator.clipboard.writeText).toHaveBeenCalledWith('http://localhost:3000/shared/share123');
            expect(window.alert).toHaveBeenCalledWith('Link copiato negli appunti!');
        });
    });

    test('aggiunta di una transazione', async () => {
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Test',
                Transazioni: [],
                isVisible: false,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        const addBtn = await screen.findByText(/Aggiungi Transazione/);
        fireEvent.click(addBtn);

        // Mock POST e GET
        global.fetch
            .mockResolvedValueOnce({ ok: true }) // POST
            .mockResolvedValueOnce({
                json: async () => ({
                    name: 'Portafoglio Test',
                    Transazioni: [
                        { id: 1, value: 123, asset: 'BTC', timestamp: '2023-01-01T12:00' }
                    ],
                    isVisible: false,
                    shareID: 'share123'
                })
            }); // GET

        const saveBtn = screen.getByText(/Salva Transazione/);
        await act(async () => {
            fireEvent.click(saveBtn);
        });
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/api/users/user1/portfolios/p1')
        );
    });

    test('eliminazione di una transazione', async () => {
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Test',
                Transazioni: [
                    { id: 1, value: 100, asset: 'BTC', timestamp: 1700000000000 }
                ],
                isVisible: false,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        const deleteBtn = await screen.findByText('Elimina');
        fireEvent.click(deleteBtn);

        // Mostra modal
        expect(screen.getByText(/Conferma Eliminazione/)).toBeInTheDocument();

        // Mock DELETE
        global.fetch.mockResolvedValueOnce({ ok: true });
        const confirmBtn = screen.getAllByText('Elimina')[1];
        await act(async () => {
            fireEvent.click(confirmBtn);
        });
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('api/users/user1/portfolios/p1/transactions/1'),
            expect.objectContaining({ method: 'DELETE' })

        );
    });

    test('cambio visibilità pubblico/privato', async () => {
        // isVisible false -> pubblico
        global.fetch.mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Test',
                Transazioni: [],
                isVisible: false,
                shareID: 'share123'
            })
        });
        render(<Portfolio />);
        const pubBtn = await screen.findByText(/Imposta come Pubblico/);
        fireEvent.click(pubBtn);

        // Mostra modal
        expect(screen.getByText(/Conferma Rendi Pubblico/)).toBeInTheDocument();

        // PATCH e POST
        global.fetch
            .mockResolvedValueOnce({ ok: true }) // PATCH
            .mockResolvedValueOnce({ ok: true }) // POST /api/shared
            .mockResolvedValueOnce({
                json: async () => ({
                    name: 'Portafoglio Test',
                    Transazioni: [],
                    isVisible: true,
                    shareID: 'share123'
                })
            }); // GET

        const confirmBtn = screen.getByText('Rendi Pubblico');
        await act(async () => {
            fireEvent.click(confirmBtn);
        });
        expect(global.fetch).toHaveBeenCalledWith(
            expect.stringContaining('/portfolios/p1'),
            expect.objectContaining({ method: 'PATCH' })
        );
    });

    test('eliminazione portafoglio', async () => {
            global.fetch.mockResolvedValueOnce({
                json: async () => ({
                    name: 'Portafoglio Test',
                    Transazioni: [],
                    isVisible: false,
                    shareID: 'share123'
                })
            });
            render(<Portfolio />);
            const delBtn = await screen.findByLabelText('Elimina portafoglio');
            fireEvent.click(delBtn);

            // Mostra modal
            expect(screen.getByText(/Conferma Eliminazione Portafoglio/)).toBeInTheDocument();

            // Mock DELETE
            global.fetch.mockResolvedValueOnce({ ok: true });
            const confirmBtn = screen.getByText('Elimina');
            await act(async () => {
                fireEvent.click(confirmBtn);
            });
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/portfolios/p1'),
                expect.objectContaining({ method: 'DELETE' })
            );
            expect(mockNavigate).toHaveBeenCalledWith('/portafogli');
        });
      test('visualizza correttamente il rendimento percentuale per XOM', async () => {
        global.fetch
            .mockResolvedValueOnce({
            json: async () => ({
                name: 'Portafoglio Azioni',
                Transazioni: [
                {
                    id: 1,
                    value: 200,
                    asset: 'XOM',
                    quantità: 4,
                    timestamp: 1700000000000
                }
                ],
                isVisible: true,
                shareID: 'share-xom'
            })
            })
            .mockResolvedValueOnce({
            json: async () => ({ XOM: 60 }),
            ok: true
            });

        render(<Portfolio />); 

        await waitFor(() => {
            const table = screen.getByRole('table');
            const [_, tbody] = within(table).getAllByRole('rowgroup');

            const row = within(tbody)
            .getAllByRole('row')
            .find(r => within(r).queryByText('XOM'));

            expect(row).toBeTruthy();
            expect(within(row).getByText('$ 240.00')).toBeInTheDocument();
            expect(within(row).getByText('20.00%')).toBeInTheDocument();
        });
    });

});
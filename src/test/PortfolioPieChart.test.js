
import { render, screen } from '@testing-library/react';
import PortfolioPieChart from '../components/PortfolioPieChart';

describe('PortfolioPieChart', () => {
  const transazioni = [
    { asset: 'AAPL', quantità: 2, value: 300 },
    { asset: 'GOOGL', quantità: 1, value: 2000 },
    { asset: 'AAPL', quantità: 1, value: 150 }
  ];

  const prezziAttuali = {
    AAPL: 160,
    GOOGL: 2800
  };

  test('renders without crashing and shows the chart title', () => {
    render(<PortfolioPieChart transazioni={transazioni} prezziAttuali={prezziAttuali} />);
    expect(screen.getByText('Composizione del Portafoglio')).toBeInTheDocument();
  });

  test('renders correct labels after timeout', async () => {
    jest.useFakeTimers();
    render(<PortfolioPieChart transazioni={transazioni} prezziAttuali={prezziAttuali} />);

    expect(screen.queryByText(/AAPL:/)).not.toBeInTheDocument();

    jest.advanceTimersByTime(500);

    const label = await screen.findByText((content) =>
      content.startsWith('AAPL:') && content.includes('%')
    );
    expect(label).toBeInTheDocument();

    jest.useRealTimers();
  });

  test('returns null when no transazioni', () => {
    const { container } = render(<PortfolioPieChart transazioni={[]} prezziAttuali={prezziAttuali} />);
    expect(container.firstChild).toBeNull();
  });

  test('returns null when no prezziAttuali', () => {
    const { container } = render(<PortfolioPieChart transazioni={transazioni} prezziAttuali={{}} />);
    expect(container.firstChild).toBeNull();
  });
});

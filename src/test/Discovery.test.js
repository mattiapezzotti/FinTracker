import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Discovery from '../components/Discovery';
import { act } from 'react-dom/test-utils';

describe('Discovery component', () => {
  beforeEach(() => {
    // Mock di window.open
    global.open = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test('renders input and disabled button initially', () => {
    render(<Discovery />);
    
    const input = screen.getByPlaceholderText(/cerca su Yahoo Finance/i);
    const button = screen.getByRole('button', { name: /cerca/i });
    
    expect(input).toBeInTheDocument();
    expect(button).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  test('enables the button when input is not empty', async () => {
    render(<Discovery />);
    
    const input = screen.getByPlaceholderText(/cerca su Yahoo Finance/i);
    const button = screen.getByRole('button', { name: /cerca/i });

    await act(async () => {
      await userEvent.type(input, 'AAPL');
    });

    expect(button).toBeEnabled();
  });

  test('opens new window with correct URL and clears input on submit', async () => {
    render(<Discovery />);
    
    const input = screen.getByPlaceholderText(/cerca su Yahoo Finance/i);
    const button = screen.getByRole('button', { name: /cerca/i });

    await act(async () => {
      await userEvent.type(input, 'TSLA');
    });

    expect(button).toBeEnabled();

    await act(async () => {
      await userEvent.click(button);
    });

    expect(global.open).toHaveBeenCalledTimes(1);
    expect(global.open).toHaveBeenCalledWith(
      'https://finance.yahoo.com/quote/TSLA',
      '_blank'
    );

    // Dopo il submit l'input deve essere svuotato
    expect(input.value).toBe('');
  });

  test('does nothing if input is empty and submit is triggered', async () => {
    render(<Discovery />);
    
    const button = screen.getByRole('button', { name: /cerca/i });

    await act(async () => {
      await userEvent.click(button);
    });

    expect(global.open).not.toHaveBeenCalled();
  });

  test('trims whitespace in input before opening window', async () => {
    render(<Discovery />);
    
    const input = screen.getByPlaceholderText(/cerca su Yahoo Finance/i);

    await act(async () => {
      await userEvent.type(input, '  GOOG  ');
    });

    const button = screen.getByRole('button', { name: /cerca/i });

    await act(async () => {
      await userEvent.click(button);
    });

    expect(global.open).toHaveBeenCalledWith(
      'https://finance.yahoo.com/quote/GOOG',
      '_blank'
    );
  });
});

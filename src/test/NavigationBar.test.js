import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import NavigationBar from '../components/NavigationBar';
import { logoutUser, getLoggedUserData } from '../utils/authUtils';
import Cookies from 'js-cookie';

jest.mock('js-cookie', () => ({
  get: jest.fn(),
}));

jest.mock('../utils/authUtils', () => ({
  logoutUser: jest.fn(),
  getLoggedUserData: jest.fn(),
}));

jest.mock('react-router', () => ({
  ...jest.requireActual('react-router'),
  useNavigate: jest.fn(),
  Link: (props) => <a {...props}>{props.children}</a>,
}));

describe('NavigationBar', () => {
  const mockNavigate = jest.fn();

  beforeEach(() => {
    require('react-router').useNavigate.mockReturnValue(mockNavigate);
    jest.clearAllMocks();
  });

  test('mostra il link "Accedi" quando non autenticato', () => {
    Cookies.get.mockReturnValue(undefined);

    render(
      <MemoryRouter>
        <NavigationBar />
      </MemoryRouter>
    );

    expect(screen.getByText('Accedi')).toBeInTheDocument();
  });

  test('mostra il menu utente quando autenticato', () => {
    Cookies.get.mockReturnValue('mockAuthToken');
    getLoggedUserData.mockReturnValue({
      email: 'testuser@example.com',
      photoURL: 'https://example.com/photo.jpg',
    });

    render(
      <MemoryRouter>
        <NavigationBar />
      </MemoryRouter>
    );

    expect(screen.getByAltText('propic')).toBeInTheDocument();
    expect(screen.getByText('testuser')).toBeInTheDocument();
  });

  test('esegue il logout e reindirizza alla pagina di accesso', () => {
    Cookies.get.mockReturnValue('mockAuthToken');
    getLoggedUserData.mockReturnValue({
      email: 'testuser@example.com',
    });

    render(
      <MemoryRouter>
        <NavigationBar />
      </MemoryRouter>
    );

    const dropdownMenu = screen.getByText('testuser');
    fireEvent.click(dropdownMenu);

    const logoutButton = screen.getByText('Disconnetti');
    fireEvent.click(logoutButton);

    expect(logoutUser).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith('/accedi');
  });

  test('mostra un\'icona utente quando non c\'è immagine del profilo', () => {
    Cookies.get.mockReturnValue('mockAuthToken');
    getLoggedUserData.mockReturnValue({
      email: 'testuser@example.com',
      photoURL: null,
    });

    render(
      <MemoryRouter>
        <NavigationBar />
      </MemoryRouter>
    );

    expect(screen.getByText('testuser')).toBeInTheDocument();
    expect(screen.getByTestId('fallback-icon')).toBeInTheDocument();
  });
});

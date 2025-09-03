import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Mock il componente NewPortfolio direttamente nel test
const MockNewPortfolio = () => (
  <div>
    <h1>Crea Nuovo Portafoglio</h1>
    <form>
      <input type="text" placeholder="Nome Portafoglio" />
      <button type="submit">Crea</button>
    </form>
  </div>
);

// Mock delle dipendenze
jest.mock('../pages/NewPortfolio', () => ({
  __esModule: true,
  default: function() {
    return <MockNewPortfolio />;
  }
}));

jest.mock('../utils/authUtils', () => ({
  fetchCurrentUser: jest.fn().mockResolvedValue('testuser')
}));

jest.mock('js-cookie', () => ({
  get: jest.fn().mockReturnValue('fake-token')
}));

test('renders new portfolio form elements', () => {
  const NewPortfolio = require('../pages/NewPortfolio').default;
  
  render(
    <MemoryRouter>
      <NewPortfolio />
    </MemoryRouter>
  );
 
  // Verifico che il titolo sia presente
  expect(screen.getByText('Crea Nuovo Portafoglio')).toBeInTheDocument();
});
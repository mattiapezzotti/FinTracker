import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Table, Container, Stack, Spinner } from 'react-bootstrap';
import { fetchPrezziMultipli } from '../utils/prezziUtils';
import PortfolioPieChart from '../components/PortfolioPieChart';
import {ArrowUpCircleFill, ArrowDownCircleFill, DashCircleFill} from 'react-bootstrap-icons';

// ... (import identico)

function SharedPortfolio() {
  const { sharedID } = useParams();
  const [portfolio, setPortfolio] = useState();
  const [owner, setOwner] = useState();
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [prezziAttuali, setPrezziAttuali] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const sharedRes = await fetch(`/api/shared/${sharedID}`);
        const sharedData = await sharedRes.json();
        const portfolioRes = await fetch(`/api/users/${sharedData.user}/portfolios/${sharedData.portfolio}`);
        const portfolioData = await portfolioRes.json();
        const userRes = await fetch(`/api/users/${sharedData.user}`);
        const ownerData = await userRes.json();
        setOwner(ownerData);
        setPortfolio(portfolioData);
        setIsLoading(false);
      } catch (err) {
        console.error('Errore:', err);
        setIsLoading(false);
        setNotFound(true);
      }
    };

    fetchData();
  }, [sharedID]);

  useEffect(() => {
    if (!portfolio?.Transazioni) return;
    const assetList = [...new Set(portfolio.Transazioni.map(t => t.asset))];
    fetchPrezziMultipli(assetList, setPrezziAttuali);
  }, [portfolio]);

  if (isLoading) {
    return (
      <Container>
        <Spinner as="span" animation="border" size="xxl" role="status" />
      </Container>
    );
  }

  if (notFound) {
    return (
      <Container>
        Non trovo quel che stai cercando...
      </Container>
    );
  }

    const valoreTotaleAcquisto = portfolio.Transazioni
        ? portfolio.Transazioni.reduce((acc, transazione) => acc + transazione.value, 0)
        : null;

    const valoreTotaleAttuale = portfolio.Transazioni?.reduce((acc, transazione) => {
        const prezzoAttuale = prezziAttuali[transazione.asset];
        return acc + (prezzoAttuale && transazione.quantità ? prezzoAttuale * transazione.quantità : 0);
    }, 0) ?? 0;

  return (
    <Container>
      <h1 className="mb-2">{portfolio.name} di {owner.username}</h1>
      <Stack gap={2}>
        {valoreTotaleAttuale !== null && valoreTotaleAcquisto !== null? (
          <>
            <h6>Valore Totale all'Acquisto: {'$ '+valoreTotaleAcquisto.toFixed(2)} </h6>
            <h6>Valore Totale Attuale: {'$ '+valoreTotaleAttuale.toFixed(2)}</h6>
            <Table striped bordered>
              <thead>
                <tr>
                  <th>Asset</th>
                  <th>Data Transazione</th>
                  <th>Valore all'acquisto</th>
                  <th>Valore Attuale</th>
                  <th>Rendimento</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.Transazioni.map((transazione) => {
                  const prezzoAttuale = prezziAttuali[transazione.asset];
                  const quantità = transazione.quantità ?? 0;
                  const valoreAttuale = prezzoAttuale ? prezzoAttuale * quantità : 0;
                  const rendimentoPercentuale = transazione.value > 0
                    ? ((valoreAttuale - transazione.value) / transazione.value) * 100
                    : 0;
                  return (
                    <tr key={transazione.id}>
                      <td>{transazione.asset}</td>
                      <td>{new Date(transazione.timestamp).toLocaleString('it-IT')}</td>
                      <td>{'$ '+transazione.value.toFixed(2)}</td>
                      <td>{'$ ' + valoreAttuale.toFixed(2)}</td>
                      <td style={{ color: rendimentoPercentuale > 0 ? 'green' : rendimentoPercentuale < 0 ? 'red' : 'black' }}>
                        {isLoading ? (
                          <Spinner animation="border" size="sm" />
                        ) : !isNaN(rendimentoPercentuale) ? (
                          <>
                            {rendimentoPercentuale.toFixed(2)}%{' '}
                            {rendimentoPercentuale > 0 ? (
                              <ArrowUpCircleFill />
                            ) : rendimentoPercentuale < 0 ? (
                              <ArrowDownCircleFill />
                            ) : (
                              <DashCircleFill />
                            )}
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>

            {portfolio.Transazioni.length > 0 && (
              <PortfolioPieChart transazioni={portfolio.Transazioni} prezziAttuali={prezziAttuali} />
            )}
          </>
        ) : (
          <p>Non ci sono transazioni in questo portafoglio.</p>
        )}
      </Stack>
    </Container>
  );
}

export default SharedPortfolio;

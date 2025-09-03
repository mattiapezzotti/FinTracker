import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
  Container,
  Row,
  Col,
  Button
} from 'react-bootstrap';
import {
  PiggyBankFill,
  GraphUpArrow,
  Share,
  Clock,
  Display,
  PersonPlus,
  BoxArrowInRight
} from 'react-bootstrap-icons';
import { isAuthenticated } from '../utils/authUtils';
import FeatureCard from '../components/FeatureCard';
import DemoSection from '../components/DemoSection';

const Homepage = () => {
  const navigate = useNavigate();

  // Dati statici
  const appInfo = {
    name: 'FinTracker',
    description: 'FinTracker ti consente di monitorare, analizzare e gestire i tuoi investimenti in un\'unica piattaforma. Importa i tuoi portafogli, visualizza lo storico delle transazioni e ottieni statistiche dettagliate sulla tua situazione finanziaria.',
    version: '1.0.0',
    features: [
      'Gestione portafogli di investimento',
      'Tracciamento transazioni finanziarie',
      'Visualizzazione dati in tempo reale',
      'Analisi rendimento per asset',
      'Condivisione dei portafogli',
      'Supporto per diversi tipi di asset',
      'Interfaccia intuitiva e responsive'
    ]
  };

  const features = [
    {
      name: 'Gestione portafogli multipli',
      description: 'Crea e gestisci diversi portafogli di investimento per organizzare i tuoi asset in base a strategie o obiettivi diversi.',
      icon: 'wallet'
    },
    {
      name: 'Tracciamento transazioni',
      description: 'Registra acquisti e vendite di asset, con date e valori, per mantenere uno storico completo delle tue operazioni finanziarie.',
      icon: 'chart-line'
    },
    {
      name: 'Dati in tempo reale',
      description: 'Visualizza i prezzi attuali dei tuoi asset grazie all\'integrazione con Yahoo Finance, per avere sempre il quadro aggiornato dei tuoi investimenti.',
      icon: 'clock'
    },
    {
      name: 'Analisi rendimento',
      description: 'Monitora la performance dei tuoi investimenti nel tempo, con grafici e statistiche che evidenziano guadagni e perdite.',
      icon: 'graph-up'
    },
    {
      name: 'Condivisione sicura',
      description: 'Condividi i tuoi portafogli con consulenti o familiari in modo sicuro, mantenendo il controllo su chi può visualizzare i tuoi dati finanziari.',
      icon: 'share'
    },
    {
      name: 'Dashboard personalizzabile',
      description: 'Organizza la visualizzazione dei dati secondo le tue preferenze, per concentrarti sulle informazioni più rilevanti per te.',
      icon: 'layout'
    },
    {
      name: 'Supporto multi-dispositivo',
      description: 'Accedi alla tua dashboard finanziaria da qualsiasi dispositivo, con un\'interfaccia ottimizzata sia per desktop che per mobile.',
      icon: 'devices'
    }
  ];

  const demoData = {
    id: 'demo-portfolio',
    name: 'Portafoglio dimostrativo',
    transactions: [
      {
        id: 'tx1',
        asset: 'BTC',
        value: 1000,
        timestamp: '2025-05-15T10:30:00Z',
        quantità: 0.02,
        valore_acquisto: 50000
      },
      {
        id: 'tx2',
        asset: 'ETH',
        value: 750,
        timestamp: '2025-05-17T14:45:00Z',
        quantità: 0.4,
        valore_acquisto: 1875
      },
      {
        id: 'tx3',
        asset: 'AAPL',
        value: 500,
        timestamp: '2025-05-20T09:15:00Z',
        quantità: 3,
        valore_acquisto: 166.67
      },
      {
        id: 'tx4',
        asset: 'MSFT',
        value: 600,
        timestamp: '2025-05-21T11:20:00Z',
        quantità: 2,
        valore_acquisto: 300
      },
      {
        id: 'tx5',
        asset: 'NVDA',
        value: 800,
        timestamp: '2025-05-22T13:10:00Z',
        quantità: 2.5,
        valore_acquisto: 320
      }
    ],
    total_value: 3650
  };

  // Mappa delle icone per le funzionalità
  const iconMap = {
    wallet: PiggyBankFill,
    'chart-line': GraphUpArrow,
    clock: Clock,
    'graph-up': GraphUpArrow,
    share: Share,
    layout: Display,
    devices: Display
  };

  useEffect(() => {
    // Se l'utente è già autenticato reindirizza ai portafogli
    if (isAuthenticated()) {
      navigate('/portafogli');
      return;
    }
  }, [navigate]);

  const handleGetStarted = () => {
    navigate('/registrati');
  };

  const handleLogin = () => {
    navigate('/accedi');
  };

  return (
    <div>
      <div className="bg-primary text-white py-5">
        <Container>
          <Row className="align-items-center min-vh-50">
            <Col lg={6}>
              <h1 className="display-4 fw-bold mb-4">
                <PiggyBankFill className="me-3" />
                {appInfo?.name || 'FinTracker'}
              </h1>
              <p className="lead mb-4">
                {appInfo?.description || 'La tua piattaforma completa per la gestione degli investimenti'}
              </p>
              <div className="d-flex gap-3 flex-wrap">
                <Button
                  variant="light"
                  size="lg"
                  onClick={handleGetStarted}
                  className="px-4"
                >
                  <PersonPlus className="me-2" />
                  Inizia gratis
                </Button>
                <Button
                  variant="outline-light"
                  size="lg"
                  onClick={handleLogin}
                  className="px-4"
                >
                  <BoxArrowInRight className="me-2" />
                  Accedi
                </Button>
              </div>
            </Col>
            <Col lg={6} className="text-center mt-4 mt-lg-0">
              <div className="p-4">
                <div className="text-center">
                  <h3 className="mb-3">Unisciti alla community FinTracker</h3>
                  <p className="lead">
                    Migliaia di investitori già utilizzano la nostra piattaforma
                  </p>
                </div>
              </div>
            </Col>
          </Row>
        </Container>
      </div>

      {/* Features */}
      <section className="py-5">
        <Container>
          <Row>
            <Col lg={8} className="mx-auto text-center mb-5">
              <h2 className="display-5 fw-bold mb-3">
                Funzionalità principali
              </h2>
              <p className="lead text-muted">
                Tutto quello che ti serve per gestire i tuoi investimenti in modo intelligente
              </p>
            </Col>
          </Row>
          <Row className="g-4">
            {features.map((feature, index) => (
              <Col md={6} lg={4} key={index}>
                <FeatureCard
                  feature={feature}
                  Icon={iconMap[feature.icon] || PiggyBankFill}
                />
              </Col>
            ))}
          </Row>
        </Container>
      </section>

      {/* Demo*/}
      {demoData && (
        <section className="py-5">
          <Container>
            <Row>
              <Col lg={8} className="mx-auto text-center mb-5">
                <h2 className="display-5 fw-bold mb-3">
                  Vedi FinTracker in azione
                </h2>
                <p className="lead text-muted">
                  Esplora un portafoglio di esempio per capire come funziona la piattaforma
                </p>
              </Col>
            </Row>
            <DemoSection demoData={demoData} />
          </Container>
        </section>
      )}

      {/* CTA*/}
      <section className="py-5 bg-primary text-white">
        <Container>
          <Row>
            <Col lg={8} className="mx-auto text-center">
              <h2 className="display-5 fw-bold mb-3">
                Pronto a iniziare?
              </h2>
              <p className="lead mb-4">
                Unisciti a migliaia di investitori che già utilizzano FinTracker
                per gestire i loro portafogli
              </p>
              <div className="d-flex gap-3 justify-content-center flex-wrap">
                <Button
                  variant="light"
                  size="lg"
                  onClick={handleGetStarted}
                  className="px-5"
                >
                  <PersonPlus className="me-2" />
                  Registrati gratuitamente
                </Button>
                <Button
                  variant="outline-light"
                  size="lg"
                  onClick={handleLogin}
                  className="px-5"
                >
                  <BoxArrowInRight className="me-2" />
                  Ho già un account
                </Button>
              </div>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Footer */}
      <footer className="py-4 bg-dark text-white-50">
        <Container>
          <Row>
            <Col md={6}>
              <p className="mb-0">
                © 2025 FinTracker. Tutti i diritti riservati.
              </p>
            </Col>
            <Col md={6} className="text-md-end">
              <p className="mb-0">
                Versione {appInfo?.version || '1.0.0'}
              </p>
            </Col>
          </Row>
        </Container>
      </footer>
    </div>
  );
};

export default Homepage;
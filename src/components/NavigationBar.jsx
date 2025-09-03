import { Navbar, Nav, Container, NavDropdown, Image } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router';
import { PiggyBankFill, BoxArrowRight, Person } from 'react-bootstrap-icons';
import { logoutUser, getLoggedUserData } from '../utils/authUtils';
import Cookies from 'js-cookie';
import ThemeToggle from './ThemeToggle';




function NavigationBar() {
  const navigate = useNavigate();
  const isAuthenticated = Cookies.get('authToken') !== undefined;

  const handleLogout = () => {
    logoutUser();
    navigate('/accedi');
  };

  const currentUser = getLoggedUserData() ?? null;
  const currentProPic = currentUser?.photoURL;
  const currentEmail = currentUser?.email;
  const currentUsername = currentUser?.displayName ?? currentEmail?.split('@')[0];

  const UserImage = currentProPic ? (
    <Image
      src={currentProPic}
      referrerPolicy="no-referrer"
      alt="propic"
      aria-label="userimage"
      roundedCircle
      style={{ width: '40px' }}
    />
  ) : (
    <Person data-testid="fallback-icon" className="h3"/>
  );

  const Username = currentUsername ? (
    <span className="ms-2">{currentUsername}</span>
  ) : <span className="ms-2">{}</span>;


  const brandDestination = isAuthenticated ? '/portafogli' : '/';

  return (
    <Navbar expand="md" variant="primary">
      <Container>
        <Navbar.Brand as={Link} to={brandDestination}>
          <PiggyBankFill /> Fintracker
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
              {isAuthenticated && (
                <>
                  <Nav.Link as={Link} to="/portafogli">I miei portafogli</Nav.Link>
                  <Nav.Link as={Link} to="/portafoglio-totale">Portafoglio Totale</Nav.Link>
                  <Nav.Link as={Link} to="/asset">Asset</Nav.Link>
                </>
              )}
              <Nav.Link as={Link} to="/world">Tendenze</Nav.Link>
            </Nav>

          <Nav>
            <ThemeToggle />
          </Nav>
          <Nav>
            {isAuthenticated ? (
              <NavDropdown title = {
                <span className = "d-inline-flex align-items-center">
                  {UserImage}
                  {Username}
                </span>
                } id="collapsible-nav-dropdown">
                <NavDropdown.Item as={Link} to="/profilo">
                  Il mio profilo
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item onClick={handleLogout} style={{ color: 'red' }}>
                  <BoxArrowRight className="me-1" /> Disconnetti
                </NavDropdown.Item>
              </NavDropdown>
            ) : (
              <Nav.Link as={Link} to="/accedi">Accedi</Nav.Link>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavigationBar;
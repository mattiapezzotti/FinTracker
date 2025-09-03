import Cookies from 'js-cookie';
import { getAuth, signOut, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import firebaseConfigLive from '../credentials/firebase_config_live.json';  // eslint-disable-line
import firebaseConfigTest from '../credentials/firebase_config_test.json';

const cookieExpiration = 1;
// const app = initializeApp(firebaseConfigLive);
const app = initializeApp(firebaseConfigTest);
const auth = getAuth(app);

// Memorizzo l'UID dell'utente in una variabile globale per evitare troppe richieste
let _cachedUid = null;

export const setAuthCookie = (token) => {
  console.log('Impostazione token di autenticazione nei cookie');
  Cookies.set('authToken', token, {
    expires: cookieExpiration,
    secure: true,
    sameSite: 'Strict'
  });

  // Cancello l'UID memorizzato quando il token cambia
  _cachedUid = null;
};

export const setUserCookie = (user) => {
  console.log('Salvataggio dati utente nei cookie');
  try {
    // Salvo anche l'uid direttamente per facilitare l'accesso
    if (user && user.uid) {
      Cookies.set('userId', user.uid, {
        expires: cookieExpiration,
        secure: true,
        sameSite: 'Strict'
      });
      // Memorizzo l'UID in cache
      _cachedUid = user.uid;
    }

    // Salvataggio oggetto utente completo
    const userData = typeof user === 'string' ? user : JSON.stringify(user);
    Cookies.set('loggedUser', userData, {
      expires: cookieExpiration,
      secure: true,
      sameSite: 'Strict'
    });
  } catch (error) {
    console.error('Errore durante il salvataggio dei cookie utente:', error);
  }
};

export const getLoggedUserData = () => {
  try {
    const userCookie = Cookies.get('loggedUser');
    if (!userCookie) {
      return null;
    }

    return typeof userCookie === 'object' ? userCookie : JSON.parse(userCookie);
  } catch (error) {
    console.error('Errore durante la lettura dei dati utente:', error);
    return null;
  }
};

// Funzione per ottenere il token di autenticazione
export const getAuthCookie = () => {
  return Cookies.get('authToken');
};

export const fetchCurrentUser = async () => {
  try {
    // Se ho già l'UID in cache, uso quello
    if (_cachedUid) {
      console.log('Uso UID memorizzato in cache:', _cachedUid);
      return _cachedUid;
    }

    // Controllo se ho l'UID salvato in un cookie
    const storedUid = Cookies.get('userId');
    if (storedUid) {
      console.log('Uso UID da cookie:', storedUid);
      _cachedUid = storedUid;
      return storedUid;
    }

    // Controllo se ho l'utente salvato nei cookie e prendo l'UID da lì
    const userData = getLoggedUserData();
    if (userData && userData.uid) {
      console.log('Uso UID dai dati utente salvati:', userData.uid);
      _cachedUid = userData.uid;
      return userData.uid;
    }

    // Se non ho ancora l'UID provo a ottenerlo dal token
    const id_token = Cookies.get('authToken');

    if (!id_token) {
      console.log('Nessun token di autenticazione trovato');
      return null;
    }

    console.log('Richiedo UID dal backend usando il token');
    const response = await fetch('/api/auth/uid', {
      method: 'GET',
      headers: {
          'Authorization': `Bearer ${id_token}`,
          'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error('Errore nella richiesta UID:', response.status);
      return null;
    }

    const data = await response.json();

    if (data && data.uid) {
      // Memorizzo l'UID per usi futuri
      _cachedUid = data.uid;
      // Salvo anche nel cookie per usi futuri
      Cookies.set('userId', data.uid, {
        expires: cookieExpiration,
        secure: true,
        sameSite: 'Strict'
      });

      return data.uid;
    }

    return null;
  } catch (error) {
    console.error('Errore durante il recupero dell\'UID:', error.message);
    return null;
  }
};



export const logoutUser = () => {
  try {
    // Pulizia cache
    _cachedUid = null;

    // Logout da Firebase
    signOut(auth).catch(error => console.error('Errore durante il logout da Firebase:', error));

    // Rimozione cookie
    Cookies.remove('authToken');
    Cookies.remove('loggedUser');
    Cookies.remove('userId');

    console.log('Logout completato, tutti i cookie rimossi');
  } catch (error) {
    console.error('Errore durante il logout:', error);
  }
};

// Verifico se l'utente è autenticato
export const isAuthenticated = () => {
  const token = Cookies.get('authToken');
  return !!token;
};

// Funzione per cambiare la password utilizzando l'API di backend
export const changeUserPassword = async (newPassword) => {
  const authToken = Cookies.get('authToken');

  if (!authToken) {
    throw new Error('Sessione scaduta. Accedi nuovamente.');
  }

  const response = await fetch('/api/auth/change-password', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${authToken}`
    },
    body: JSON.stringify({
      newPassword
    })
  });

  if (!response.ok) {
    const data = await response.json();
    if (data.password) {
      throw new Error(data.password);
    } else if (data.error) {
      throw new Error(data.error);
    }
    throw new Error('Errore durante il cambio password');
  }

  return response.json();
};

// Funzione per verificare se l'utente ha effettuato l'accesso con Google
export const isGoogleAccount = () => {
  const userData = getLoggedUserData();

  if (!userData) {
    return false;
  }

  // Verifico se l'utente è autenticato con Google
  // Firebase memorizza l'informazione del provider nel campo providerId
  return userData.providerData &&
         userData.providerData.some(provider =>
           provider.providerId === 'google.com' ||
           provider.providerId === 'https://accounts.google.com'
         );
};


/**
 * Verifica la password dell'utente corrente usando Firebase Authentication
 *
 * @param {string} password - La password da verificare
 * @returns {Promise<boolean>} - True se la password è corretta, altrimenti lancia un'eccezione
 * @throws {Error} - Se la password è errata o si verifica un altro errore
 */
export const verifyCurrentUserPassword = async (password) => {
  try {
    // Ottengo l'utente corrente
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error('Nessun utente autenticato');
    }

    // Per gli utenti con email e password bisogna riautenticare per verificare la password
    if (currentUser.email) {
      const credential = EmailAuthProvider.credential(currentUser.email, password);

      // Riautentica l'utente con la password fornita
      await reauthenticateWithCredential(currentUser, credential);

      // Se arrivo a questo punto la password è corretta
      return true;
    }

    throw new Error('Impossibile verificare la password per questo tipo di account');
  } catch (error) {
    // Errore specifico per password errata
    if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
      throw new Error('Password non corretta');
    }

    // Altri errori di autenticazione
    if (error.code && error.code.startsWith('auth/')) {
      throw new Error('Password non corretta');
    }

    // Rilancia qualsiasi altro errore
    throw error;
  }
};

/**
 * Elimina l'account dell'utente corrente e tutti i dati associati.
 * Per account standard: richiede la password e elimina account + dati
 * Per account Google: elimina solo i dati, mantiene l'account Google
 *
 * @param {string} password - La password dell'utente (richiesta solo per account standard)
 * @returns {Promise<Object>} - Una promessa che si risolve con la risposta del server
 * @throws {Error} - Se c'è un errore nell'eliminazione dell'account
 */
export const deleteUserAccount = async (password) => {
  try {
    const authToken = Cookies.get('authToken');

    if (!authToken) {
      throw new Error('Sessione scaduta. Accedi nuovamente.');
    }

    // Controllo se l'utente ha un account Google
    const isGoogleUser = isGoogleAccount();

    // Per account standard verifico la password prima di procedere
    if (!isGoogleUser) {
      try {
        // Verifico la password usando Firebase Authentication
        await verifyCurrentUserPassword(password);
      } catch (error) {
        console.error(error);
        throw new Error('Password non corretta');
      }
    }

    // Se si arriva a questo punto la password è corretta (o è un account Google)
    const response = await fetch('/api/auth/delete-account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify({
        password,
        isGoogleAccount: isGoogleUser
      })
    });

    const data = await response.json();

    if (!response.ok) {
      if (data.error) {
        throw new Error(data.error);
      }
      throw new Error('Errore durante l\'eliminazione dell\'account');
    }

    // Per account Google faccio solo logout
    // Per account standard l'account è stato eliminato
    logoutUser();

    // In entrambi i casi reindirizza alla pagina di login
    window.location.href = '/accedi';

    return data;
  } catch (error) {
    if (error.code === 'auth/wrong-password' ||
        error.code === 'auth/invalid-credential' ||
        error.code?.startsWith('auth/') ||
        error.message.includes('Password non corretta')) {
      throw new Error('Password non corretta');
    }

    throw error;
  }
};

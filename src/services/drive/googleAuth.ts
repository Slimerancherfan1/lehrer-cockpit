export interface GoogleAuthToken {
  accessToken: string;
  expiresAt: number;
}

interface TokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: {
              access_token?: string;
              expires_in?: number;
              error?: string;
            }) => void;
          }) => TokenClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/spreadsheets',
].join(' ');

let currentToken: GoogleAuthToken | null = null;

export function getValidGoogleToken(): string | null {
  if (!currentToken) return null;
  if (Date.now() > currentToken.expiresAt - 60_000) {
    currentToken = null;
    return null;
  }
  return currentToken.accessToken;
}

export function clearGoogleToken(): void {
  if (currentToken && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(currentToken.accessToken);
    } catch {
      // Ignorieren
    }
  }
  currentToken = null;
}

export async function requestGoogleOAuthToken(
  clientId: string
): Promise<GoogleAuthToken> {
  if (!clientId.trim()) {
    throw new Error(
      'Keine Google OAuth Client-ID konfiguriert. Bitte unter Einstellungen oder in .env.local eintragen.'
    );
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error(
      'Google Identity Services Skript ist nicht geladen (evtl. offline?).'
    );
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: OAUTH_SCOPES,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(
            new Error(resp.error || 'OAuth-Anmeldung abgebrochen oder fehlgeschlagen.')
          );
          return;
        }
        const token: GoogleAuthToken = {
          accessToken: resp.access_token,
          expiresAt: Date.now() + (resp.expires_in || 3600) * 1000,
        };
        currentToken = token;
        resolve(token);
      },
    });

    client.requestAccessToken({ prompt: 'consent' });
  });
}

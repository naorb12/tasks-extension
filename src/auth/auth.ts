const CLIENT_ID = '978058270557-fqv5kaagdv62uldprvkeqdfkktqajj4n.apps.googleusercontent.com';
const SCOPES = 'https://www.googleapis.com/auth/tasks';
const TOKEN_KEY = 'auth_token';
const EMAIL_KEY = 'auth_email';

function buildAuthUrl(prompt: string, loginHint?: string): string {
  const redirectUrl = chrome.identity.getRedirectURL();
  let url =
    `https://accounts.google.com/o/oauth2/v2/auth` +
    `?client_id=${encodeURIComponent(CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(redirectUrl)}` +
    `&response_type=token` +
    `&scope=${encodeURIComponent(SCOPES)}` +
    `&prompt=${prompt}`;
  if (loginHint) url += `&login_hint=${encodeURIComponent(loginHint)}`;
  return url;
}

function extractToken(responseUrl: string): string | null {
  const hash = new URL(responseUrl).hash.substring(1);
  return new URLSearchParams(hash).get('access_token');
}

export async function signIn(): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: buildAuthUrl('select_account'), interactive: true },
      (responseUrl) => {
        if (chrome.runtime.lastError || !responseUrl) {
          reject(chrome.runtime.lastError?.message ?? 'Auth failed');
          return;
        }
        const token = extractToken(responseUrl);
        if (!token) { reject('No access token in response'); return; }
        chrome.storage.local.set({ [TOKEN_KEY]: token }, () => resolve(token));
      },
    );
  });
}

export async function silentRefresh(): Promise<string> {
  const email = await getStoredEmail();
  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      { url: buildAuthUrl('none', email), interactive: false },
      (responseUrl) => {
        if (chrome.runtime.lastError || !responseUrl) {
          reject(new Error('Silent refresh failed'));
          return;
        }
        const token = extractToken(responseUrl);
        if (!token) { reject(new Error('Silent refresh failed')); return; }
        chrome.storage.local.set({ [TOKEN_KEY]: token }, () => resolve(token));
      },
    );
  });
}

export async function getToken(): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get([TOKEN_KEY], (result) => {
      const token = result[TOKEN_KEY] as string | undefined;
      if (token) resolve(token);
      else reject(new Error('No token'));
    });
  });
}

export async function getStoredEmail(): Promise<string | undefined> {
  return new Promise((resolve) => {
    chrome.storage.local.get([EMAIL_KEY], (result) => {
      resolve(result[EMAIL_KEY] as string | undefined);
    });
  });
}

export async function storeEmail(email: string): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [EMAIL_KEY]: email }, resolve);
  });
}

export async function signOut(): Promise<void> {
  const token = await getToken().catch(() => null);
  if (token) {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${token}`, { method: 'POST' });
  }
  return new Promise((resolve) => {
    chrome.storage.local.remove([TOKEN_KEY, EMAIL_KEY], resolve);
  });
}

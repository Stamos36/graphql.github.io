const DOMAIN = 'https://platform.zone01.gr';
const STORAGE_KEY = 'zone01_token';

const Auth = {
  getToken() {
    return localStorage.getItem(STORAGE_KEY);
  },
  printToken() {
    console.log(this.getToken());
  },

  setToken(token) {
    localStorage.setItem(STORAGE_KEY, token);
  },

  clearToken() {
    localStorage.removeItem(STORAGE_KEY);
  },

  isAuthenticated() {
    return !!this.getToken();
  },

  decodeToken(token) {
    try {
      const payload = token.split('.')[1];
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  },

  async login(username, password) {
    const encoded = btoa(`${username}:${password}`);
    const res = await fetch(`${DOMAIN}/api/auth/signin`, {
      method: 'POST',
      headers: { Authorization: `Basic ${encoded}` },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Login failed (${res.status})`);
    }
    const token = await res.text();
    const clean = token.replace(/^"(.*)"$/, '$1');
    this.setToken(clean);
    return clean;
  },

  redirectToLogin() {
    window.location.hash = '#/login';
  },

  redirectToProfile() {
    window.location.hash = '#/profile';
  },

  logout() {
    this.clearToken();
    this.redirectToLogin();
  },
};

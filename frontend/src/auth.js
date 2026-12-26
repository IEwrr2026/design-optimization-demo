const key = 'zlzs-original-demo-identity-v2';
let memoryToken = '';
export function getToken() { try { return sessionStorage.getItem(key) || memoryToken; } catch { return memoryToken; } }
export function setToken(token) { memoryToken = token; try { sessionStorage.setItem(key, token); } catch { /* The tab can still run with an in-memory identity. */ } return token; }
export function removeToken() { memoryToken = ''; try { sessionStorage.removeItem(key); } catch { /* Storage may be disabled. */ } }
export function getExpiresIn() { return -1; }
export function setExpiresIn() {}
export function removeExpiresIn() {}

const isDev = import.meta.env.DEV;

// In dev, use empty string so Vite's proxy routes /api and /ws to the backend.
// In prod, use the full Render URL set via VITE_API_URL.
export const API_BASE_URL = isDev
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://neverlucky-backend-x0rh.onrender.com');

// Statuses that mean "the request never reached the app" — safe to retry.
// 502/503/504 are what Render's router returns while a hibernated free-tier
// service is waking up (x-render-routing: hibernate-wake-error).
const WAKE_RETRY_STATUSES = new Set([502, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  // Pull our own knobs out so they're never forwarded to fetch().
  const {
    timeout = 45000,   // per-attempt cap so a hung request can't spin forever
    retries = 4,       // extra attempts while the backend wakes from hibernation
    retryDelay = 2500, // base backoff; grows linearly per attempt
    ...fetchOptions
  } = options;

  const config = {
    ...fetchOptions,
    // Merge headers explicitly so callers can add Authorization etc.
    headers: {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    },
  };

  let attempt = 0;
  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    let response;
    try {
      response = await fetch(url, { ...config, signal: controller.signal });
    } catch (err) {
      clearTimeout(timer);
      // Network error or per-attempt timeout (abort). The dominant cause in this
      // app is the Render free-tier service being unreachable while it wakes, so
      // retry a few times with backoff before giving up.
      if (attempt < retries) {
        attempt++;
        await sleep(retryDelay * attempt);
        continue;
      }
      throw new Error('connection_failed');
    }
    clearTimeout(timer);

    // Service still waking (or transient gateway error) → wait and retry.
    if (WAKE_RETRY_STATUSES.has(response.status) && attempt < retries) {
      attempt++;
      await sleep(retryDelay * attempt);
      continue;
    }

    if (!response.ok) {
      let detail = `Error ${response.status}`;
      try {
        const body = await response.json();
        // Handle both ProblemDetail (RFC 7807: 'detail') and legacy ('error'/'message')
        detail = body.detail || body.error || body.message || detail;
      } catch {
        // body was not JSON — keep the status-code fallback
      }
      throw Object.assign(new Error(detail), { status: response.status });
    }

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return response.json();
    }
    return response.text();
  }
}

export async function authenticatedRequest(endpoint, options = {}) {
  const token = localStorage.getItem('authToken');
  if (!token) throw new Error('Not authenticated. Please log in.');

  return apiRequest(endpoint, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` },
  });
}

export async function checkBackendHealth() {
  try {
    await apiRequest('/health');
    return true;
  } catch {
    return false;
  }
}

export default { API_BASE_URL, apiRequest, authenticatedRequest, checkBackendHealth };

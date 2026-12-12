const isDev = import.meta.env.DEV;

// In dev, use empty string so Vite's proxy routes /api and /ws to the backend.
// In prod, use the full Render URL set via VITE_API_URL.
export const API_BASE_URL = isDev
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://neverlucky-backend-x0rh.onrender.com');

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
    // Merge headers explicitly so callers can add Authorization etc.
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  if (!response.ok) {
    let detail = `Error ${response.status}`;
    try {
      const body = await response.json();
      // Handle both ProblemDetail (RFC 7807: 'detail') and legacy ('error'/'message')
      detail = body.detail || body.error || body.message || detail;
    } catch {
      // body was not JSON — keep the status-code fallback
    }
    throw new Error(detail);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return response.json();
  }
  return response.text();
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

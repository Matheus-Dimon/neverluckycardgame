import { apiRequest } from '../config/api.js';

export const authAPI = {
  async login(username, password) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (data.token) {
      localStorage.setItem('authToken', data.token);
      try { sessionStorage.removeItem('neverlucky.welcomed'); } catch { /* no storage */ } // the menu's announcer greets each login (audio/welcome.js)
      localStorage.setItem('userId', String(data.id));
      localStorage.setItem('username', data.nickname || data.username); // the name the others see
    }

    return data;
  },

  async register(username, password, email, nickname) {
    return apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password, email: email || null, nickname: nickname || null }),
    });
  },

  /** The answer is the same whether the e-mail has an account or not. */
  async forgotPassword(email) {
    return apiRequest('/api/auth/password/forgot', { method: 'POST', body: JSON.stringify({ email }), retries: 1 });
  },

  async resetPassword(token, password) {
    return apiRequest('/api/auth/password/reset', { method: 'POST', body: JSON.stringify({ token, password }), retries: 1 });
  },

  async logout() {
    const token = localStorage.getItem('authToken');
    if (token) {
      try {
        await apiRequest('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore logout errors — clear client state regardless
      }
    }
    localStorage.removeItem('authToken');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    localStorage.removeItem('currentUser');
  },

  /**
   * The account of the session kept on this device, or null when there is none. Only the server
   * saying no ends the session: /api/auth/me answers 401 to every token it refuses (bad, expired,
   * from before the last new password; see InvalidTokenStatusTest). A server asleep, down or out of
   * reach throws instead, and the session stays for another try.
   */
  async verifySession(options = {}) {
    const token = localStorage.getItem('authToken');
    if (!token) return null;

    try {
      return await apiRequest('/api/auth/me', {
        ...options,
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      if (error.status !== 401) throw error;
      localStorage.removeItem('authToken');
      localStorage.removeItem('userId');
      localStorage.removeItem('username');
      localStorage.removeItem('currentUser');
      return null;
    }
  },

  getToken() {
    return localStorage.getItem('authToken');
  },

  isAuthenticated() {
    return !!this.getToken();
  },
};

const authHeader = () => ({ Authorization: `Bearer ${authAPI.getToken()}` });

// The id of one move: sent again after a dropped connection, the server does not make it twice
const moveHeaders = (moveId) => (moveId ? { ...authHeader(), 'X-Move-Id': moveId } : authHeader());

export const gameAPI = {
  async getGame(gameId) {
    return apiRequest(`/api/game/${gameId}`, { headers: authHeader() });
  },

  async getActiveGames() {
    return apiRequest('/api/game/active', { headers: authHeader() });
  },

  async getPendingInvites() {
    return apiRequest('/api/game/pending', { headers: authHeader() });
  },

  async inviteFriend(friendId) {
    return apiRequest(`/api/game/invite/${friendId}`, { method: 'POST', headers: authHeader() });
  },

  async acceptInvite(gameId) {
    return apiRequest(`/api/game/${gameId}/accept`, { method: 'POST', headers: authHeader() });
  },

  async declineInvite(gameId) {
    return apiRequest(`/api/game/${gameId}/decline`, { method: 'POST', headers: authHeader() });
  },

  // Setup phases — playerKey is derived server-side from JWT, never sent by client
  // talents: the hero's talent tree, as ["w_hide:3", ...] (talents.js encodeBuild)
  async selectHero(gameId, hero, talents = []) {
    return apiRequest(`/api/game/${gameId}/hero`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ hero, talents }),
    });
  },

  async selectPassiveSkills(gameId, skills) {
    return apiRequest(`/api/game/${gameId}/passive-skills`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ selection: skills }),
    });
  },

  async selectDeck(gameId, cardIds) {
    return apiRequest(`/api/game/${gameId}/deck`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ selection: cardIds }),
    });
  },

  async selectHeroPowers(gameId, powers) {
    return apiRequest(`/api/game/${gameId}/hero-powers`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ selection: powers }),
    });
  },

  // Confirms hero, passives, deck and hero powers at once, from a preset saved in the account
  // talents: those of the preset's hero (the preset itself does not hold them)
  async usePreset(gameId, slot, talents = []) {
    return apiRequest(`/api/game/${gameId}/preset/${slot}`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ talents }),
    });
  },

  // Last step of the setup: to play first or second
  async chooseTurn(gameId, first) {
    return apiRequest(`/api/game/${gameId}/turn-choice`, {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ first }),
    });
  },

  // In-game actions
  async playCard(gameId, cardId, targetId = null, targetIsHero = null, moveId = null) {
    return apiRequest(`/api/game/${gameId}/play-card`, {
      method: 'POST',
      headers: moveHeaders(moveId),
      body: JSON.stringify({ cardId, targetId, targetIsHero }),
    });
  },

  async attack(gameId, attackerId, targetId, targetIsHero, moveId = null) {
    return apiRequest(`/api/game/${gameId}/attack`, {
      method: 'POST',
      headers: moveHeaders(moveId),
      body: JSON.stringify({ attackerId, targetId, targetIsHero }),
    });
  },

  async endTurn(gameId, moveId = null) {
    return apiRequest(`/api/game/${gameId}/end-turn`, { method: 'POST', headers: moveHeaders(moveId) });
  },

  async useHeroPower(gameId, powerId, targetId = null, targetIsHero = null, secondTargetId = null, moveId = null) {
    return apiRequest(`/api/game/${gameId}/hero-power`, {
      method: 'POST',
      headers: moveHeaders(moveId),
      body: JSON.stringify({ powerId, targetId, targetIsHero, secondTargetId }),
    });
  },

  // retries 0: late, it would be out of place
  emote: (gameId, itemId) => apiRequest(`/api/game/${gameId}/emote`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ itemId }), retries: 0,
  }),
  async surrender(gameId) {
    return apiRequest(`/api/game/${gameId}/surrender`, { method: 'POST', headers: authHeader() });
  },

  // Ranked only: the opponent stopped playing
  async claimVictory(gameId) {
    return apiRequest(`/api/game/${gameId}/claim-victory`, { method: 'POST', headers: authHeader() });
  },

  // Ranked queue. Each answer is { state: 'WAITING' | 'MATCHED' | 'NOT_IN_QUEUE', gameId }
  async joinQueue() {
    return apiRequest('/api/game/queue/join', { method: 'POST', headers: authHeader() });
  },

  async queueStatus() {
    return apiRequest('/api/game/queue/status', { headers: authHeader() });
  },

  async leaveQueue() {
    return apiRequest('/api/game/queue/leave', { method: 'DELETE', headers: authHeader() });
  },
};

// Points and progress of the account
export const progressAPI = {
  async challenge() {
    return apiRequest('/api/progress/challenge', { headers: authHeader() });
  },

  // result: { level, won, life, rounds }
  async challengeResult(result) {
    return apiRequest('/api/progress/challenge/result', {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(result),
    });
  },

  async importChallenge({ level, best }) {
    return apiRequest('/api/progress/challenge/import', {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ level, best }),
    });
  },

  async restartChallenge() {
    return apiRequest('/api/progress/challenge/restart', { method: 'POST', headers: authHeader() });
  },

  async story() {
    return apiRequest('/api/progress/story', { headers: authHeader() });
  },

  async finishChapter(chapter) {
    return apiRequest(`/api/progress/story/${chapter}`, { method: 'POST', headers: authHeader() });
  },

  async ranked() {
    return apiRequest('/api/progress/ranked', { headers: authHeader() });
  },
};

// The Dungeon (roguelike mode): the run going on, the best run and the ranking
export const rogueAPI = {
  async mine() {
    return apiRequest('/api/rogue', { headers: authHeader() });
  },
  async start(hero) {
    return apiRequest('/api/rogue/start', { method: 'POST', headers: authHeader(), body: JSON.stringify({ hero }) });
  },
  // result: { runId, floor, won, life, rounds }
  async result(result) {
    return apiRequest('/api/rogue/result', { method: 'POST', headers: authHeader(), body: JSON.stringify(result) });
  },
  async abandon() {
    return apiRequest('/api/rogue/abandon', { method: 'POST', headers: authHeader() });
  },
};

// Up to 3 saved setups per account: { slot, name, hero, passiveSkills, deckCards, heroPowers }
export const presetsAPI = {
  async list() {
    return apiRequest('/api/presets', { headers: authHeader() });
  },

  async save(slot, preset) {
    return apiRequest(`/api/presets/${slot}`, {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(preset),
    });
  },

  async remove(slot) {
    return apiRequest(`/api/presets/${slot}`, { method: 'DELETE', headers: authHeader() });
  },

  /** Puts on the look saved with the deck; answers what is worn afterwards. */
  async wear(slot) {
    return apiRequest(`/api/presets/${slot}/wear`, { method: 'POST', headers: authHeader() });
  },

  /** { slots }: how many decks the account can keep, the 3 of everyone and the ones bought in the shop. */
  async slots() {
    return apiRequest('/api/presets/slots', { headers: authHeader() });
  },
};

/** The talent trees kept in the account, by hero (talentSync.js decides what goes and what comes). */
export const talentsAPI = {
  async list() {
    return apiRequest('/api/talents', { headers: authHeader() });
  },

  async save(hero, talents) {
    return apiRequest(`/api/talents/${hero}`, { method: 'PUT', headers: authHeader(), body: JSON.stringify({ talents }) });
  },
};

export const friendsAPI = {
  async searchUsers(query) {
    return apiRequest(`/api/friends/search?query=${encodeURIComponent(query)}`, {
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async sendFriendRequest(userId) {
    return apiRequest(`/api/friends/request/${userId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async getFriends() {
    return apiRequest('/api/friends/list', {
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async getPendingRequests() {
    return apiRequest('/api/friends/requests/pending', {
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async acceptFriendRequest(requestId) {
    return apiRequest(`/api/friends/requests/${requestId}/accept`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async rejectFriendRequest(requestId) {
    return apiRequest(`/api/friends/requests/${requestId}/reject`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async getSentRequests() {
    return apiRequest('/api/friends/requests/sent', {
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },

  async removeFriend(friendId) {
    return apiRequest(`/api/friends/remove/${friendId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authAPI.getToken()}` },
    });
  },
};

export const accountAPI = {
  get: () => apiRequest('/api/account', { headers: authHeader() }),
  nickname: () => apiRequest('/api/account/nickname', { headers: authHeader() }),
  // retries 0: an answer lost on the way must not spend a second change
  chooseNickname: (nickname) => apiRequest('/api/account/nickname', {
    method: 'PUT', headers: authHeader(), body: JSON.stringify({ nickname }), retries: 0,
  }),
  changeEmail: (email, password) => apiRequest('/api/account/email', {
    method: 'PUT', headers: authHeader(), body: JSON.stringify({ email, password }),
  }),
  remove: (password, confirmUsername) => apiRequest('/api/account/delete', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ password, confirmUsername }), retries: 0,
  }),
};

export const moderationAPI = {
  report: (username, reason, details) => apiRequest(`/api/players/${encodeURIComponent(username)}/report`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ reason, details }),
  }),
  block: (username) => apiRequest(`/api/players/${encodeURIComponent(username)}/block`, { method: 'POST', headers: authHeader() }),
  unblock: (username) => apiRequest(`/api/players/${encodeURIComponent(username)}/block`, { method: 'DELETE', headers: authHeader() }),
  blocked: () => apiRequest('/api/players/blocked', { headers: authHeader() }),
};

/** Cosmetics: the catalog is public; what the player owns and wears is the server's to say. */
export const cosmeticsAPI = {
  catalog: () => apiRequest('/api/cosmetics/catalog'),
  mine: () => apiRequest('/api/cosmetics/me', { headers: authHeader() }),
  equip: (itemId) => apiRequest('/api/cosmetics/equip', {
    method: 'PUT', headers: authHeader(), body: JSON.stringify({ itemId }),
  }),
  unequip: (slot) => apiRequest(`/api/cosmetics/equip/${encodeURIComponent(slot)}`, { method: 'DELETE', headers: authHeader() }),
  equipped: (usernames) => apiRequest(`/api/cosmetics/equipped?users=${encodeURIComponent(usernames.join(','))}`, { headers: authHeader() }),
};

/** Buying. The server prices, charges and says when it is paid; the client only asks. */
export const shopAPI = {
  products: () => apiRequest('/api/shop/products'),
  founders: () => apiRequest('/api/shop/founders'),
  // The same key on every retry of the same purchase: the server answers with the same order
  createOrder: (productId, idempotencyKey, email) => apiRequest('/api/shop/orders', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ productId, currency: 'BRL', idempotencyKey, email }),
  }),
  order: (id) => apiRequest(`/api/shop/orders/${id}`, { headers: authHeader(), retries: 0 }),
  orders: () => apiRequest('/api/shop/orders', { headers: authHeader() }),
};

/** Only for the accounts in ADMIN_USERNAMES; the server checks every call. */
export const adminAPI = {
  orders: (filter = {}) => apiRequest(`/api/admin/orders?${new URLSearchParams(Object.entries(filter).filter(([, v]) => v))}`, { headers: authHeader() }),
  check: (id) => apiRequest(`/api/admin/orders/${id}/check`, { method: 'POST', headers: authHeader() }),
  simulate: (id, status) => apiRequest(`/api/admin/orders/${id}/simulate`, {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ status }),
  }),
  alerts: () => apiRequest('/api/admin/orders/alerts', { headers: authHeader() }),
};

/** The season pass. Online matches count on their own; a match on this device is reported here. */
export const seasonAPI = {
  view: () => apiRequest('/api/season', { headers: authHeader() }),
  localMatch: (mode, won) => apiRequest('/api/season/local-match', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ mode, won }), retries: 0,
  }),
  claim: () => apiRequest('/api/season/claim', { method: 'POST', headers: authHeader() }),
};

/** Supporters: the player's own time, and the names in the credits (public). */
export const supporterAPI = {
  mine: () => apiRequest('/api/supporter', { headers: authHeader() }),
  credits: () => apiRequest('/api/supporter/credits'),
};

/** Ads and the skin tried for a day. The server decides who sees what, and lends the skin. */
export const monetizationAPI = {
  me: () => apiRequest('/api/monetization/me', { headers: authHeader() }),
  startTrial: (itemId) => apiRequest('/api/rewards/trial/start', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ itemId }), retries: 0,
  }),
  completeTrial: (token) => apiRequest('/api/rewards/trial/complete', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ token }), retries: 0,
  }),
  abandonTrial: (token) => apiRequest('/api/rewards/trial/abandon', {
    method: 'POST', headers: authHeader(), body: JSON.stringify({ token }), retries: 0,
  }),
};

/*
 * The portal's news and poll (PortalController on the server). Read without an account; the poll
 * also says, with one, which option this account voted for. Few retries: the portal never waits on a
 * sleeping server, its section just stays hidden until the answer comes.
 */
const quick = { timeout: 12000, retries: 1, retryDelay: 3000 };
const optionalAuth = () => (authAPI.isAuthenticated() ? authHeader() : {});
export const portalAPI = {
  news: () => apiRequest('/api/portal/news', quick),
  // A session that ended (401) still reads the poll, as a visitor
  poll: () => apiRequest('/api/portal/poll', { ...quick, headers: optionalAuth() })
    .catch(error => (error.status === 401 ? apiRequest('/api/portal/poll', quick) : Promise.reject(error))),
  vote: (pollId, optionId) => apiRequest(`/api/portal/poll/${encodeURIComponent(pollId)}/vote`, {
    method: 'PUT', headers: authHeader(), body: JSON.stringify({ optionId }), retries: 0,
  }),
};

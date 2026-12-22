import React, { useState, useEffect, useContext, useRef } from 'react';
import { GameContext } from '../context/GameContext';
import { useLanguage } from '../context/LanguageContext';
import { useWebSocketContext } from '../context/WebSocketContext';
import { friendsAPI, gameAPI, moderationAPI } from '../utils/api';
import ReportDialog from '../components/ReportDialog';
import AdBanner from '../components/AdBanner';
import { openMatch } from '../utils/onlineMatch';
import ErrorNote from '../components/ErrorNote';
import Icon from '../components/icons';
import { sfx } from '../utils/sfx';

/** The server finds nobody with fewer characters (FriendService.MIN_QUERY). */
const MIN_SEARCH = 3;

const FriendsPage = ({ onBack }) => {
  const { dispatch } = useContext(GameContext);
  const { t, serverMessage } = useLanguage();
  const { lastMessage } = useWebSocketContext() || {};

  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [gameInvites, setGameInvites] = useState([]);
  const [activeGames, setActiveGames] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const lastSearch = useRef(''); // an older answer arriving late does not replace a newer one
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reporting, setReporting] = useState(null); // the name being reported

  useEffect(() => {
    loadAll();
  }, []);

  // An invite that was already there when the page opened rings too, but each one only once
  const invitesHeard = useRef(0);
  useEffect(() => {
    if (gameInvites.length > invitesHeard.current) sfx.play('invite');
    invitesHeard.current = gameInvites.length;
  }, [gameInvites]);

  // React to real-time WebSocket notifications — no polling needed
  useEffect(() => {
    if (!lastMessage) return;
    const { type, payload } = lastMessage;

    if (type === 'FRIEND_REQUEST') {
      loadPendingRequests();
    } else if (type === 'FRIEND_ACCEPTED') {
      loadFriends();
    } else if (type === 'PRESENCE_UPDATE') {
      setFriends(prev => prev.map(f =>
        f.id === payload.userId ? { ...f, online: payload.online } : f
      ));
    } else if (type === 'GAME_INVITE') {
      loadGameInvites();
    } else if (type === 'GAME_ACCEPTED') {
      transitionToGame(payload.gameId);
    }
  }, [lastMessage]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [friendsData, pendingData, sentData, invitesData, activeData] = await Promise.all([
        friendsAPI.getFriends(),
        friendsAPI.getPendingRequests(),
        friendsAPI.getSentRequests(),
        gameAPI.getPendingInvites(),
        gameAPI.getActiveGames(),
      ]);
      setFriends(friendsData);
      setPendingRequests(pendingData);
      setSentRequests(sentData);
      setGameInvites(invitesData);
      setActiveGames(activeData);
    } catch {
      setError(t('friends.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const loadFriends = async () => {
    try { setFriends(await friendsAPI.getFriends()); } catch {}
  };

  const loadPendingRequests = async () => {
    try { setPendingRequests(await friendsAPI.getPendingRequests()); } catch {}
  };

  const loadGameInvites = async () => {
    try { setGameInvites(await gameAPI.getPendingInvites()); } catch {}
  };

  const transitionToGame = async (gameId) => {
    try {
      const match = openMatch(await gameAPI.getGame(gameId));
      sfx.play('matched');
      dispatch(match);
    } catch {}
  };

  const handleSearch = async (query) => {
    const text = query.trim();
    lastSearch.current = text;
    if (text.length < MIN_SEARCH) { setSearchResults([]); return; }
    try {
      const found = await friendsAPI.searchUsers(text);
      if (lastSearch.current === text) setSearchResults(found);
    } catch {}
  };

  const handleSendRequest = async (userId) => {
    try {
      await friendsAPI.sendFriendRequest(userId);
      setSuccess(t('friends.requestSent'));
      setSearchResults([]);
      setSearchQuery('');
      setSentRequests(await friendsAPI.getSentRequests());
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await friendsAPI.acceptFriendRequest(requestId);
      setSuccess(t('friends.requestAccepted'));
      await loadAll();
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await friendsAPI.rejectFriendRequest(requestId);
      setSuccess(t('friends.requestRejected'));
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleRemoveFriend = async (friendId) => {
    try {
      await friendsAPI.removeFriend(friendId);
      setSuccess(t('friends.removed'));
      setFriends(prev => prev.filter(f => f.id !== friendId));
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleInviteFriend = async (friendId) => {
    try {
      await gameAPI.inviteFriend(friendId);
      setSuccess(t('friends.inviteSent'));
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleAcceptGameInvite = async (gameId) => {
    try {
      await gameAPI.acceptInvite(gameId);
      setSuccess(t('friends.inviteAccepted'));
      await transitionToGame(gameId);
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleDeclineGameInvite = async (gameId) => {
    try {
      await gameAPI.declineInvite(gameId);
      setSuccess(t('friends.inviteDeclined'));
      setGameInvites(prev => prev.filter(i => i.id !== gameId));
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const handleSurrender = async (gameId) => {
    if (!window.confirm(t('online.confirmSurrender'))) return;
    try {
      await gameAPI.surrender(gameId);
      setActiveGames(prev => prev.filter(g => g.id !== gameId));
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const opponentOf = (game) =>
    game.player1Id === Number(localStorage.getItem('userId')) ? game.player2Username : game.player1Username;

  const clearMessages = () => { setError(''); setSuccess(''); };

  const handleBlock = async (username) => {
    if (!window.confirm(t('moderation.confirmBlock', { name: username }))) return;
    try {
      await moderationAPI.block(username);
      setSuccess(t('moderation.blocked', { name: username }));
      loadAll();
    } catch (err) {
      setError(serverMessage(err));
    }
  };

  const btn = (label, onClick, look = '') => (
    <button className={`btn btn-small ${look}`} onClick={onClick}>{label}</button>
  );
  const dismiss = (
    <button className="btn btn-tool" aria-label={t('gameUI.close')} data-sfx="back" onClick={clearMessages}><Icon name="close" /></button>
  );

  return (
    <div className="friends-page-container">
      <div className="friends-page-content panel">
        <div className="friends-header">
          <h1>{t('friends.title')}</h1>
          <button className="btn btn-small" data-sfx="back" onClick={onBack}><Icon name="back" /> {t('common.back')}</button>
        </div>

        <ErrorNote action={dismiss}>{error}</ErrorNote>
        {success && <div className="note" role="status"><span>{success}</span>{dismiss}</div>}

        <section className="friends-section">
          <h3>{t('friends.search')}</h3>
          <input
            type="text"
            placeholder={t('friends.searchPlaceholder')}
            aria-label={t('usernameLabel')}
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); handleSearch(e.target.value); }}
          />
          {searchQuery.trim() && searchQuery.trim().length < MIN_SEARCH && (
            <small className="form-hint">{t('friends.searchMin')}</small>
          )}
          {searchResults.map(user => (
            <div key={user.id} className="record">
              <span className="friend-name">{user.username}</span>
              {btn(t('friends.sendRequest'), () => handleSendRequest(user.id))}
            </div>
          ))}
        </section>

        {pendingRequests.length > 0 && (
          <section className="friends-section">
            <h3>{t('friends.pending')} ({pendingRequests.length})</h3>
            <div className="panel-flat">
              {pendingRequests.map(req => (
                <div key={req.id} className="record">
                  <span className="friend-name">{req.sender.username}</span>
                  <div className="record-actions">
                    {btn(t('friends.accept'), () => handleAcceptRequest(req.id))}
                    {btn(t('friends.reject'), () => handleRejectRequest(req.id), 'btn-danger')}
                    {btn(t('moderation.block'), () => handleBlock(req.sender.username))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {gameInvites.length > 0 && (
          <section className="friends-section">
            <h3>{t('friends.invites')} ({gameInvites.length})</h3>
            <div className="panel-flat">
              {gameInvites.map(invite => (
                <div key={invite.id} className="record">
                  <span>{t('friends.inviteFrom')} <span className="friend-name">{invite.player1Username || t('gameUI.player')}</span></span>
                  <div className="record-actions">
                    {btn(t('friends.accept'), () => handleAcceptGameInvite(invite.id))}
                    {btn(t('friends.reject'), () => handleDeclineGameInvite(invite.id), 'btn-danger')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Matches in progress: the way back after closing or reloading the page */}
        {activeGames.length > 0 && (
          <section className="friends-section">
            <h3>{t('friends.active')} ({activeGames.length})</h3>
            <div className="panel-flat">
              {activeGames.map(game => (
                <div key={game.id} className="record">
                  <span>{t('friends.against')} <span className="friend-name">{opponentOf(game)}</span></span>
                  <div className="record-actions">
                    {btn(t('friends.resume'), () => transitionToGame(game.id))}
                    {btn(t('gameUI.surrender'), () => handleSurrender(game.id), 'btn-danger')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="friends-section">
          <h3>{t('friends.list')} ({friends.length})</h3>
          <div className="panel-flat">
            {loading ? <p className="empty">{t('common.loading')}</p>
              : friends.length === 0 ? <p className="empty">{t('friends.none')}</p>
                : friends.map(friend => (
                  <div key={friend.id} className="record">
                    <span>
                      <span className="friend-name">{friend.username}</span>
                      <span className={`friend-status ${friend.online ? 'online' : ''}`}>
                        <Icon name={friend.online ? 'flame' : 'moon'} /> {t(friend.online ? 'friends.online' : 'friends.offline')}
                      </span>
                    </span>
                    <div className="record-actions">
                      {btn(t('friends.invite'), () => handleInviteFriend(friend.id))}
                      {btn(t('friends.remove'), () => handleRemoveFriend(friend.id), 'btn-danger')}
                      {btn(t('moderation.report'), () => setReporting(friend.username))}
                      {btn(t('moderation.block'), () => handleBlock(friend.username))}
                    </div>
                  </div>
                ))}
          </div>
        </section>
      </div>
      {reporting && (
        <ReportDialog username={reporting} onClose={(sent) => { setReporting(null); if (sent) setSuccess(t('moderation.sent')); }} />
      )}
      <AdBanner placement="lobby" />
    </div>
  );
};

export default FriendsPage;

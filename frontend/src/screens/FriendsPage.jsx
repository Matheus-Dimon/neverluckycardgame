import React, { useState, useEffect, useContext, useRef } from 'react';
import { GameContext } from '../context/GameContext';
import { useWebSocketContext } from '../context/WebSocketContext';
import { friendsAPI, gameAPI } from '../utils/api';
import { openMatch } from '../utils/onlineMatch';
import ErrorNote from '../components/ErrorNote';
import Icon from '../components/icons';
import { sfx } from '../utils/sfx';

const FriendsPage = ({ onBack }) => {
  const { dispatch } = useContext(GameContext);
  const { lastMessage } = useWebSocketContext() || {};

  const [friends, setFriends] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [gameInvites, setGameInvites] = useState([]);
  const [activeGames, setActiveGames] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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
      setError('Failed to load friends data');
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
    if (!query.trim()) { setSearchResults([]); return; }
    try {
      setSearchResults(await friendsAPI.searchUsers(query));
    } catch {}
  };

  const handleSendRequest = async (userId) => {
    try {
      await friendsAPI.sendFriendRequest(userId);
      setSuccess('Friend request sent!');
      setSearchResults([]);
      setSearchQuery('');
      setSentRequests(await friendsAPI.getSentRequests());
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAcceptRequest = async (requestId) => {
    try {
      await friendsAPI.acceptFriendRequest(requestId);
      setSuccess('Friend request accepted!');
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRejectRequest = async (requestId) => {
    try {
      await friendsAPI.rejectFriendRequest(requestId);
      setSuccess('Friend request rejected.');
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveFriend = async (friendId) => {
    try {
      await friendsAPI.removeFriend(friendId);
      setSuccess('Friend removed.');
      setFriends(prev => prev.filter(f => f.id !== friendId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInviteFriend = async (friendId) => {
    try {
      await gameAPI.inviteFriend(friendId);
      setSuccess('Game invitation sent!');
    } catch (err) {
      setError('Failed to send invite: ' + err.message);
    }
  };

  const handleAcceptGameInvite = async (gameId) => {
    try {
      await gameAPI.acceptInvite(gameId);
      setSuccess('Invite accepted! Loading game...');
      await transitionToGame(gameId);
    } catch (err) {
      setError('Failed to accept invite: ' + err.message);
    }
  };

  const handleDeclineGameInvite = async (gameId) => {
    try {
      await gameAPI.declineInvite(gameId);
      setSuccess('Invite declined.');
      setGameInvites(prev => prev.filter(i => i.id !== gameId));
    } catch (err) {
      setError('Failed to decline invite: ' + err.message);
    }
  };

  const handleSurrender = async (gameId) => {
    if (!window.confirm('Desistir da partida? A vitória será do outro jogador.')) return;
    try {
      await gameAPI.surrender(gameId);
      setActiveGames(prev => prev.filter(g => g.id !== gameId));
    } catch (err) {
      setError(err.message);
    }
  };

  const opponentOf = (game) =>
    game.player1Id === Number(localStorage.getItem('userId')) ? game.player2Username : game.player1Username;

  const clearMessages = () => { setError(''); setSuccess(''); };

  const btn = (label, onClick, look = '') => (
    <button className={`btn btn-small ${look}`} onClick={onClick}>{label}</button>
  );
  const dismiss = (
    <button className="btn btn-tool" aria-label="Fechar" data-sfx="back" onClick={clearMessages}><Icon name="close" /></button>
  );

  return (
    <div className="friends-page-container">
      <div className="friends-page-content panel">
        <div className="friends-header">
          <h1>Amigos</h1>
          <button className="btn btn-small" data-sfx="back" onClick={onBack}><Icon name="back" /> Voltar</button>
        </div>

        <ErrorNote action={dismiss}>{error}</ErrorNote>
        {success && <div className="note" role="status"><span>{success}</span>{dismiss}</div>}

        <section className="friends-section">
          <h3>Buscar Usuários</h3>
          <input
            type="text"
            placeholder="Digite o nome de usuário..."
            aria-label="Nome de usuário"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); handleSearch(e.target.value); }}
          />
          {searchResults.map(user => (
            <div key={user.id} className="record">
              <span className="friend-name">{user.username}</span>
              {btn('Enviar Solicitação', () => handleSendRequest(user.id))}
            </div>
          ))}
        </section>

        {pendingRequests.length > 0 && (
          <section className="friends-section">
            <h3>Solicitações Pendentes ({pendingRequests.length})</h3>
            <div className="panel-flat">
              {pendingRequests.map(req => (
                <div key={req.id} className="record">
                  <span className="friend-name">{req.sender.username}</span>
                  <div className="record-actions">
                    {btn('Aceitar', () => handleAcceptRequest(req.id))}
                    {btn('Rejeitar', () => handleRejectRequest(req.id), 'btn-danger')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {gameInvites.length > 0 && (
          <section className="friends-section">
            <h3>Convites para Jogar ({gameInvites.length})</h3>
            <div className="panel-flat">
              {gameInvites.map(invite => (
                <div key={invite.id} className="record">
                  <span>Convite de <span className="friend-name">{invite.player1Username || 'Jogador'}</span></span>
                  <div className="record-actions">
                    {btn('Aceitar', () => handleAcceptGameInvite(invite.id))}
                    {btn('Rejeitar', () => handleDeclineGameInvite(invite.id), 'btn-danger')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Matches in progress: the way back after closing or reloading the page */}
        {activeGames.length > 0 && (
          <section className="friends-section">
            <h3>Partidas em Andamento ({activeGames.length})</h3>
            <div className="panel-flat">
              {activeGames.map(game => (
                <div key={game.id} className="record">
                  <span>Contra <span className="friend-name">{opponentOf(game)}</span></span>
                  <div className="record-actions">
                    {btn('Continuar', () => transitionToGame(game.id))}
                    {btn('Desistir', () => handleSurrender(game.id), 'btn-danger')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="friends-section">
          <h3>Lista de Amigos ({friends.length})</h3>
          <div className="panel-flat">
            {loading ? <p className="empty">Carregando...</p>
              : friends.length === 0 ? <p className="empty">Nenhum amigo adicionado ainda.</p>
                : friends.map(friend => (
                  <div key={friend.id} className="record">
                    <span>
                      <span className="friend-name">{friend.username}</span>
                      <span className={`friend-status ${friend.online ? 'online' : ''}`}>
                        <Icon name={friend.online ? 'flame' : 'moon'} /> {friend.online ? 'Online' : 'Offline'}
                      </span>
                    </span>
                    <div className="record-actions">
                      {btn('Convidar para Jogar', () => handleInviteFriend(friend.id))}
                      {btn('Remover', () => handleRemoveFriend(friend.id), 'btn-danger')}
                    </div>
                  </div>
                ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default FriendsPage;

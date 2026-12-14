import React, { useState, useEffect, useContext } from 'react';
import { GameContext } from '../context/GameContext';
import { useWebSocketContext } from '../context/WebSocketContext';
import { friendsAPI, gameAPI } from '../utils/api';
import '../styles/styles.css';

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
      const game = await gameAPI.getGame(gameId);
      const userId = Number(localStorage.getItem('userId'));
      const playerKey = game.player2Id === userId ? 'player2' : 'player1';
      dispatch({ type: 'LOAD_MULTIPLAYER_GAME', payload: { gameData: game, playerKey } });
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

  const btn = (label, onClick, color) => (
    <button onClick={onClick} style={{
      padding: '6px 12px', background: color, color: 'white',
      border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '14px',
    }}>{label}</button>
  );

  return (
    <div className="friends-page-container">
      <div className="friends-page-content">
        <div className="friends-header">
          <h1>Amigos</h1>
          <button className="back-button" onClick={onBack} style={{
            padding: '10px 20px', background: 'rgba(0,0,0,0.7)', color: 'white',
            border: '2px solid #f5c06b', borderRadius: '8px', cursor: 'pointer', fontSize: '16px',
          }}>← Voltar</button>
        </div>

        {error && (
          <div style={{ background: '#ffebee', color: '#c62828', padding: '10px', borderRadius: '4px', marginBottom: '20px' }}>
            {error}
            <button onClick={clearMessages} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
          </div>
        )}

        {success && (
          <div style={{ background: '#e8f5e8', color: '#2e7d32', padding: '10px', borderRadius: '4px', marginBottom: '20px' }}>
            {success}
            <button onClick={clearMessages} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer' }}>×</button>
          </div>
        )}

        {/* Search */}
        <div className="add-friend-section">
          <h3>Buscar Usuários</h3>
          <input
            type="text"
            placeholder="Digite o nome de usuário..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); handleSearch(e.target.value); }}
            style={{ padding: '10px', fontSize: '16px', borderRadius: '4px', border: '2px solid #f5c06b', background: 'rgba(255,255,255,0.9)', width: '100%' }}
          />
          {searchResults.length > 0 && (
            <div style={{ marginTop: '10px' }}>
              {searchResults.map(user => (
                <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px', background: 'rgba(255,255,255,0.9)', borderRadius: '4px', marginBottom: '5px' }}>
                  <span>{user.username}</span>
                  {btn('Enviar Solicitação', () => handleSendRequest(user.id), '#8b5a2b')}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending friend requests */}
        {pendingRequests.length > 0 && (
          <div className="pending-requests">
            <h3>Solicitações Pendentes ({pendingRequests.length})</h3>
            {pendingRequests.map(req => (
              <div key={req.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'rgba(255,255,255,0.9)', borderRadius: '4px', marginBottom: '8px' }}>
                <span>{req.sender.username}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {btn('Aceitar', () => handleAcceptRequest(req.id), '#4CAF50')}
                  {btn('Rejeitar', () => handleRejectRequest(req.id), '#f44336')}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Game invites */}
        {gameInvites.length > 0 && (
          <div className="game-invites">
            <h3>Convites para Jogar ({gameInvites.length})</h3>
            {gameInvites.map(invite => (
              <div key={invite.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'rgba(255,255,255,0.9)', borderRadius: '4px', marginBottom: '8px' }}>
                <span>Convite de {invite.player1Username || 'Jogador'}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {btn('Aceitar', () => handleAcceptGameInvite(invite.id), '#4CAF50')}
                  {btn('Rejeitar', () => handleDeclineGameInvite(invite.id), '#f44336')}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Matches in progress: the way back after closing or reloading the page */}
        {activeGames.length > 0 && (
          <div className="active-games">
            <h3>Partidas em Andamento ({activeGames.length})</h3>
            {activeGames.map(game => (
              <div key={game.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: 'rgba(255,255,255,0.9)', borderRadius: '4px', marginBottom: '8px' }}>
                <span>Contra {opponentOf(game)}</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {btn('Continuar', () => transitionToGame(game.id), '#4CAF50')}
                  {btn('Desistir', () => handleSurrender(game.id), '#f44336')}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Friends list */}
        <div className="friends-list">
          <h3>Lista de Amigos ({friends.length})</h3>
          {loading ? (
            <p style={{ textAlign: 'center', color: '#666' }}>Carregando...</p>
          ) : friends.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#666', fontStyle: 'italic' }}>Nenhum amigo adicionado ainda.</p>
          ) : (
            <div className="friends-grid">
              {friends.map(friend => (
                <div key={friend.id} className="friend-card">
                  <div className="friend-info">
                    <div className="friend-name">{friend.username}</div>
                    <div className="friend-status" style={{ color: friend.online ? '#4CAF50' : '#757575', fontSize: '14px', fontWeight: 'bold' }}>
                      ● {friend.online ? 'Online' : 'Offline'}
                    </div>
                  </div>
                  <div className="friend-actions" style={{ display: 'flex', gap: '8px' }}>
                    {btn('Convidar para Jogar', () => handleInviteFriend(friend.id), '#2196F3')}
                    {btn('Remover', () => handleRemoveFriend(friend.id), '#f44336')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FriendsPage;

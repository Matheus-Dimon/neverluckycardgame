package com.neverlucky.login.dto;

import com.neverlucky.login.model.Game;

/** Who is in a game and whose turn it is: enough to authorize a request without loading the match. */
public record GameSeats(Long player1Id, Long player2Id, Game.Turn turn) {

    /** "player1", "player2", or null for somebody who is not in the game. */
    public String playerKeyOf(Long userId) {
        if (userId.equals(player1Id)) return "player1";
        if (userId.equals(player2Id)) return "player2";
        return null;
    }

    public boolean isTurnOf(String playerKey) {
        return turn != null && turn.name().equalsIgnoreCase(playerKey);
    }
}

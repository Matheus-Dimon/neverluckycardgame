package com.neverlucky.login.dto;

import lombok.Data;
import java.util.List;
import com.neverlucky.login.model.Game;

@Data
public class GameDTO {
    private Long id;
    private Game.GamePhase gamePhase;
    private Game.Turn turn;
    private Game.Turn firstTurn;      // who made the first move of the match
    private Integer turnCount;
    private Integer revision;         // newer states have a higher one
    private GameActionDTO lastAction; // the move that led here; absent when just reading the game
    
    // Helper method to get current player key based on turn
    public String getCurrentPlayerKey() {
        if (turn == null) return null;
        return turn.name().toLowerCase();
    }
    private Boolean gameOver;
    private String winner;
    private Boolean ranked;
    private Integer player1RankChange; // known when a ranked match is over
    private Integer player2RankChange;
    // The turn's time: when it ends, by the server's clock, which is also sent so that a screen
    // with its clock wrong still counts it right. In a ranked match the same pair counts the time to
    // choose a deck; otherwise turnEndsAt is null outside the match itself.
    private Long turnEndsAt;
    private Long serverTime;
    private Integer turnSeconds;

    private Long player1Id;
    private Long player2Id;
    private String player1Username;
    private String player2Username;
    private Long invitedUserId;
    private String invitedUsername;

    private PlayerStateDTO player1State;
    private PlayerStateDTO player2State;

    // Selection data for setup phases
    private List<String> selectedPassiveSkills;
    private List<String> selectedDeckCards;
    private List<String> selectedHeroPowers;

    // Targeting state
    private TargetingDTO targeting;
    private String selectedCardId;

    // Animation state
    private AnimationDTO animation;
    private Boolean isAITurnProcessing;
    private Boolean soundEnabled;

    // Player completion status for setup phases
    private Boolean player1PassiveSkillsComplete;
    private Boolean player2PassiveSkillsComplete;
    private Boolean player1DeckComplete;
    private Boolean player2DeckComplete;
    private Boolean player1HeroPowersComplete;
    private Boolean player2HeroPowersComplete;
}

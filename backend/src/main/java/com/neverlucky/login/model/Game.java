package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Data
@Table(name = "games")
public class Game {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "player1_id")
    private User player1;

    @ManyToOne
    @JoinColumn(name = "player2_id")
    private User player2;

    @ManyToOne
    @JoinColumn(name = "invited_user_id")
    private User invitedUser;

    @Enumerated(EnumType.STRING)
    private GameStatus status;

    @Enumerated(EnumType.STRING)
    private GamePhase gamePhase;

    @Enumerated(EnumType.STRING)
    private Turn turn;

    // Who made the first move; decided when the match starts.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Turn firstTurn = Turn.PLAYER1;

    private Integer turnCount;

    // Grows with every change, so a client can tell a newer state from an older one.
    @Column(nullable = false)
    private Integer revision = 0;

    private Boolean gameOver;

    // Made by the ranked queue: the result gives and takes points.
    @Column(nullable = false)
    private Boolean ranked = false;

    // Points won or lost by each player, once a ranked match is over.
    @Column(name = "player1_rank_change")
    private Integer player1RankChange;
    @Column(name = "player2_rank_change")
    private Integer player2RankChange;

    private String winner;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "player1_state_id")
    private PlayerState player1State;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "player2_state_id")
    private PlayerState player2State;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // When the current turn started: it lasts GameService.TURN_TIME. Before the match, in a ranked one,
    // since when the decks are being chosen (GameService.DECK_CHOICE_TIME); otherwise null.
    private Instant turnStartedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public enum GameStatus {
        PENDING, ACCEPTED, DECLINED, ACTIVE, FINISHED
    }

    public enum GamePhase {
        START_MENU, PASSIVE_SKILLS, SETUP, HERO_POWER_OPTIONS, TURN_CHOICE, PLAYING
    }

    public enum Turn {
        PLAYER1, PLAYER2
    }
}

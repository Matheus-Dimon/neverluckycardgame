package com.neverlucky.login.dto;

/**
 * The move that produced a game state, so that both screens can show what happened.
 * It is not stored: it only travels with the state it produced.
 *
 * @param player       who made the move: "player1" or "player2"
 * @param cardId       uniqueId of the card played, attacking or healing
 * @param targetIsHero   the enemy hero for damage, the player's own hero for healing
 * @param secondTargetId another unit hit by the same move, when it has two targets; with
 *                       targetIsHero and a targetId, the two targets are that unit and the hero
 * @param amount         damage or healing to each target
 */
public record GameActionDTO(Type type, String player, String cardId, String powerId,
                            String targetId, Boolean targetIsHero, String secondTargetId, Integer amount) {

    public enum Type { PLAY_CARD, ATTACK, HEAL, HERO_POWER, END_TURN, SURRENDER }

    public static GameActionDTO of(Type type, String player) {
        return new GameActionDTO(type, player, null, null, null, null, null, null);
    }
}

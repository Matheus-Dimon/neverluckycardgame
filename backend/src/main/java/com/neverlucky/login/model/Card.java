package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;
import java.util.List;

@Entity
@Data
@Table(name = "cards")
public class Card {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Template ID (e.g. "p1_001") — NOT unique; multiple copies of the same
    // card can exist in different decks / hands simultaneously.
    private String cardId;

    private String name;
    private Integer mana;
    private Integer attack;
    private Integer defense;
    private Integer healValue;
    private String image;
    private String rarity;

    @Enumerated(EnumType.STRING)
    private UnitType unitType;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "card_effects", joinColumns = @JoinColumn(name = "card_id"))
    @Column(name = "effect_id")
    private List<String> effects;

    // Per-game-instance state
    private String uniqueId;      // Unique within a game session
    private Boolean canAttack;
    private Boolean immuneFirstTurn;
    private Integer turnPlayed;
    private Integer currentTurn;

    // Game revision in which the card entered its current pile: keeps piles in order of arrival.
    @Column(nullable = false)
    private Integer zoneOrder = 0;

    /** SPELL: a card that does what it says and is gone, never on the field. */
    public enum UnitType { WARRIOR, ARCHER, CLERIC, SPELL }
    public enum Lane     { MELEE, RANGED }

    public Lane getLane() {
        return switch (unitType) {
            case WARRIOR -> Lane.MELEE;
            case ARCHER, CLERIC -> Lane.RANGED;
            case SPELL -> null;
        };
    }

    public boolean isSpell()      { return unitType == UnitType.SPELL; }
    /** Iced by a spell or a power: it does not act in its owner's next turn (MatchRules.endTurn). */
    public boolean isFrozen()     { return effects != null && effects.contains("FROZEN"); }
    /** Takes no damage until its owner's next turn (it can still be destroyed, and it still taunts). */
    public boolean isShielded()   { return effects != null && effects.contains("SHIELDED"); }

    public boolean hasTaunt()     { return effects != null && effects.contains("TAUNT"); }
    public boolean hasCharge()    { return effects != null && effects.contains("CHARGE"); }
    public boolean hasLifesteal() { return effects != null && effects.contains("LIFESTEAL"); }
    public boolean hasImmunity()  { return effects != null && effects.contains("SHIELD_FIRST_TURN"); }
}

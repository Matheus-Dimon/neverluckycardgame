package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;

/** The item in use in one slot of an account. */
@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Table(name = "user_equipped")
@IdClass(EquippedCosmetic.Key.class)
public class EquippedCosmetic {

    @Id
    private Long userId;

    @Id
    @Column(length = 30)
    private String slot;

    @Column(nullable = false, length = 60)
    private String itemId;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Key implements Serializable {
        private Long userId;
        private String slot;
    }
}

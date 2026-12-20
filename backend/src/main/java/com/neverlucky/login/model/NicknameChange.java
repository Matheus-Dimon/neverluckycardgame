package com.neverlucky.login.model;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;

/** Each time a player chose a nickname. The paid ones are what a bought change was spent on. */
@Entity
@Data
@Table(name = "nickname_changes")
public class NicknameChange {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(length = 20)
    private String oldName;

    @Column(nullable = false, length = 20)
    private String newName;

    /** False for the first one, which is free. */
    @Column(nullable = false)
    private boolean paid;

    @Column(nullable = false)
    private Instant createdAt;
}

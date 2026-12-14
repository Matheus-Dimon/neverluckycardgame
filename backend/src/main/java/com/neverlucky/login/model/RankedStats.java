package com.neverlucky.login.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Data;

/** A player's record in the ranked queue. */
@Entity
@Data
@Table(name = "ranked_stats")
public class RankedStats {

    @Id
    private Long userId;

    @Column(nullable = false)
    private Integer points = 0;

    @Column(nullable = false)
    private Integer wins = 0;

    @Column(nullable = false)
    private Integer losses = 0;
}

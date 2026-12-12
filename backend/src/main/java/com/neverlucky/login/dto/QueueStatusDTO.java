package com.neverlucky.login.dto;

import lombok.Data;

@Data
public class QueueStatusDTO {

    public enum State { WAITING, MATCHED, NOT_IN_QUEUE }

    private State state;
    private int   position;   // queue position (1-based) when WAITING
    private Long  gameId;     // set when MATCHED

    public static QueueStatusDTO waiting(int position) {
        QueueStatusDTO dto = new QueueStatusDTO();
        dto.state    = State.WAITING;
        dto.position = position;
        return dto;
    }

    public static QueueStatusDTO matched(Long gameId) {
        QueueStatusDTO dto = new QueueStatusDTO();
        dto.state  = State.MATCHED;
        dto.gameId = gameId;
        return dto;
    }

    public static QueueStatusDTO notInQueue() {
        QueueStatusDTO dto = new QueueStatusDTO();
        dto.state = State.NOT_IN_QUEUE;
        return dto;
    }
}

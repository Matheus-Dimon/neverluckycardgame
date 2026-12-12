package com.neverlucky.login.dto;

import com.neverlucky.login.model.FriendRequest;

public class FriendRequestDTO {
    private Long id;
    private UserDTO sender;
    private UserDTO receiver;
    private String status;

    public static FriendRequestDTO from(FriendRequest req) {
        FriendRequestDTO dto = new FriendRequestDTO();
        dto.id = req.getId();
        dto.sender = UserDTO.from(req.getSender());
        dto.receiver = UserDTO.from(req.getReceiver());
        dto.status = req.getStatus().name();
        return dto;
    }

    public Long getId() { return id; }
    public UserDTO getSender() { return sender; }
    public UserDTO getReceiver() { return receiver; }
    public String getStatus() { return status; }
}

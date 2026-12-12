package com.neverlucky.login.dto;

import com.neverlucky.login.model.User;

public class UserDTO {
    private Long id;
    private String username;
    private boolean online;

    public UserDTO() {}

    public UserDTO(Long id, String username, boolean online) {
        this.id = id;
        this.username = username;
        this.online = online;
    }

    public static UserDTO from(User user) {
        return new UserDTO(user.getId(), user.getUsername(), user.isOnline());
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public boolean isOnline() { return online; }
}

package com.neverlucky.login.dto;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class SetupRequest {

    @NotEmpty(message = "Selection cannot be empty")
    private List<String> selection;

    public List<String> getSelection() { return selection; }
    public void setSelection(List<String> selection) { this.selection = selection; }

    // Alias getters used by different setup phases
    public List<String> getPassiveSkills() { return selection; }
    public List<String> getDeckCards()     { return selection; }
    public List<String> getHeroPowers()    { return selection; }
}

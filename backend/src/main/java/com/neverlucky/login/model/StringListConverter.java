package com.neverlucky.login.model;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.util.ArrayList;
import java.util.List;

/** Stores a short list of ids in one column, keeping its order. Ids never contain commas. */
@Converter
public class StringListConverter implements AttributeConverter<List<String>, String> {

    @Override
    public String convertToDatabaseColumn(List<String> ids) {
        return ids == null ? "" : String.join(",", ids);
    }

    @Override
    public List<String> convertToEntityAttribute(String column) {
        return column == null || column.isEmpty()
                ? new ArrayList<>()
                : new ArrayList<>(List.of(column.split(",")));
    }
}

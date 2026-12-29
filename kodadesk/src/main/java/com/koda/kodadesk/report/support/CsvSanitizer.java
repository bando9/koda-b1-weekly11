package com.koda.kodadesk.report.support;

/**
 * Neutralises CSV/formula injection: spreadsheet apps evaluate cells that start
 * with =, +, -, @, TAB or CR as formulas. Such cells are prefixed with a single
 * quote so they are rendered as plain text. Quoting/escaping of delimiters is
 * left to Apache Commons CSV.
 */
public final class CsvSanitizer {

    private CsvSanitizer() {
    }

    public static String sanitize(String value) {
        if (value == null || value.isEmpty()) {
            return value;
        }
        char first = value.charAt(0);
        if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
            return "'" + value;
        }
        return value;
    }
}

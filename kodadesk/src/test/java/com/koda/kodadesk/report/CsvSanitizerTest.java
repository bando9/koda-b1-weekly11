package com.koda.kodadesk.report;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.koda.kodadesk.report.support.CsvSanitizer;

class CsvSanitizerTest {

    @ParameterizedTest
    @ValueSource(strings = { "=SUM(A1:A2)", "+1+1", "-2+3", "@cmd", "\tTAB", "\rCR",
            "=HYPERLINK(\"http://evil\",\"x\")" })
    void formulaPrefixes_shouldBeNeutralised(String input) {
        assertThat(CsvSanitizer.sanitize(input)).isEqualTo("'" + input);
    }

    @ParameterizedTest
    @ValueSource(strings = { "Laptop rusak", "TKT-20261229-ABC123", "2026-12-29T09:00:00+07:00", "a=b", "" })
    void safeValues_shouldBeUnchanged(String input) {
        assertThat(CsvSanitizer.sanitize(input)).isEqualTo(input);
    }

    @Test
    void null_shouldStayNull() {
        assertThat(CsvSanitizer.sanitize(null)).isNull();
    }
}

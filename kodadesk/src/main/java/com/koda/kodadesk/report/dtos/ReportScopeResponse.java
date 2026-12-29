package com.koda.kodadesk.report.dtos;

import java.util.List;

/** Support teams the current user may report on; drives the Reports page team filter. */
public record ReportScopeResponse(
        boolean allTeams,
        List<TeamOption> teams) {

    public record TeamOption(Long id, String code, String name) {
    }
}

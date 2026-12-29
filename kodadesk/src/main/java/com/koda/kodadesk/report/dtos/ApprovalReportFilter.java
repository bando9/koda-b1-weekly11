package com.koda.kodadesk.report.dtos;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;

import com.koda.kodadesk.ticket.approval.models.ApprovalStatus;

public record ApprovalReportFilter(
        ApprovalStatus status,
        Long supportTeamId,
        Long categoryId,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
}

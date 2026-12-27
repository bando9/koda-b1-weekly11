package com.koda.kodadesk.ticket.approval.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.koda.kodadesk.ticket.approval.dtos.RejectApprovalRequest;
import com.koda.kodadesk.ticket.approval.dtos.TicketApprovalResponse;
import com.koda.kodadesk.ticket.approval.services.TicketApprovalService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/tickets/{ticketId}/approval")
@RequiredArgsConstructor
@Validated
@Tag(name = "Ticket Approvals", description = "approval workflow for ticket requiring approval")
public class TicketApprovalController {
    private final TicketApprovalService service;

    @Operation(summary = "Get approval status for a ticket")
    @GetMapping
    public ResponseEntity<TicketApprovalResponse> findByTicketId(
            @PathVariable("ticketId") @Positive long ticketId) {
        return ResponseEntity.ok(service.findByTicketId(ticketId));
    }

    @Operation(summary = "Approve a pending ticket (SUPERVISOR/ADMIN)")
    @PostMapping("/approve")
    public ResponseEntity<TicketApprovalResponse> approve(
            @PathVariable("ticketId") @Positive long ticketId) {
        return ResponseEntity.ok(service.approve(ticketId));
    }

    @Operation(summary = "Reject a pending ticket with reason (SUPERVISOR/ADMIN)")
    @PostMapping("/reject")
    public ResponseEntity<TicketApprovalResponse> reject(
            @PathVariable("ticketId") @Positive long ticketId,
            @Valid @RequestBody RejectApprovalRequest request) {
        return ResponseEntity.ok(service.reject(ticketId, request));
    }
}

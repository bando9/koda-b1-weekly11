package com.koda.kodadesk.ticket.approval.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RejectApprovalRequest(
        @NotBlank(message = "Rejection reason is required") @Size(max = 500) String reason) {

}

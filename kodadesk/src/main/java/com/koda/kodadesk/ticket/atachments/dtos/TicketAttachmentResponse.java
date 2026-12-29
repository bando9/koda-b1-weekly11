package com.koda.kodadesk.ticket.atachments.dtos;

import java.time.Instant;

import com.koda.kodadesk.ticket.atachments.models.TicketAttachment;

public record TicketAttachmentResponse(
        Long id,
        Long ticketId,
        Long commentId,
        boolean internal,
        String originalFilename,
        String contentType,
        long fileSize,
        String uploadedBy,
        Instant createAt) {

    public static TicketAttachmentResponse from(TicketAttachment attachment) {
        return new TicketAttachmentResponse(
                attachment.getId(),
                attachment.getTicket().getId(),
                attachment.getComment() != null ? attachment.getComment().getId() : null,
                attachment.isInternalAttachment(),
                attachment.getOriginalFilename(),
                attachment.getContentType(),
                attachment.getFileSize(),
                attachment.getUploadedBy().getFullName(),
                attachment.getCreatedAt());
    }
}

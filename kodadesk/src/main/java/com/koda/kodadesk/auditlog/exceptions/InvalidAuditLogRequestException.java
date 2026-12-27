package com.koda.kodadesk.auditlog.exceptions;

public class InvalidAuditLogRequestException extends RuntimeException {
    public InvalidAuditLogRequestException(String message) {
        super(message);
    }
}

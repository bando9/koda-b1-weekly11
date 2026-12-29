package com.koda.kodadesk.exception;

import java.io.UncheckedIOException;
import java.net.URI;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import com.koda.kodadesk.category.exceptions.CategoryNotFoundException;
import com.koda.kodadesk.common.filter.CorrelationIdFilter;
import com.koda.kodadesk.storage.exceptions.AttachmentException;
import com.koda.kodadesk.ticket.exceptions.ConflictException;
import com.koda.kodadesk.ticket.exceptions.InvalidTicketRequestException;
import com.koda.kodadesk.ticket.exceptions.ResourceNotFoundException;
import com.koda.kodadesk.ticket.exceptions.TicketRuleViolationException;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;

@Order(Ordered.HIGHEST_PRECEDENCE)
@RestControllerAdvice
public class GlobalExceptionHandler {

        private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

        @ExceptionHandler(AttachmentException.class)
        public ResponseEntity<ProblemDetail> handleAttachment(
                        AttachmentException ex,
                        HttpServletRequest request) {
                return build(ex.getStatus(), "Attachment Error", ex.getMessage(), request);
        }

        @ExceptionHandler(MaxUploadSizeExceededException.class)
        public ResponseEntity<ProblemDetail> handleUploadSize(
                        MaxUploadSizeExceededException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.CONTENT_TOO_LARGE,
                                "Payload Too Large",
                                "Upload exceeds the allowed size",
                                request);
        }

        @ExceptionHandler(MissingServletRequestPartException.class)
        public ResponseEntity<ProblemDetail> handleMissingPart(
                        MissingServletRequestPartException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.BAD_REQUEST,
                                "Missing Part",
                                "Required multipart part is missing",
                                request);
        }

        @ExceptionHandler(UncheckedIOException.class)
        public ResponseEntity<ProblemDetail> handleStorageError(
                        UncheckedIOException ex,
                        HttpServletRequest request) {
                log.error("File processing I/O failure at {}", request.getRequestURI(), ex);
                return build(
                                HttpStatus.INTERNAL_SERVER_ERROR,
                                "File Processing Error",
                                "Unable to process file",
                                request);
        }

        @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
        public ResponseEntity<ProblemDetail> handleOptimisticLock(
                        ObjectOptimisticLockingFailureException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.CONFLICT,
                                "Conflict",
                                "Ticket has been modified by another user. Please refresh and try again.",
                                request);
        }

        @ExceptionHandler(DataIntegrityViolationException.class)
        public ResponseEntity<ProblemDetail> handleDataIntegrity(
                        DataIntegrityViolationException ex,
                        HttpServletRequest request) {
                log.warn("Data integrity violation at {}: {}", request.getRequestURI(), ex.getMessage());
                return build(
                                HttpStatus.CONFLICT,
                                "Data Conflict",
                                "Operation violates a database constraint (duplicate value or referenced record).",
                                request);
        }

        @ExceptionHandler({ ResourceNotFoundException.class, CategoryNotFoundException.class })
        public ResponseEntity<ProblemDetail> handleNotFound(
                        RuntimeException ex,
                        HttpServletRequest request) {
                return build(HttpStatus.NOT_FOUND, "Not Found", ex.getMessage(), request);
        }

        @ExceptionHandler(ConflictException.class)
        public ResponseEntity<ProblemDetail> handleConflict(
                        ConflictException ex,
                        HttpServletRequest request) {
                return build(HttpStatus.CONFLICT, "Conflict", ex.getMessage(), request);
        }

        @ExceptionHandler({ AccessDeniedException.class,
                        com.koda.kodadesk.ticket.exceptions.AccessDeniedException.class })
        public ResponseEntity<ProblemDetail> handleAccessDenied(
                        RuntimeException ex,
                        HttpServletRequest request) {
                ProblemDetail problem = ProblemDetail.forStatusAndDetail(
                                HttpStatus.FORBIDDEN,
                                ex.getMessage() != null ? ex.getMessage() : "Access denied.");
                problem.setTitle("Forbidden");
                problem.setInstance(URI.create(request.getRequestURI()));
                problem.setProperty("timestamp", Instant.now());
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(problem);
        }

        @ExceptionHandler({ BadCredentialsException.class, InsufficientAuthenticationException.class })
        public ResponseEntity<ProblemDetail> handleUnauthorized(
                        RuntimeException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.UNAUTHORIZED,
                                "Unauthorized",
                                ex.getMessage() != null ? ex.getMessage() : "Authentication is required.",
                                request);
        }

        @ExceptionHandler(TicketRuleViolationException.class)
        public ResponseEntity<ProblemDetail> handleBusinessRule(
                        TicketRuleViolationException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.UNPROCESSABLE_CONTENT,
                                "Business Rule Violation",
                                ex.getMessage(),
                                request);
        }

        @ExceptionHandler({
                        InvalidTicketRequestException.class,
                        IllegalArgumentException.class,
                        IllegalStateException.class
        })
        public ResponseEntity<ProblemDetail> handleBadRequest(
                        RuntimeException ex,
                        HttpServletRequest request) {
                return build(HttpStatus.BAD_REQUEST, "Bad Request", ex.getMessage(), request);
        }

        @ExceptionHandler(HttpMessageNotReadableException.class)
        public ResponseEntity<ProblemDetail> handleUnreadableMessage(
                        HttpMessageNotReadableException ex,
                        HttpServletRequest request) {
                return build(
                                HttpStatus.BAD_REQUEST,
                                "Bad Request",
                                "Malformed JSON request or invalid field value.",
                                request);
        }

        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ProblemDetail> handleValidation(
                        MethodArgumentNotValidException ex,
                        HttpServletRequest request) {
                Map<String, String> fieldErrors = new LinkedHashMap<>();
                for (FieldError error : ex.getBindingResult().getFieldErrors()) {
                        fieldErrors.put(error.getField(), error.getDefaultMessage());
                }

                ProblemDetail problem = createProblem(
                                HttpStatus.BAD_REQUEST,
                                "Validation Failed",
                                "One or more fields have invalid values.",
                                request);
                problem.setProperty("errors", fieldErrors);
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                                .body(problem);
        }

        @ExceptionHandler(ConstraintViolationException.class)
        public ResponseEntity<ProblemDetail> handleConstraintViolation(
                        ConstraintViolationException ex,
                        HttpServletRequest request) {
                Map<String, String> violations = new LinkedHashMap<>();
                ex.getConstraintViolations()
                                .forEach(v -> violations.put(v.getPropertyPath().toString(), v.getMessage()));

                ProblemDetail problem = createProblem(
                                HttpStatus.BAD_REQUEST,
                                "Constraint Violation",
                                "Invalid request parameter.",
                                request);
                problem.setProperty("errors", violations);
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                                .body(problem);
        }

        @ExceptionHandler(MethodArgumentTypeMismatchException.class)
        public ResponseEntity<ProblemDetail> handleTypeMismatch(
                        MethodArgumentTypeMismatchException ex,
                        HttpServletRequest request) {
                String message = String.format("Invalid value '%s' for parameter '%s'", ex.getValue(), ex.getName());
                return build(HttpStatus.BAD_REQUEST, "Invalid Parameter", message, request);
        }

        @ExceptionHandler(Exception.class)
        public ResponseEntity<ProblemDetail> handleUnexpected(
                        Exception ex,
                        HttpServletRequest request) {
                log.error("Unhandled exception at {}", request.getRequestURI(), ex);
                return build(
                                HttpStatus.INTERNAL_SERVER_ERROR,
                                "Internal Server Error",
                                "An unexpected error occurred.",
                                request);
        }

        // *Helper
        private ResponseEntity<ProblemDetail> build(
                        HttpStatus status,
                        String title,
                        String detail,
                        HttpServletRequest request) {
                return ResponseEntity.status(status)
                                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                                .body(createProblem(status, title, detail, request));
        }

        private ProblemDetail createProblem(
                        HttpStatus status,
                        String title,
                        String detail,
                        HttpServletRequest request) {
                ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
                problem.setTitle(title);
                problem.setInstance(URI.create(request.getRequestURI()));
                problem.setProperty("timestamp", Instant.now());

                String correlationId = MDC.get(CorrelationIdFilter.MDC_KEY);
                if (correlationId != null) {
                        problem.setProperty("correlationId", correlationId);
                }

                return problem;
        }

        @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
        public ResponseEntity<ProblemDetail> handleMethodNotSupported(
                        HttpRequestMethodNotSupportedException ex,
                        HttpServletRequest request) {
                ProblemDetail pd = ProblemDetail.forStatusAndDetail(
                                HttpStatus.METHOD_NOT_ALLOWED,
                                ex.getMessage());
                pd.setTitle("Method Not Allowed");
                pd.setInstance(URI.create(request.getRequestURI()));
                return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED).body(pd);
        }

}
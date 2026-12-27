package com.koda.kodadesk.auth.services;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.koda.kodadesk.auditlog.models.AuditAction;
import com.koda.kodadesk.auditlog.models.AuditEntityType;
import com.koda.kodadesk.auditlog.services.AuditLogService;
import com.koda.kodadesk.auth.dtos.LoginRequest;
import com.koda.kodadesk.auth.dtos.RegisterRequest;
import com.koda.kodadesk.auth.dtos.TokenResponse;
import com.koda.kodadesk.auth.dtos.UserResponse;
import com.koda.kodadesk.auth.security.KodaDeskPrincipal;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;
    private final AccountService accountService;
    private final AuthenticationManager manager;
    private final TokenService tokenService;

    public UserResponse register(RegisterRequest request) {
        String hash = passwordEncoder.encode(request.password());
        return accountService.createRequester(request, hash);
    }

    public TokenResponse login(LoginRequest request) {
        Authentication auth;

        try {
            UsernamePasswordAuthenticationToken attempt = UsernamePasswordAuthenticationToken
                    .unauthenticated(request.email(), request.password());
            auth = manager.authenticate(attempt);

        } catch (AuthenticationException ex) {
            auditLogService.recordIndependently(
                    null,
                    AuditAction.LOGIN_FAILED,
                    AuditEntityType.USER,
                    null);

            throw ex;
        }
        KodaDeskPrincipal principal = (KodaDeskPrincipal) auth.getPrincipal();

        auditLogService.record(
                principal.getUserId(),
                AuditAction.LOGIN_SUCCESS,
                AuditEntityType.USER,
                String.valueOf(principal.getUserId()));

        return tokenService.issue(principal);
    }
}

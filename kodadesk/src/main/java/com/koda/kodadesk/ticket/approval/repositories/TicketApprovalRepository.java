package com.koda.kodadesk.ticket.approval.repositories;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.koda.kodadesk.ticket.approval.models.TicketApproval;

import jakarta.persistence.LockModeType;

public interface TicketApprovalRepository extends JpaRepository<TicketApproval, Long> {

    Optional<TicketApproval> findByTicketId(long ticketId);

    boolean existsByTicketId(long ticketId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM TicketApproval a WHERE a.ticketId = :ticketId")
    Optional<TicketApproval> findByTicketIdForUpdate(@Param("ticketId") long ticketId);
}

alter table audit_logs
    add column correlation_id varchar(64);

create index idx_audit_logs_correlation_id
    on audit_logs (correlation_id);
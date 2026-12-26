package com.koda.kodadesk.notification.config;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.concurrent.ThreadPoolExecutor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;
import org.springframework.web.client.RestClient;

import com.koda.kodadesk.notification.exception.NotificationException;

import io.github.resilience4j.retry.Retry;
import io.github.resilience4j.retry.RetryConfig;

@Configuration(proxyBeanMethods = false)
@EnableAsync
public class NotificationConfiguration {
    @Bean
    RestClient notificationRestClient(
            RestClient.Builder builder,
            NotificationProperties p) {
        var jdk = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(p.connectionTimeoutMs()))
                .build();
        var factory = new JdkClientHttpRequestFactory(jdk);
        factory.setReadTimeout(p.readTimeoutMs());
        return builder.baseUrl(p.baseUrl())
                .requestFactory(factory)
                .build();
    }

    @Bean
    Retry notificationGetRetry() {
        var config = RetryConfig.custom()
                .maxAttempts(2)
                .waitDuration(Duration.ofMillis(150))
                .retryOnException(
                        ex -> ex instanceof NotificationException e && e.getStatus() == HttpStatus.SERVICE_UNAVAILABLE)
                .build();

        return Retry.of("notification-get", config);
    }

    @Bean(name = "notificationExecutor", defaultCandidate = false)
    ThreadPoolTaskExecutor notifExecutor() {
        var executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(5);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("notif-");
        executor.setRejectedExecutionHandler(
                new ThreadPoolExecutor.AbortPolicy());
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(15);
        executor.initialize();
        return executor;
    }
}

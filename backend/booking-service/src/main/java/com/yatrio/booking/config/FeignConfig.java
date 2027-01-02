package com.yatrio.booking.config;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignConfig {

    @Bean
    RequestInterceptor internalServiceKeyInterceptor(
        @Value("${yatrio.internal-key:}") String internalKey
    ) {
        return template -> {
            if (internalKey != null && !internalKey.isBlank()) {
                template.header("X-Internal-Service-Key", internalKey.trim());
            }
        };
    }
}

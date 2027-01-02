package com.yatrio.ai.client;

import com.yatrio.ai.dto.AiDtos.RideSummary;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "RIDE-SERVICE")
public interface RideSearchClient {

    @GetMapping("/api/rides")
    List<RideSummary> searchRides(
        @RequestParam(value = "from", required = false) String from,
        @RequestParam(value = "to", required = false) String to,
        @RequestParam(value = "date", required = false) String date,
        @RequestParam(value = "kind", required = false) String kind,
        @RequestParam(value = "countryCode", required = false) String countryCode,
        @RequestParam(value = "maxPrice", required = false) BigDecimal maxPrice
    );
}

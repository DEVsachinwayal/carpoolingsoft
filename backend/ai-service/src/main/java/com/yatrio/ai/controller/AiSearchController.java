package com.yatrio.ai.controller;

import com.yatrio.ai.dto.AiDtos.AiSearchRequest;
import com.yatrio.ai.dto.AiDtos.AiSearchResponse;
import com.yatrio.ai.dto.AiDtos.AiStatusResponse;
import com.yatrio.ai.service.AiSearchService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiSearchController {

    private final AiSearchService aiSearchService;

    public AiSearchController(AiSearchService aiSearchService) {
        this.aiSearchService = aiSearchService;
    }

    @GetMapping("/status")
    public AiStatusResponse status() {
        return aiSearchService.status();
    }

    @PostMapping("/search")
    public AiSearchResponse search(@Valid @RequestBody AiSearchRequest request) {
        return aiSearchService.search(request);
    }

    @PostMapping("/chat")
    public AiSearchResponse chat(@Valid @RequestBody AiSearchRequest request) {
        return aiSearchService.search(request);
    }
}

package com.yatrio.ai.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.yatrio.ai.client.RideSearchClient;
import com.yatrio.ai.dto.AiDtos.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AiSearchServiceTest {

    @Mock
    private RideSearchClient rideSearchClient;

    private AiSearchService aiSearchService;

    @BeforeEach
    void setUp() {
        aiSearchService = new AiSearchService(rideSearchClient, new ObjectMapper(), "", "gemini-2.0-flash");
    }

    @Test
    void statusReportsLocalParserWhenGeminiKeyMissing() {
        AiStatusResponse status = aiSearchService.status();
        assertFalse(status.aiConfigured());
        assertEquals("local_parser", status.mode());
    }

    @Test
    void parseLocallyExtractsRouteDateKindAndBudget() {
        ParsedQuery parsed = aiSearchService.parseLocally("Find a car ride from Pune to Mumbai tomorrow under Rs. 500");

        assertEquals("Pune", parsed.from());
        assertEquals("Mumbai", parsed.to());
        assertEquals(LocalDate.now().plusDays(1), parsed.date());
        assertEquals("carpool", parsed.kind());
        assertEquals(new BigDecimal("500"), parsed.maxPrice());
    }

    @Test
    void searchCallsRideServiceWithExtractedFilters() {
        when(rideSearchClient.searchRides("Pune", "Mumbai", LocalDate.now().plusDays(1).toString(), "carpool", "IN", new BigDecimal("500")))
            .thenReturn(List.of());

        AiSearchResponse response = aiSearchService.search(
            new AiSearchRequest("Find a car ride from Pune to Mumbai tomorrow under Rs. 500", "IN")
        );

        assertTrue(response.ok());
        assertFalse(response.aiConfigured());
        assertEquals("local_parser", response.mode());
        verify(rideSearchClient).searchRides("Pune", "Mumbai", LocalDate.now().plusDays(1).toString(), "carpool", "IN", new BigDecimal("500"));
    }
}

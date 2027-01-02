package com.yatrio.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.yatrio.ai.client.RideSearchClient;
import com.yatrio.ai.dto.AiDtos.*;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AiSearchService {

    private static final Logger log = LoggerFactory.getLogger(AiSearchService.class);
    private static final Pattern ROUTE_PATTERN = Pattern.compile(
        "\\bfrom\\s+([a-zA-Z\\s]{2,40}?)\\s+to\\s+([a-zA-Z\\s]{2,40}?)(?=\\s+(?:on|today|tomorrow|under|below|less|upto|up to|next|this|monday|tuesday|wednesday|thursday|friday|saturday|sunday|by|for|in|\\d|$)|[.,?!]|$)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PRICE_PATTERN = Pattern.compile(
        "(?:under|below|less than|upto|up to)\\s*(?:rs\\.?|inr|₹|usd|\\$|eur|€|gbp|£)?\\s*(\\d+(?:\\.\\d{1,2})?)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern ISO_DATE_PATTERN = Pattern.compile("(\\d{4}-\\d{2}-\\d{2})");

    private final RideSearchClient rideSearchClient;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public AiSearchService(
        RideSearchClient rideSearchClient,
        ObjectMapper objectMapper,
        @Value("${gemini.api-key:}") String geminiApiKey,
        @Value("${gemini.model:gemini-2.0-flash}") String geminiModel
    ) {
        this.rideSearchClient = rideSearchClient;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = geminiModel;
    }

    public boolean isAiConfigured() {
        return !geminiApiKey.isBlank();
    }

    public AiStatusResponse status() {
        if (isAiConfigured()) {
            return new AiStatusResponse(true, "gemini", "Gemini API key is configured for natural language ride extraction.");
        }
        return new AiStatusResponse(
            false,
            "local_parser",
            "GEMINI_API_KEY is not configured. Using the built-in local rule parser with live RIDE-SERVICE queries."
        );
    }

    public AiSearchResponse search(AiSearchRequest request) {
        String query = request.query().trim();
        String lower = query.toLowerCase();
        String countryCode = request.countryCode() == null || request.countryCode().isBlank()
            ? null : request.countryCode().trim().toUpperCase();

        if (lower.contains("safety") || lower.contains("safe") || lower.contains("trust")) {
            return new AiSearchResponse(
                true, isAiConfigured(), isAiConfigured() ? "gemini" : "local_parser",
                null, null, null, "all", null,
                "Check verification badges, choose public pickup points, share trip details with family, and never send unaccompanied parcels.",
                List.of()
            );
        }

        String mode = "local_parser";
        ParsedQuery parsed = null;
        if (isAiConfigured()) {
            parsed = tryGeminiParse(query);
            if (parsed != null) {
                mode = "gemini";
            }
        }
        if (parsed == null) {
            parsed = parseLocally(query);
        }

        if ((parsed.from() == null || parsed.from().isBlank()) && (parsed.to() == null || parsed.to().isBlank())) {
            return new AiSearchResponse(
                false, isAiConfigured(), mode,
                null, null, parsed.date(), parsed.kind(), parsed.maxPrice(),
                "I could not identify a route. Try: \"Find a car ride from Pune to Mumbai tomorrow under Rs. 500\".",
                List.of()
            );
        }

        List<RideSummary> rides = rideSearchClient.searchRides(
            parsed.from(),
            parsed.to(),
            parsed.date() == null ? null : parsed.date().toString(),
            "all".equals(parsed.kind()) ? null : parsed.kind(),
            countryCode,
            parsed.maxPrice()
        );

        String message = rides.isEmpty()
            ? "No matching active rides found right now. Try broadening the date, vehicle type, or budget."
            : "Found " + rides.size() + " matching ride(s) via RIDE-SERVICE"
                + ("local_parser".equals(mode) ? " (parsed locally — Gemini API key not set)." : " (parsed with Gemini).");

        return new AiSearchResponse(
            true, isAiConfigured(), mode,
            parsed.from(), parsed.to(), parsed.date(), parsed.kind(), parsed.maxPrice(),
            message, rides
        );
    }

    ParsedQuery parseLocally(String query) {
        String lower = query.toLowerCase();
        String from = null;
        String to = null;

        Matcher routeMatcher = ROUTE_PATTERN.matcher(query);
        if (routeMatcher.find()) {
            from = routeMatcher.group(1).trim();
            to = routeMatcher.group(2).trim();
        }

        String kind = "all";
        if (lower.contains("bike")) {
            kind = "bikepool";
        } else if (lower.contains("car")) {
            kind = "carpool";
        }

        LocalDate date = extractDate(lower);
        BigDecimal maxPrice = null;
        Matcher priceMatcher = PRICE_PATTERN.matcher(query);
        if (priceMatcher.find()) {
            maxPrice = new BigDecimal(priceMatcher.group(1));
        }
        return new ParsedQuery(from, to, date, kind, maxPrice);
    }

    private LocalDate extractDate(String lower) {
        Matcher isoMatcher = ISO_DATE_PATTERN.matcher(lower);
        if (isoMatcher.find()) {
            try {
                return LocalDate.parse(isoMatcher.group(1));
            } catch (Exception ignored) {
                return null;
            }
        }
        LocalDate today = LocalDate.now();
        if (lower.contains("today")) {
            return today;
        }
        if (lower.contains("tomorrow")) {
            return today.plusDays(1);
        }
        for (DayOfWeek dow : DayOfWeek.values()) {
            if (lower.contains(dow.name().toLowerCase())) {
                int diff = (dow.getValue() - today.getDayOfWeek().getValue() + 7) % 7;
                return today.plusDays(diff == 0 ? 7 : diff);
            }
        }
        return null;
    }

    private ParsedQuery tryGeminiParse(String query) {
        try {
            String prompt = "Extract ride search criteria as pure JSON with keys: "
                + "from (string or null), to (string or null), date (YYYY-MM-DD or null; today is "
                + LocalDate.now() + "), kind (\"carpool\", \"bikepool\", or \"all\"), "
                + "maxPrice (number or null). User query: " + query;

            String body = objectMapper.writeValueAsString(Map.of(
                "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))
            ));
            String endpoint = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey;

            HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Gemini API returned HTTP {}, falling back to local parser.", response.statusCode());
                return null;
            }

            JsonNode root = objectMapper.readTree(response.body());
            String text = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText("");
            text = text.replaceAll("```json", "").replaceAll("```", "").trim();
            if (text.isBlank()) return null;

            JsonNode json = objectMapper.readTree(text);
            String from = json.path("from").isNull() ? null : json.path("from").asText(null);
            String to = json.path("to").isNull() ? null : json.path("to").asText(null);
            String dateStr = json.path("date").isNull() ? null : json.path("date").asText(null);
            LocalDate date = (dateStr == null || dateStr.isBlank()) ? null : LocalDate.parse(dateStr);
            String kind = json.path("kind").asText("all");
            BigDecimal maxPrice = json.path("maxPrice").isNumber() ? json.path("maxPrice").decimalValue() : null;
            return new ParsedQuery(from, to, date, kind, maxPrice);
        } catch (Exception ex) {
            log.warn("Gemini parsing failed, falling back to local parser: {}", ex.getMessage());
            return null;
        }
    }
}

package com.neobank.card.controller;

import com.neobank.card.dto.CardDto;
import com.neobank.card.service.CardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/cards")
@RequiredArgsConstructor
public class CardController {

    private final CardService cardService;

    @GetMapping
    public ResponseEntity<List<CardDto>> getCards() {
        return ResponseEntity.ok(cardService.getUserCards());
    }

    @PostMapping
    public ResponseEntity<CardDto> issueCard(@RequestBody CardDto dto) {
        return ResponseEntity.ok(cardService.issueCard(dto));
    }

    @PutMapping("/{id}/block")
    public ResponseEntity<CardDto> blockCard(@PathVariable Long id) {
        return ResponseEntity.ok(cardService.blockCard(id));
    }
}

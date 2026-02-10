package com.neobank.transaction.controller;

import com.neobank.transaction.dto.TransactionDto;
import com.neobank.transaction.service.TransactionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @GetMapping("/accounts/{id}/transactions")
    public ResponseEntity<List<TransactionDto>> getAccountTransactions(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getAccountTransactions(id));
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<TransactionDto>> getAllTransactions() {
        return ResponseEntity.ok(transactionService.getAllUserTransactions());
    }

    @GetMapping("/transactions/recent")
    public ResponseEntity<List<TransactionDto>> getRecentTransactions() {
        return ResponseEntity.ok(transactionService.getRecentTransactions());
    }

    @PostMapping("/accounts/{id}/deposit")
    public ResponseEntity<TransactionDto> deposit(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String description = body.containsKey("description") ? body.get("description").toString() : null;
        return ResponseEntity.ok(transactionService.deposit(id, amount, description));
    }

    @PostMapping("/accounts/{id}/withdraw")
    public ResponseEntity<TransactionDto> withdraw(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String description = body.containsKey("description") ? body.get("description").toString() : null;
        return ResponseEntity.ok(transactionService.withdraw(id, amount, description));
    }

    @PostMapping("/transfers")
    public ResponseEntity<Void> transfer(@RequestBody Map<String, Object> body) {
        Long fromAccountId = Long.valueOf(body.get("fromAccountId").toString());
        String toAccountNumber = body.get("toAccountNumber").toString();
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String description = body.containsKey("description") ? body.get("description").toString() : null;
        transactionService.transfer(fromAccountId, toAccountNumber, amount, description);
        return ResponseEntity.ok().build();
    }
}

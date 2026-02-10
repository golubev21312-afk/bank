package com.neobank.card.service;

import com.neobank.account.entity.Account;
import com.neobank.account.service.AccountService;
import com.neobank.card.dto.CardDto;
import com.neobank.card.entity.Card;
import com.neobank.card.repository.CardRepository;
import com.neobank.exception.ResourceNotFoundException;
import com.neobank.user.entity.User;
import com.neobank.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CardService {

    private final CardRepository cardRepository;
    private final AccountService accountService;
    private final UserService userService;

    public List<CardDto> getUserCards() {
        User user = userService.getCurrentUser();
        return cardRepository.findByAccountUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    public CardDto issueCard(CardDto dto) {
        User user = userService.getCurrentUser();
        Account account = accountService.getAccountEntity(dto.getAccountId());
        if (!account.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }

        String cardType = dto.getCardType() != null ? dto.getCardType() : "VISA";
        String cardNumber = generateCardNumber(cardType);
        String maskedNumber = maskCardNumber(cardNumber);

        LocalDate expiry = LocalDate.now().plusYears(3);
        String expiryDate = expiry.format(DateTimeFormatter.ofPattern("MM/yy"));

        Card card = Card.builder()
                .account(account)
                .cardNumber(maskedNumber)
                .cardHolder(user.getFirstName().toUpperCase() + " " + user.getLastName().toUpperCase())
                .expiryDate(expiryDate)
                .cardType(cardType)
                .status("ACTIVE")
                .build();
        cardRepository.save(card);
        return toDto(card);
    }

    public CardDto blockCard(Long cardId) {
        User user = userService.getCurrentUser();
        Card card = cardRepository.findById(cardId)
                .orElseThrow(() -> new ResourceNotFoundException("Card not found"));
        if (!card.getAccount().getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Card not found");
        }
        card.setStatus("BLOCKED");
        cardRepository.save(card);
        return toDto(card);
    }

    private String generateCardNumber(String type) {
        Random random = new Random();
        StringBuilder sb = new StringBuilder();
        sb.append(type.equals("VISA") ? "4" : "5");
        for (int i = 1; i < 16; i++) {
            sb.append(random.nextInt(10));
        }
        return sb.toString();
    }

    private String maskCardNumber(String number) {
        return number.substring(0, 4) + " **** **** " + number.substring(12);
    }

    private CardDto toDto(Card card) {
        return CardDto.builder()
                .id(card.getId())
                .accountId(card.getAccount().getId())
                .accountNumber(card.getAccount().getAccountNumber())
                .cardNumber(card.getCardNumber())
                .cardHolder(card.getCardHolder())
                .expiryDate(card.getExpiryDate())
                .cardType(card.getCardType())
                .status(card.getStatus())
                .createdAt(card.getCreatedAt())
                .build();
    }
}

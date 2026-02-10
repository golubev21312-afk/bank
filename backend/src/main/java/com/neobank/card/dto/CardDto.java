package com.neobank.card.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
public class CardDto {
    private Long id;
    private Long accountId;
    private String accountNumber;
    private String cardNumber;
    private String cardHolder;
    private String expiryDate;
    private String cardType;
    private String status;
    private LocalDateTime createdAt;
}

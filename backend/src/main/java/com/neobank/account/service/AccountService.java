package com.neobank.account.service;

import com.neobank.account.dto.AccountDto;
import com.neobank.account.entity.Account;
import com.neobank.account.repository.AccountRepository;
import com.neobank.exception.ResourceNotFoundException;
import com.neobank.user.entity.User;
import com.neobank.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;
    private final UserService userService;

    public List<AccountDto> getUserAccounts() {
        User user = userService.getCurrentUser();
        return accountRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    public AccountDto getAccount(Long id) {
        User user = userService.getCurrentUser();
        Account account = accountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
        if (!account.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }
        return toDto(account);
    }

    public AccountDto createAccount(AccountDto dto) {
        User user = userService.getCurrentUser();
        Account account = Account.builder()
                .user(user)
                .accountNumber(generateAccountNumber())
                .accountType(dto.getAccountType() != null ? dto.getAccountType() : "CHECKING")
                .balance(BigDecimal.ZERO)
                .currency(dto.getCurrency() != null ? dto.getCurrency() : "RUB")
                .status("ACTIVE")
                .build();
        accountRepository.save(account);
        return toDto(account);
    }

    public Account getAccountEntity(Long id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found"));
    }

    public Account getAccountByNumber(String accountNumber) {
        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found: " + accountNumber));
    }

    private String generateAccountNumber() {
        Random random = new Random();
        String number;
        do {
            StringBuilder sb = new StringBuilder("4081");
            for (int i = 0; i < 16; i++) {
                sb.append(random.nextInt(10));
            }
            number = sb.toString();
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }

    public AccountDto toDto(Account account) {
        return AccountDto.builder()
                .id(account.getId())
                .accountNumber(account.getAccountNumber())
                .accountType(account.getAccountType())
                .balance(account.getBalance())
                .currency(account.getCurrency())
                .status(account.getStatus())
                .createdAt(account.getCreatedAt())
                .build();
    }
}

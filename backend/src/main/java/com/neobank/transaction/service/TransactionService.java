package com.neobank.transaction.service;

import com.neobank.account.entity.Account;
import com.neobank.account.repository.AccountRepository;
import com.neobank.account.service.AccountService;
import com.neobank.exception.InsufficientFundsException;
import com.neobank.exception.ResourceNotFoundException;
import com.neobank.transaction.dto.TransactionDto;
import com.neobank.transaction.entity.Transaction;
import com.neobank.transaction.repository.TransactionRepository;
import com.neobank.user.entity.User;
import com.neobank.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;
    private final AccountService accountService;
    private final UserService userService;

    public List<TransactionDto> getAccountTransactions(Long accountId) {
        User user = userService.getCurrentUser();
        Account account = accountService.getAccountEntity(accountId);
        if (!account.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }
        return transactionRepository.findByAccountIdOrderByCreatedAtDesc(accountId)
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    public List<TransactionDto> getAllUserTransactions() {
        User user = userService.getCurrentUser();
        return transactionRepository.findByAccountUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    public List<TransactionDto> getRecentTransactions() {
        User user = userService.getCurrentUser();
        return transactionRepository.findTop5ByAccountUserIdOrderByCreatedAtDesc(user.getId())
                .stream().map(this::toDto).collect(Collectors.toList());
    }

    @Transactional
    public TransactionDto deposit(Long accountId, BigDecimal amount, String description) {
        User user = userService.getCurrentUser();
        Account account = accountService.getAccountEntity(accountId);
        if (!account.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }

        account.setBalance(account.getBalance().add(amount));
        accountRepository.save(account);

        Transaction tx = Transaction.builder()
                .account(account)
                .type("DEPOSIT")
                .amount(amount)
                .balanceAfter(account.getBalance())
                .description(description != null ? description : "Deposit")
                .build();
        transactionRepository.save(tx);
        return toDto(tx);
    }

    @Transactional
    public TransactionDto withdraw(Long accountId, BigDecimal amount, String description) {
        User user = userService.getCurrentUser();
        Account account = accountService.getAccountEntity(accountId);
        if (!account.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }

        if (account.getBalance().compareTo(amount) < 0) {
            throw new InsufficientFundsException("Insufficient funds");
        }

        account.setBalance(account.getBalance().subtract(amount));
        accountRepository.save(account);

        Transaction tx = Transaction.builder()
                .account(account)
                .type("WITHDRAWAL")
                .amount(amount)
                .balanceAfter(account.getBalance())
                .description(description != null ? description : "Withdrawal")
                .build();
        transactionRepository.save(tx);
        return toDto(tx);
    }

    @Transactional
    public void transfer(Long fromAccountId, String toAccountNumber, BigDecimal amount, String description) {
        User user = userService.getCurrentUser();
        Account fromAccount = accountService.getAccountEntity(fromAccountId);
        if (!fromAccount.getUser().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Account not found");
        }

        if (fromAccount.getBalance().compareTo(amount) < 0) {
            throw new InsufficientFundsException("Insufficient funds");
        }

        Account toAccount = accountService.getAccountByNumber(toAccountNumber);

        fromAccount.setBalance(fromAccount.getBalance().subtract(amount));
        accountRepository.save(fromAccount);

        toAccount.setBalance(toAccount.getBalance().add(amount));
        accountRepository.save(toAccount);

        String desc = description != null ? description : "Transfer";

        Transaction txOut = Transaction.builder()
                .account(fromAccount)
                .type("TRANSFER_OUT")
                .amount(amount)
                .balanceAfter(fromAccount.getBalance())
                .description(desc)
                .recipientAccount(toAccountNumber)
                .build();
        transactionRepository.save(txOut);

        Transaction txIn = Transaction.builder()
                .account(toAccount)
                .type("TRANSFER_IN")
                .amount(amount)
                .balanceAfter(toAccount.getBalance())
                .description(desc)
                .recipientAccount(fromAccount.getAccountNumber())
                .build();
        transactionRepository.save(txIn);
    }

    private TransactionDto toDto(Transaction tx) {
        return TransactionDto.builder()
                .id(tx.getId())
                .accountId(tx.getAccount().getId())
                .accountNumber(tx.getAccount().getAccountNumber())
                .type(tx.getType())
                .amount(tx.getAmount())
                .balanceAfter(tx.getBalanceAfter())
                .description(tx.getDescription())
                .recipientAccount(tx.getRecipientAccount())
                .createdAt(tx.getCreatedAt())
                .build();
    }
}

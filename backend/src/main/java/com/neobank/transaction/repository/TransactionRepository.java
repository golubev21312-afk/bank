package com.neobank.transaction.repository;

import com.neobank.transaction.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface TransactionRepository extends JpaRepository<Transaction, Long> {
    List<Transaction> findByAccountIdOrderByCreatedAtDesc(Long accountId);

    List<Transaction> findByAccountIdAndTypeLikeOrderByCreatedAtDesc(Long accountId, String type);

    List<Transaction> findByAccountIdAndCreatedAtBetweenOrderByCreatedAtDesc(
            Long accountId, LocalDateTime from, LocalDateTime to);

    List<Transaction> findByAccountUserIdOrderByCreatedAtDesc(Long userId);

    List<Transaction> findTop5ByAccountUserIdOrderByCreatedAtDesc(Long userId);
}

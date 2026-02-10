package com.neobank.card.repository;

import com.neobank.card.entity.Card;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CardRepository extends JpaRepository<Card, Long> {
    List<Card> findByAccountUserIdOrderByCreatedAtDesc(Long userId);
    List<Card> findByAccountIdOrderByCreatedAtDesc(Long accountId);
}

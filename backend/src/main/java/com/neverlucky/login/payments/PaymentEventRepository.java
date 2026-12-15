package com.neverlucky.login.payments;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface PaymentEventRepository extends JpaRepository<PaymentEvent, Long> {
    boolean existsByEventKey(String eventKey);
    List<PaymentEvent> findByOutcomeInOrderByCreatedAtDesc(Collection<PaymentEvent.Outcome> outcomes, Pageable page);
}

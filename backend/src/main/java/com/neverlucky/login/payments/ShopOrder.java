package com.neverlucky.login.payments;

import jakarta.persistence.*;
import lombok.Data;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

/** One purchase: one product, paid by Pix. See V11__orders.sql. */
@Entity
@Data
@Table(name = "shop_orders",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "idempotency_key"}))
public class ShopOrder {

    public enum Status { CREATED, PENDING, PAID, EXPIRED, CANCELED, REFUNDED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 60)
    private String productId;

    @Column(nullable = false, length = 400)
    private String items;

    @Column(nullable = false, length = 3)
    private String currency;

    @Column(nullable = false)
    private Integer amountCents;

    @Column(nullable = false, length = 20)
    private String provider;

    @Column(length = 100)
    private String providerRef;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(length = 60)
    private String statusDetail;

    @Column(nullable = false, length = 64)
    private String idempotencyKey;

    @Column(length = 254)
    private String receiptEmail;

    @Column(length = 1000)
    private String pixCode;

    @Column(columnDefinition = "text")
    private String pixImage;

    @Column(nullable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    private Instant expiresAt;
    private Instant paidAt;
    private Instant refundedAt;
    private Instant checkedAt;

    public List<String> itemList() {
        return Arrays.stream(items.split(",")).filter(s -> !s.isBlank()).toList();
    }

    /** How support and the player call it: NL-000123. */
    public String reference() {
        return reference(id);
    }

    public static String reference(Long id) {
        return String.format("NL-%06d", id);
    }

    public boolean isOpen() {
        return status == Status.CREATED || status == Status.PENDING;
    }
}

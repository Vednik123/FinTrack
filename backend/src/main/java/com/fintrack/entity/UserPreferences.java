package com.fintrack.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.util.UUID;

/**
 * Stores operational preferences for a single authenticated account.
 */
@Entity
@Table(name = "user_preferences", uniqueConstraints = @UniqueConstraint(
        name = "uk_user_preferences_user",
        columnNames = "user_id"))
public class UserPreferences {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "workspace_name", nullable = false, length = 60)
    private String workspaceName = "FinTrack Operations";

    @Column(name = "default_currency", nullable = false, length = 3)
    private String defaultCurrency = "INR";

    @Column(name = "time_zone", nullable = false, length = 64)
    private String timeZone = "Asia/Kolkata (GMT+05:30)";

    @Column(name = "match_account_id", nullable = false)
    private boolean matchAccountId = true;

    @Column(name = "match_amount", nullable = false)
    private boolean matchAmount = true;

    @Column(name = "match_currency", nullable = false)
    private boolean matchCurrency = true;

    @Column(name = "match_date", nullable = false)
    private boolean matchDate = true;

    @Column(name = "date_tolerance_days", nullable = false)
    private int dateToleranceDays = 2;

    @Column(name = "amount_tolerance", nullable = false, precision = 19, scale = 4)
    private java.math.BigDecimal amountTolerance = java.math.BigDecimal.ZERO;

    @Column(name = "notify_processing_completed", nullable = false)
    private boolean notifyProcessingCompleted = true;

    @Column(name = "notify_reconciliation_completed", nullable = false)
    private boolean notifyReconciliationCompleted = true;

    @Column(name = "notify_processing_failures", nullable = false)
    private boolean notifyProcessingFailures = true;

    public UserPreferences() {
    }

    public UUID getId() {
        return id;
    }

    public AppUser getUser() {
        return user;
    }

    public void setUser(AppUser user) {
        this.user = user;
    }

    public String getWorkspaceName() {
        return workspaceName;
    }

    public void setWorkspaceName(String workspaceName) {
        this.workspaceName = workspaceName;
    }

    public String getDefaultCurrency() {
        return defaultCurrency;
    }

    public void setDefaultCurrency(String defaultCurrency) {
        this.defaultCurrency = defaultCurrency;
    }

    public String getTimeZone() {
        return timeZone;
    }

    public void setTimeZone(String timeZone) {
        this.timeZone = timeZone;
    }

    public boolean isMatchAccountId() {
        return matchAccountId;
    }

    public void setMatchAccountId(boolean matchAccountId) {
        this.matchAccountId = matchAccountId;
    }

    public boolean isMatchAmount() {
        return matchAmount;
    }

    public void setMatchAmount(boolean matchAmount) {
        this.matchAmount = matchAmount;
    }

    public boolean isMatchCurrency() {
        return matchCurrency;
    }

    public void setMatchCurrency(boolean matchCurrency) {
        this.matchCurrency = matchCurrency;
    }

    public boolean isMatchDate() {
        return matchDate;
    }

    public void setMatchDate(boolean matchDate) {
        this.matchDate = matchDate;
    }

    public int getDateToleranceDays() {
        return dateToleranceDays;
    }

    public void setDateToleranceDays(int dateToleranceDays) {
        this.dateToleranceDays = dateToleranceDays;
    }

    public java.math.BigDecimal getAmountTolerance() {
        return amountTolerance;
    }

    public void setAmountTolerance(java.math.BigDecimal amountTolerance) {
        this.amountTolerance = amountTolerance;
    }

    public boolean isNotifyProcessingCompleted() {
        return notifyProcessingCompleted;
    }

    public void setNotifyProcessingCompleted(boolean notifyProcessingCompleted) {
        this.notifyProcessingCompleted = notifyProcessingCompleted;
    }

    public boolean isNotifyReconciliationCompleted() {
        return notifyReconciliationCompleted;
    }

    public void setNotifyReconciliationCompleted(boolean notifyReconciliationCompleted) {
        this.notifyReconciliationCompleted = notifyReconciliationCompleted;
    }

    public boolean isNotifyProcessingFailures() {
        return notifyProcessingFailures;
    }

    public void setNotifyProcessingFailures(boolean notifyProcessingFailures) {
        this.notifyProcessingFailures = notifyProcessingFailures;
    }
}

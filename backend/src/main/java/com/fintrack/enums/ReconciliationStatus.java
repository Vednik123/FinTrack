
package com.fintrack.enums;

/**
 * Defines the possible outcomes of comparing bank and internal
 * financial transactions during reconciliation.
 */
public enum ReconciliationStatus {
    MATCHED,
    AMOUNT_MISMATCH,
    DATE_MISMATCH,
    MISSING_IN_BANK,
    MISSING_IN_INTERNAL,
    DUPLICATE,
    REVIEW_REQUIRED
}

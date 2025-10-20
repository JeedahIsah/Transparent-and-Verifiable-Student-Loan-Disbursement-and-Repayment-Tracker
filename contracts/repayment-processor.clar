;; title: repayment-processor
;; version: 1.0.0
;; summary: Loan repayment processing contract
;; description: This contract handles incoming loan repayments from students. It accepts
;;              payments, calculates the impact on the loan balance, and tracks payment history.

;; ===== CONSTANTS =====

;; Error codes - Repayment errors (400-499)
(define-constant ERR-LOAN-NOT-INITIALIZED (err u400))
(define-constant ERR-INVALID-PAYMENT-AMOUNT (err u401))
(define-constant ERR-LOAN-ALREADY-PAID (err u402))
(define-constant ERR-OVERPAYMENT (err u403))
(define-constant ERR-UNAUTHORIZED (err u404))

;; ===== DATA MAPS =====

;; Loan balances: tracks the current balance for each loan
;; loan-id -> balance-data tuple
(define-map loan-balances
  uint
  {
    original-amount: uint,
    remaining-balance: uint,
    total-paid: uint,
    last-payment-date: uint
  }
)

;; Payment history: tracks individual payments for each loan
;; {loan-id, payment-number} -> payment-data tuple
(define-map payment-history
  { loan-id: uint, payment-number: uint }
  {
    amount: uint,
    payment-date: uint,
    payer: principal
  }
)

;; Payment counters: tracks the number of payments made for each loan
;; loan-id -> payment-count
(define-map payment-counters uint uint)

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a payment amount is greater than zero
;; @param amount: The payment amount to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-payment-amount (amount uint))
  (> amount u0)
)

;; ===== PUBLIC FUNCTIONS =====

;; Initializes the balance tracking for a new loan
;; @param loan-id: The ID of the loan
;; @param amount: The original loan amount
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (initialize-loan-balance (loan-id uint) (amount uint))
  (begin
    ;; Validate amount
    (asserts! (is-valid-payment-amount amount) ERR-INVALID-PAYMENT-AMOUNT)

    ;; Check if already initialized
    (asserts! (is-none (map-get? loan-balances loan-id)) ERR-LOAN-ALREADY-PAID)

    ;; Initialize the loan balance
    (map-set loan-balances loan-id {
      original-amount: amount,
      remaining-balance: amount,
      total-paid: u0,
      last-payment-date: u0
    })

    ;; Initialize payment counter
    (map-set payment-counters loan-id u0)

    ;; Emit event
    (print {
      event: "loan-initialized",
      loan-id: loan-id,
      original-amount: amount,
      initialized-at: stacks-block-height
    })

    (ok true)
  )
)

;; Processes a payment towards a loan
;; @param loan-id: The ID of the loan
;; @param amount: The payment amount
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (make-payment (loan-id uint) (amount uint))
  (let
    (
      (payer tx-sender)
      (balance-data (unwrap! (map-get? loan-balances loan-id) ERR-LOAN-NOT-INITIALIZED))
      (current-balance (get remaining-balance balance-data))
      (payment-count (default-to u0 (map-get? payment-counters loan-id)))
      (new-payment-number (+ payment-count u1))
    )
    ;; Validate payment amount
    (asserts! (is-valid-payment-amount amount) ERR-INVALID-PAYMENT-AMOUNT)

    ;; Check if loan is already paid off
    (asserts! (> current-balance u0) ERR-LOAN-ALREADY-PAID)

    ;; Check for overpayment
    (asserts! (<= amount current-balance) ERR-OVERPAYMENT)

    ;; Calculate new balance
    (let
      (
        (new-balance (- current-balance amount))
        (new-total-paid (+ (get total-paid balance-data) amount))
      )
      ;; Update loan balance
      (map-set loan-balances loan-id {
        original-amount: (get original-amount balance-data),
        remaining-balance: new-balance,
        total-paid: new-total-paid,
        last-payment-date: stacks-block-height
      })

      ;; Record payment in history
      (map-set payment-history
        { loan-id: loan-id, payment-number: new-payment-number }
        {
          amount: amount,
          payment-date: stacks-block-height,
          payer: payer
        }
      )

      ;; Update payment counter
      (map-set payment-counters loan-id new-payment-number)

      ;; Emit event
      (print {
        event: "payment-made",
        loan-id: loan-id,
        payment-number: new-payment-number,
        amount: amount,
        remaining-balance: new-balance,
        payer: payer,
        payment-date: stacks-block-height
      })

      (ok true)
    )
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Retrieves the current balance for a loan
;; @param loan-id: The ID of the loan
;; @returns: (optional balance-data) - The balance data if found, none otherwise
(define-read-only (get-loan-balance (loan-id uint))
  (map-get? loan-balances loan-id)
)

;; Gets the remaining balance for a loan
;; @param loan-id: The ID of the loan
;; @returns: uint - The remaining balance (0 if not found)
(define-read-only (get-remaining-balance (loan-id uint))
  (match (map-get? loan-balances loan-id)
    balance-data (get remaining-balance balance-data)
    u0
  )
)

;; Gets the total amount paid towards a loan
;; @param loan-id: The ID of the loan
;; @returns: uint - The total paid amount (0 if not found)
(define-read-only (get-total-paid (loan-id uint))
  (match (map-get? loan-balances loan-id)
    balance-data (get total-paid balance-data)
    u0
  )
)

;; Retrieves a specific payment from the history
;; @param loan-id: The ID of the loan
;; @param payment-number: The payment number to retrieve
;; @returns: (optional payment-data) - The payment data if found, none otherwise
(define-read-only (get-payment-history (loan-id uint) (payment-number uint))
  (map-get? payment-history { loan-id: loan-id, payment-number: payment-number })
)

;; Gets the total number of payments made for a loan
;; @param loan-id: The ID of the loan
;; @returns: uint - The number of payments (0 if not found)
(define-read-only (get-total-payments (loan-id uint))
  (default-to u0 (map-get? payment-counters loan-id))
)

;; Checks if a loan is fully paid off
;; @param loan-id: The ID of the loan
;; @returns: bool - true if paid off, false otherwise
(define-read-only (is-loan-paid-off (loan-id uint))
  (match (map-get? loan-balances loan-id)
    balance-data (is-eq (get remaining-balance balance-data) u0)
    false
  )
)

;; Checks if a loan balance has been initialized
;; @param loan-id: The ID of the loan
;; @returns: bool - true if initialized, false otherwise
(define-read-only (is-loan-initialized (loan-id uint))
  (is-some (map-get? loan-balances loan-id))
)

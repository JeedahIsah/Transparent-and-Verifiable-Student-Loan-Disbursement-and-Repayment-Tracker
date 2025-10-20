;; title: disbursement-handler
;; version: 1.0.0
;; summary: Fund disbursement management contract
;; description: This contract manages the logic for disbursing funds. It checks for
;;              prerequisite conditions (e.g., enrollment verification from the institution)
;;              and tracks the disbursement of funds from lender to student.

;; ===== CONSTANTS =====

;; Error codes - Disbursement errors (300-399)
(define-constant ERR-NOT-VERIFIED (err u300))
(define-constant ERR-ALREADY-DISBURSED (err u301))
(define-constant ERR-UNAUTHORIZED (err u302))
(define-constant ERR-INVALID-LOAN (err u303))
(define-constant ERR-INVALID-AMOUNT (err u304))

;; ===== DATA MAPS =====

;; Disbursement records: tracks disbursement details for each loan
;; loan-id -> disbursement-data tuple
(define-map disbursements
  uint
  {
    student: principal,
    lender: principal,
    amount: uint,
    disbursement-date: uint,
    is-disbursed: bool
  }
)

;; Enrollment verifications: tracks institution verification for student enrollment
;; {loan-id, student} -> verification-data tuple
(define-map enrollment-verifications
  { loan-id: uint, student: principal }
  {
    institution: principal,
    verification-date: uint,
    is-verified: bool
  }
)

;; ===== PRIVATE FUNCTIONS =====

;; Validates that an amount is greater than zero
;; @param amount: The amount to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-amount (amount uint))
  (> amount u0)
)

;; ===== PUBLIC FUNCTIONS =====

;; Allows an institution to verify a student's enrollment for a specific loan
;; @param loan-id: The ID of the loan
;; @param student: The student's principal address
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (verify-enrollment (loan-id uint) (student principal))
  (let
    (
      (institution tx-sender)
      (verification-key { loan-id: loan-id, student: student })
    )
    ;; Check if already verified
    (asserts!
      (is-none (map-get? enrollment-verifications verification-key))
      ERR-ALREADY-DISBURSED
    )

    ;; Create verification record
    (map-set enrollment-verifications verification-key {
      institution: institution,
      verification-date: stacks-block-height,
      is-verified: true
    })

    ;; Emit event
    (print {
      event: "enrollment-verified",
      loan-id: loan-id,
      student: student,
      institution: institution,
      verification-date: stacks-block-height
    })

    (ok true)
  )
)

;; Executes the disbursement of funds after enrollment verification
;; @param loan-id: The ID of the loan
;; @param student: The student's principal address
;; @param lender: The lender's principal address
;; @param amount: The amount to disburse
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (disburse-funds
    (loan-id uint)
    (student principal)
    (lender principal)
    (amount uint)
  )
  (let
    (
      (verification-key { loan-id: loan-id, student: student })
      (verification (unwrap!
        (map-get? enrollment-verifications verification-key)
        ERR-NOT-VERIFIED
      ))
    )
    ;; Validate inputs
    (asserts! (is-valid-amount amount) ERR-INVALID-AMOUNT)

    ;; Check if enrollment is verified
    (asserts! (get is-verified verification) ERR-NOT-VERIFIED)

    ;; Check if already disbursed
    (asserts! (is-none (map-get? disbursements loan-id)) ERR-ALREADY-DISBURSED)

    ;; Create disbursement record
    (map-set disbursements loan-id {
      student: student,
      lender: lender,
      amount: amount,
      disbursement-date: stacks-block-height,
      is-disbursed: true
    })

    ;; Emit event
    (print {
      event: "funds-disbursed",
      loan-id: loan-id,
      student: student,
      lender: lender,
      amount: amount,
      disbursement-date: stacks-block-height
    })

    (ok true)
  )
)

;; Cancels a disbursement (can only be called before disbursement)
;; @param loan-id: The ID of the loan
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (cancel-disbursement (loan-id uint))
  (let
    (
      (disbursement (map-get? disbursements loan-id))
    )
    ;; Check if disbursement exists
    (asserts! (is-some disbursement) ERR-INVALID-LOAN)

    ;; Check if already disbursed
    (asserts!
      (not (get is-disbursed (unwrap-panic disbursement)))
      ERR-ALREADY-DISBURSED
    )

    ;; Delete the disbursement record
    (map-delete disbursements loan-id)

    ;; Emit event
    (print {
      event: "disbursement-cancelled",
      loan-id: loan-id,
      cancelled-at: stacks-block-height
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Retrieves disbursement details for a specific loan
;; @param loan-id: The ID of the loan
;; @returns: (optional disbursement-data) - The disbursement data if found, none otherwise
(define-read-only (get-disbursement (loan-id uint))
  (map-get? disbursements loan-id)
)

;; Checks if a loan has been disbursed
;; @param loan-id: The ID of the loan
;; @returns: bool - true if disbursed, false otherwise
(define-read-only (is-disbursed (loan-id uint))
  (match (map-get? disbursements loan-id)
    disbursement (get is-disbursed disbursement)
    false
  )
)

;; Retrieves enrollment verification details
;; @param loan-id: The ID of the loan
;; @param student: The student's principal address
;; @returns: (optional verification-data) - The verification data if found, none otherwise
(define-read-only (get-enrollment-verification (loan-id uint) (student principal))
  (map-get? enrollment-verifications { loan-id: loan-id, student: student })
)

;; Checks if enrollment is verified for a loan and student
;; @param loan-id: The ID of the loan
;; @param student: The student's principal address
;; @returns: bool - true if verified, false otherwise
(define-read-only (is-enrollment-verified (loan-id uint) (student principal))
  (match (map-get? enrollment-verifications { loan-id: loan-id, student: student })
    verification (get is-verified verification)
    false
  )
)

;; Gets the institution that verified enrollment
;; @param loan-id: The ID of the loan
;; @param student: The student's principal address
;; @returns: (optional principal) - The institution's principal if found, none otherwise
(define-read-only (get-verifying-institution (loan-id uint) (student principal))
  (match (map-get? enrollment-verifications { loan-id: loan-id, student: student })
    verification (some (get institution verification))
    none
  )
)

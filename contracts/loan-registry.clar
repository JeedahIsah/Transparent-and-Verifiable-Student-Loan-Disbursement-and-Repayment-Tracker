;; title: loan-registry
;; version: 1.0.0
;; summary: Core contract for managing student loan records
;; description: This contract serves as the central source of truth for all student loans.
;;              It creates, stores, and manages the state of each loan, including terms,
;;              status, and associated principals (student, lender, institution).

;; ===== CONSTANTS =====

;; Contract owner (deployer)
(define-constant CONTRACT-OWNER tx-sender)

;; Error codes - Authorization errors (100-199)
(define-constant ERR-UNAUTHORIZED (err u100))

;; Error codes - Validation errors (200-299)
(define-constant ERR-LOAN-NOT-FOUND (err u201))
(define-constant ERR-INVALID-AMOUNT (err u202))
(define-constant ERR-INVALID-STATUS (err u203))
(define-constant ERR-INVALID-PRINCIPAL (err u204))
(define-constant ERR-INVALID-INTEREST-RATE (err u205))
(define-constant ERR-INVALID-DEADLINE (err u206))

;; Loan status constants
(define-constant STATUS-PENDING "pending")
(define-constant STATUS-ACTIVE "active")
(define-constant STATUS-PAID-OFF "paid-off")
(define-constant STATUS-DEFAULTED "defaulted")

;; Maximum interest rate (in basis points, e.g., 10000 = 100%)
(define-constant MAX-INTEREST-RATE u10000)

;; ===== DATA VARIABLES =====

;; Counter for generating unique loan IDs
(define-data-var next-loan-id uint u1)

;; ===== DATA MAPS =====

;; Main loan registry: maps loan-id to loan details
;; loan-id -> loan-data tuple
(define-map loans
  uint
  {
    student-principal: principal,
    lender-principal: principal,
    institution-principal: principal,
    loan-amount: uint,
    interest-rate: uint,
    creation-date: uint,
    repayment-deadline: uint,
    status: (string-ascii 10)
  }
)

;; Track loans by student for easy lookup
;; student-principal -> list of loan-ids (stored as map for gas efficiency)
(define-map student-loans principal (list 100 uint))

;; Track loans by lender for easy lookup
;; lender-principal -> list of loan-ids
(define-map lender-loans principal (list 100 uint))

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a loan amount is greater than zero
;; @param amount: The loan amount to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-amount (amount uint))
  (> amount u0)
)

;; Validates that an interest rate is within acceptable bounds
;; @param rate: The interest rate in basis points
;; @returns: true if valid, false otherwise
(define-private (is-valid-interest-rate (rate uint))
  (<= rate MAX-INTEREST-RATE)
)

;; Validates that a deadline is in the future
;; @param deadline: The repayment deadline block height
;; @returns: true if valid, false otherwise
(define-private (is-valid-deadline (deadline uint))
  (> deadline stacks-block-height)
)

;; Validates that a status string is one of the allowed values
;; @param status: The status string to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-status (status (string-ascii 10)))
  (or
    (is-eq status STATUS-PENDING)
    (or
      (is-eq status STATUS-ACTIVE)
      (or
        (is-eq status STATUS-PAID-OFF)
        (is-eq status STATUS-DEFAULTED)
      )
    )
  )
)

;; Adds a loan ID to a student's loan list
;; @param student: The student's principal
;; @param loan-id: The loan ID to add
;; @returns: true
(define-private (add-to-student-loans (student principal) (loan-id uint))
  (let
    (
      (current-loans (default-to (list) (map-get? student-loans student)))
    )
    (map-set student-loans student (unwrap-panic (as-max-len? (append current-loans loan-id) u100)))
    true
  )
)

;; Adds a loan ID to a lender's loan list
;; @param lender: The lender's principal
;; @param loan-id: The loan ID to add
;; @returns: true
(define-private (add-to-lender-loans (lender principal) (loan-id uint))
  (let
    (
      (current-loans (default-to (list) (map-get? lender-loans lender)))
    )
    (map-set lender-loans lender (unwrap-panic (as-max-len? (append current-loans loan-id) u100)))
    true
  )
)

;; ===== PUBLIC FUNCTIONS =====

;; Creates a new loan record in the registry
;; @param student: The student's principal address
;; @param lender: The lender's principal address
;; @param institution: The educational institution's principal address
;; @param amount: The loan amount in micro-units
;; @param interest-rate: The interest rate in basis points (e.g., 500 = 5%)
;; @param repayment-deadline: The block height by which the loan must be repaid
;; @returns: (response uint uint) - The new loan ID on success, error code on failure
(define-public (create-loan
    (student principal)
    (lender principal)
    (institution principal)
    (amount uint)
    (interest-rate uint)
    (repayment-deadline uint)
  )
  (let
    (
      (loan-id (var-get next-loan-id))
    )
    ;; Validate inputs
    (asserts! (is-valid-amount amount) ERR-INVALID-AMOUNT)
    (asserts! (is-valid-interest-rate interest-rate) ERR-INVALID-INTEREST-RATE)
    (asserts! (is-valid-deadline repayment-deadline) ERR-INVALID-DEADLINE)

    ;; Validate principals are not the same
    (asserts! (not (is-eq student lender)) ERR-INVALID-PRINCIPAL)
    (asserts! (not (is-eq student institution)) ERR-INVALID-PRINCIPAL)

    ;; Create the loan record
    (map-set loans loan-id {
      student-principal: student,
      lender-principal: lender,
      institution-principal: institution,
      loan-amount: amount,
      interest-rate: interest-rate,
      creation-date: stacks-block-height,
      repayment-deadline: repayment-deadline,
      status: STATUS-PENDING
    })

    ;; Add to student and lender loan lists
    (add-to-student-loans student loan-id)
    (add-to-lender-loans lender loan-id)

    ;; Increment the loan ID counter
    (var-set next-loan-id (+ loan-id u1))

    ;; Emit event
    (print {
      event: "loan-created",
      loan-id: loan-id,
      student: student,
      lender: lender,
      institution: institution,
      amount: amount,
      interest-rate: interest-rate,
      repayment-deadline: repayment-deadline,
      creation-date: stacks-block-height
    })

    (ok loan-id)
  )
)

;; Updates the status of an existing loan
;; @param loan-id: The ID of the loan to update
;; @param new-status: The new status to set
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (update-loan-status (loan-id uint) (new-status (string-ascii 10)))
  (let
    (
      (loan-data (unwrap! (map-get? loans loan-id) ERR-LOAN-NOT-FOUND))
    )
    ;; Validate the new status
    (asserts! (is-valid-status new-status) ERR-INVALID-STATUS)

    ;; Update the loan status
    (map-set loans loan-id (merge loan-data { status: new-status }))

    ;; Emit event
    (print {
      event: "loan-status-updated",
      loan-id: loan-id,
      old-status: (get status loan-data),
      new-status: new-status,
      updated-at: stacks-block-height
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Retrieves the complete details of a loan
;; @param loan-id: The ID of the loan to retrieve
;; @returns: (optional loan-data) - The loan data if found, none otherwise
(define-read-only (get-loan (loan-id uint))
  (map-get? loans loan-id)
)

;; Gets the current loan ID counter (next loan ID to be assigned)
;; @returns: uint - The next loan ID
(define-read-only (get-next-loan-id)
  (var-get next-loan-id)
)

;; Gets the total number of loans created
;; @returns: uint - The total loan count
(define-read-only (get-loan-count)
  (- (var-get next-loan-id) u1)
)

;; Gets all loan IDs for a specific student
;; @param student: The student's principal address
;; @returns: (optional (list 100 uint)) - List of loan IDs or none
(define-read-only (get-student-loans (student principal))
  (map-get? student-loans student)
)

;; Gets all loan IDs for a specific lender
;; @param lender: The lender's principal address
;; @returns: (optional (list 100 uint)) - List of loan IDs or none
(define-read-only (get-lender-loans (lender principal))
  (map-get? lender-loans lender)
)

;; Gets the status of a specific loan
;; @param loan-id: The ID of the loan
;; @returns: (optional (string-ascii 10)) - The loan status or none
(define-read-only (get-loan-status (loan-id uint))
  (match (map-get? loans loan-id)
    loan-data (some (get status loan-data))
    none
  )
)

;; Checks if a loan exists
;; @param loan-id: The ID of the loan to check
;; @returns: bool - true if the loan exists, false otherwise
(define-read-only (loan-exists (loan-id uint))
  (is-some (map-get? loans loan-id))
)

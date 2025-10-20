;; title: user-identity
;; version: 1.0.0
;; summary: User identity and role management contract
;; description: This contract manages user roles and links Stacks principals to their
;;              specific roles (Student, Lender, Institution). It enforces role-based
;;              permissions for actions across the platform.

;; ===== CONSTANTS =====

;; Error codes - Registration errors (200-299)
(define-constant ERR-ALREADY-REGISTERED (err u200))
(define-constant ERR-NOT-REGISTERED (err u201))
(define-constant ERR-INVALID-URL (err u202))
(define-constant ERR-INVALID-PRINCIPAL (err u203))

;; Maximum URL length for Gaia storage
(define-constant MAX-URL-LENGTH u256)

;; ===== DATA MAPS =====

;; Student profiles: maps principal to profile data
;; principal -> student-profile tuple
(define-map student-profiles
  principal
  {
    gaia-url: (string-ascii 256),
    registration-date: uint,
    is-active: bool
  }
)

;; Lender profiles: maps principal to profile data
;; principal -> lender-profile tuple
(define-map lender-profiles
  principal
  {
    gaia-url: (string-ascii 256),
    registration-date: uint,
    is-active: bool
  }
)

;; Institution profiles: maps principal to profile data
;; principal -> institution-profile tuple
(define-map institution-profiles
  principal
  {
    gaia-url: (string-ascii 256),
    registration-date: uint,
    is-active: bool,
    is-verified: bool
  }
)

;; ===== PRIVATE FUNCTIONS =====

;; Validates that a Gaia URL is not empty and within length limits
;; @param url: The Gaia URL to validate
;; @returns: true if valid, false otherwise
(define-private (is-valid-url (url (string-ascii 256)))
  (and
    (> (len url) u0)
    (<= (len url) MAX-URL-LENGTH)
  )
)

;; ===== PUBLIC FUNCTIONS =====

;; Registers a new student profile
;; @param gaia-url: The Gaia storage URL for off-chain student data
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (register-student (gaia-url (string-ascii 256)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate inputs
    (asserts! (is-valid-url gaia-url) ERR-INVALID-URL)

    ;; Check if already registered as student
    (asserts! (is-none (map-get? student-profiles caller)) ERR-ALREADY-REGISTERED)

    ;; Create the student profile
    (map-set student-profiles caller {
      gaia-url: gaia-url,
      registration-date: stacks-block-height,
      is-active: true
    })

    ;; Emit event
    (print {
      event: "student-registered",
      principal: caller,
      gaia-url: gaia-url,
      registration-date: stacks-block-height
    })

    (ok true)
  )
)

;; Registers a new lender profile
;; @param gaia-url: The Gaia storage URL for off-chain lender data
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (register-lender (gaia-url (string-ascii 256)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate inputs
    (asserts! (is-valid-url gaia-url) ERR-INVALID-URL)

    ;; Check if already registered as lender
    (asserts! (is-none (map-get? lender-profiles caller)) ERR-ALREADY-REGISTERED)

    ;; Create the lender profile
    (map-set lender-profiles caller {
      gaia-url: gaia-url,
      registration-date: stacks-block-height,
      is-active: true
    })

    ;; Emit event
    (print {
      event: "lender-registered",
      principal: caller,
      gaia-url: gaia-url,
      registration-date: stacks-block-height
    })

    (ok true)
  )
)

;; Registers a new educational institution profile
;; @param gaia-url: The Gaia storage URL for off-chain institution data
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (register-institution (gaia-url (string-ascii 256)))
  (let
    (
      (caller tx-sender)
    )
    ;; Validate inputs
    (asserts! (is-valid-url gaia-url) ERR-INVALID-URL)

    ;; Check if already registered as institution
    (asserts! (is-none (map-get? institution-profiles caller)) ERR-ALREADY-REGISTERED)

    ;; Create the institution profile (initially unverified)
    (map-set institution-profiles caller {
      gaia-url: gaia-url,
      registration-date: stacks-block-height,
      is-active: true,
      is-verified: false
    })

    ;; Emit event
    (print {
      event: "institution-registered",
      principal: caller,
      gaia-url: gaia-url,
      registration-date: stacks-block-height
    })

    (ok true)
  )
)

;; Updates a student's profile status
;; @param is-active: The new active status
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (update-student-status (is-active bool))
  (let
    (
      (caller tx-sender)
      (profile (unwrap! (map-get? student-profiles caller) ERR-NOT-REGISTERED))
    )
    ;; Update the profile
    (map-set student-profiles caller (merge profile { is-active: is-active }))

    ;; Emit event
    (print {
      event: "student-status-updated",
      principal: caller,
      is-active: is-active,
      updated-at: stacks-block-height
    })

    (ok true)
  )
)

;; Updates a lender's profile status
;; @param is-active: The new active status
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (update-lender-status (is-active bool))
  (let
    (
      (caller tx-sender)
      (profile (unwrap! (map-get? lender-profiles caller) ERR-NOT-REGISTERED))
    )
    ;; Update the profile
    (map-set lender-profiles caller (merge profile { is-active: is-active }))

    ;; Emit event
    (print {
      event: "lender-status-updated",
      principal: caller,
      is-active: is-active,
      updated-at: stacks-block-height
    })

    (ok true)
  )
)

;; Updates an institution's profile status
;; @param is-active: The new active status
;; @returns: (response bool uint) - true on success, error code on failure
(define-public (update-institution-status (is-active bool))
  (let
    (
      (caller tx-sender)
      (profile (unwrap! (map-get? institution-profiles caller) ERR-NOT-REGISTERED))
    )
    ;; Update the profile
    (map-set institution-profiles caller (merge profile { is-active: is-active }))

    ;; Emit event
    (print {
      event: "institution-status-updated",
      principal: caller,
      is-active: is-active,
      updated-at: stacks-block-height
    })

    (ok true)
  )
)

;; ===== READ-ONLY FUNCTIONS =====

;; Retrieves a student's profile
;; @param student: The student's principal address
;; @returns: (optional student-profile) - The profile if found, none otherwise
(define-read-only (get-student-profile (student principal))
  (map-get? student-profiles student)
)

;; Retrieves a lender's profile
;; @param lender: The lender's principal address
;; @returns: (optional lender-profile) - The profile if found, none otherwise
(define-read-only (get-lender-profile (lender principal))
  (map-get? lender-profiles lender)
)

;; Retrieves an institution's profile
;; @param institution: The institution's principal address
;; @returns: (optional institution-profile) - The profile if found, none otherwise
(define-read-only (get-institution-profile (institution principal))
  (map-get? institution-profiles institution)
)

;; Checks if a principal is registered as a student
;; @param student: The principal to check
;; @returns: bool - true if registered as student, false otherwise
(define-read-only (is-student (student principal))
  (is-some (map-get? student-profiles student))
)

;; Checks if a principal is registered as a lender
;; @param lender: The principal to check
;; @returns: bool - true if registered as lender, false otherwise
(define-read-only (is-lender (lender principal))
  (is-some (map-get? lender-profiles lender))
)

;; Checks if a principal is registered as an institution
;; @param institution: The principal to check
;; @returns: bool - true if registered as institution, false otherwise
(define-read-only (is-institution (institution principal))
  (is-some (map-get? institution-profiles institution))
)

;; Checks if a student is active
;; @param student: The student's principal address
;; @returns: bool - true if active, false otherwise
(define-read-only (is-student-active (student principal))
  (match (map-get? student-profiles student)
    profile (get is-active profile)
    false
  )
)

;; Checks if a lender is active
;; @param lender: The lender's principal address
;; @returns: bool - true if active, false otherwise
(define-read-only (is-lender-active (lender principal))
  (match (map-get? lender-profiles lender)
    profile (get is-active profile)
    false
  )
)

;; Checks if an institution is active
;; @param institution: The institution's principal address
;; @returns: bool - true if active, false otherwise
(define-read-only (is-institution-active (institution principal))
  (match (map-get? institution-profiles institution)
    profile (get is-active profile)
    false
  )
)

;; Checks if an institution is verified
;; @param institution: The institution's principal address
;; @returns: bool - true if verified, false otherwise
(define-read-only (is-institution-verified (institution principal))
  (match (map-get? institution-profiles institution)
    profile (get is-verified profile)
    false
  )
)

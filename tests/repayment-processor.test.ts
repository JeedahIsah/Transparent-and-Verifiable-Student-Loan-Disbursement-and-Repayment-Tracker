
import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const student1 = accounts.get("wallet_1")!;
const student2 = accounts.get("wallet_2")!;

/**
 * Comprehensive test suite for the repayment-processor contract
 * Tests loan balance initialization and payment processing
 */

describe("repayment-processor contract", () => {

  describe("initialize-loan-balance", () => {
    it("should successfully initialize loan balance", () => {
      const loanId = 1;
      const amount = 100000;

      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(amount)],
        deployer
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail with invalid amount (zero)", () => {
      const loanId = 2;

      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(0)],
        deployer
      );

      expect(result).toBeErr(Cl.uint(401)); // ERR-INVALID-PAYMENT-AMOUNT
    });

    it("should fail when already initialized", () => {
      const loanId = 3;
      const amount = 100000;

      // First initialization
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(amount)],
        deployer
      );

      // Second initialization attempt
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(amount)],
        deployer
      );

      expect(result).toBeErr(Cl.uint(402)); // ERR-LOAN-ALREADY-PAID (reused for already initialized)
    });

    it("should emit loan-initialized event", () => {
      const loanId = 4;
      const amount = 100000;

      const receipt = simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(amount)],
        deployer
      );

      expect(receipt.events).toHaveLength(1);
      expect(receipt.events[0].event).toBe("print_event");
    });
  });

  describe("make-payment", () => {
    it("should successfully process a payment", () => {
      const loanId = 1;
      const loanAmount = 100000;
      const paymentAmount = 25000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      // Make payment
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(paymentAmount)],
        student1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when loan not initialized", () => {
      const loanId = 999;
      const paymentAmount = 25000;

      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(paymentAmount)],
        student1
      );

      expect(result).toBeErr(Cl.uint(400)); // ERR-LOAN-NOT-INITIALIZED
    });

    it("should fail with invalid payment amount (zero)", () => {
      const loanId = 2;
      const loanAmount = 100000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      // Try to make zero payment
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(0)],
        student1
      );

      expect(result).toBeErr(Cl.uint(401)); // ERR-INVALID-PAYMENT-AMOUNT
    });

    it("should fail when trying to overpay", () => {
      const loanId = 3;
      const loanAmount = 100000;
      const overpaymentAmount = 150000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      // Try to overpay
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(overpaymentAmount)],
        student1
      );

      expect(result).toBeErr(Cl.uint(403)); // ERR-OVERPAYMENT
    });

    it("should fail when loan already paid off", () => {
      const loanId = 4;
      const loanAmount = 100000;

      // Initialize and pay off loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        student1
      );

      // Try to make another payment
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(1000)],
        student1
      );

      expect(result).toBeErr(Cl.uint(402)); // ERR-LOAN-ALREADY-PAID
    });

    it("should correctly update balance after multiple payments", () => {
      const loanId = 5;
      const loanAmount = 100000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      // Make first payment
      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      // Make second payment
      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      // Check remaining balance
      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-remaining-balance",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeUint(50000);
    });

    it("should allow exact payoff", () => {
      const loanId = 6;
      const loanAmount = 100000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      // Pay off exactly
      const { result } = simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        student1
      );

      expect(result).toBeOk(Cl.bool(true));

      // Verify balance is zero
      const { result: balanceResult } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-remaining-balance",
        [Cl.uint(loanId)],
        deployer
      );

      expect(balanceResult).toBeUint(0);
    });
  });

  describe("get-loan-balance", () => {
    it("should return balance data for initialized loan", () => {
      const loanId = 1;
      const loanAmount = 100000;

      // Initialize loan
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-loan-balance",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for non-initialized loan", () => {
      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-loan-balance",
        [Cl.uint(999)],
        deployer
      );

      expect(result).toBeNone();
    });
  });

  describe("get-total-paid", () => {
    it("should return correct total paid amount", () => {
      const loanId = 1;
      const loanAmount = 100000;

      // Initialize and make payments
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(30000)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-total-paid",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeUint(55000);
    });
  });

  describe("get-total-payments", () => {
    it("should return correct payment count", () => {
      const loanId = 1;
      const loanAmount = 100000;

      // Initialize and make payments
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-total-payments",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeUint(3);
    });
  });

  describe("is-loan-paid-off", () => {
    it("should return true for fully paid loan", () => {
      const loanId = 1;
      const loanAmount = 100000;

      // Initialize and pay off
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "is-loan-paid-off",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for partially paid loan", () => {
      const loanId = 2;
      const loanAmount = 100000;

      // Initialize and make partial payment
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(50000)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "is-loan-paid-off",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("is-loan-initialized", () => {
    it("should return true for initialized loan", () => {
      const loanId = 1;
      const loanAmount = 100000;

      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "is-loan-initialized",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for non-initialized loan", () => {
      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "is-loan-initialized",
        [Cl.uint(999)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("get-payment-history", () => {
    it("should return payment details for specific payment", () => {
      const loanId = 1;
      const loanAmount = 100000;

      // Initialize and make payment
      simnet.callPublicFn(
        "repayment-processor",
        "initialize-loan-balance",
        [Cl.uint(loanId), Cl.uint(loanAmount)],
        deployer
      );

      simnet.callPublicFn(
        "repayment-processor",
        "make-payment",
        [Cl.uint(loanId), Cl.uint(25000)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-payment-history",
        [Cl.uint(loanId), Cl.uint(1)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for non-existent payment", () => {
      const { result } = simnet.callReadOnlyFn(
        "repayment-processor",
        "get-payment-history",
        [Cl.uint(1), Cl.uint(999)],
        deployer
      );

      expect(result).toBeNone();
    });
  });
});

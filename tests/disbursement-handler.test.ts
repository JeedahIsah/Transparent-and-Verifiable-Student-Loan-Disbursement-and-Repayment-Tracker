import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const student1 = accounts.get("wallet_1")!;
const lender1 = accounts.get("wallet_3")!;
const institution1 = accounts.get("wallet_5")!;

/**
 * Comprehensive test suite for the disbursement-handler contract
 * Tests enrollment verification and fund disbursement functionality
 */

describe("disbursement-handler contract", () => {

  describe("verify-enrollment", () => {
    it("should successfully verify enrollment", () => {
      const loanId = 1;

      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when already verified", () => {
      const loanId = 1;

      // First verification
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      // Second verification attempt
      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      expect(result).toBeErr(Cl.uint(301)); // ERR-ALREADY-DISBURSED (reused for already verified)
    });

    it("should emit enrollment-verified event", () => {
      const loanId = 2;

      const receipt = simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      expect(receipt.events).toHaveLength(1);
      expect(receipt.events[0].event).toBe("print_event");
    });
  });

  describe("disburse-funds", () => {
    it("should successfully disburse funds after verification", () => {
      const loanId = 1;
      const amount = 100000;

      // First verify enrollment
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      // Then disburse funds
      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when enrollment not verified", () => {
      const loanId = 2;
      const amount = 100000;

      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      expect(result).toBeErr(Cl.uint(300)); // ERR-NOT-VERIFIED
    });

    it("should fail with invalid amount (zero)", () => {
      const loanId = 3;

      // Verify enrollment first
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(0), // Invalid amount
        ],
        lender1
      );

      expect(result).toBeErr(Cl.uint(304)); // ERR-INVALID-AMOUNT
    });

    it("should fail when already disbursed", () => {
      const loanId = 4;
      const amount = 100000;

      // Verify and disburse
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      // Try to disburse again
      const { result } = simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      expect(result).toBeErr(Cl.uint(301)); // ERR-ALREADY-DISBURSED
    });
  });

  describe("is-disbursed", () => {
    it("should return true for disbursed loan", () => {
      const loanId = 1;
      const amount = 100000;

      // Verify and disburse
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "is-disbursed",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for non-disbursed loan", () => {
      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "is-disbursed",
        [Cl.uint(999)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("is-enrollment-verified", () => {
    it("should return true for verified enrollment", () => {
      const loanId = 1;

      // Verify enrollment
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "is-enrollment-verified",
        [Cl.uint(loanId), Cl.principal(student1)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for non-verified enrollment", () => {
      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "is-enrollment-verified",
        [Cl.uint(999), Cl.principal(student1)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("get-disbursement", () => {
    it("should return disbursement data for disbursed loan", () => {
      const loanId = 1;
      const amount = 100000;

      // Verify and disburse
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      simnet.callPublicFn(
        "disbursement-handler",
        "disburse-funds",
        [
          Cl.uint(loanId),
          Cl.principal(student1),
          Cl.principal(lender1),
          Cl.uint(amount),
        ],
        lender1
      );

      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "get-disbursement",
        [Cl.uint(loanId)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for non-disbursed loan", () => {
      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "get-disbursement",
        [Cl.uint(999)],
        deployer
      );

      expect(result).toBeNone();
    });
  });

  describe("get-verifying-institution", () => {
    it("should return institution that verified enrollment", () => {
      const loanId = 1;

      // Verify enrollment
      simnet.callPublicFn(
        "disbursement-handler",
        "verify-enrollment",
        [Cl.uint(loanId), Cl.principal(student1)],
        institution1
      );

      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "get-verifying-institution",
        [Cl.uint(loanId), Cl.principal(student1)],
        deployer
      );

      expect(result).toBeSome(Cl.principal(institution1));
    });

    it("should return none for non-verified enrollment", () => {
      const { result } = simnet.callReadOnlyFn(
        "disbursement-handler",
        "get-verifying-institution",
        [Cl.uint(999), Cl.principal(student1)],
        deployer
      );

      expect(result).toBeNone();
    });
  });
});

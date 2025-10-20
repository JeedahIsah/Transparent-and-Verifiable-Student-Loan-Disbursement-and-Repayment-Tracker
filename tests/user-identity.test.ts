import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const student1 = accounts.get("wallet_1")!;
const student2 = accounts.get("wallet_2")!;
const lender1 = accounts.get("wallet_3")!;
const lender2 = accounts.get("wallet_4")!;
const institution1 = accounts.get("wallet_5")!;
const institution2 = accounts.get("wallet_6")!;

/**
 * Comprehensive test suite for the user-identity contract
 * Tests all user registration, profile management, and role checking functionality
 */

describe("user-identity contract", () => {

  describe("register-student", () => {
    it("should successfully register a student with valid URL", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when registering with empty URL", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii("")],
        student1
      );

      expect(result).toBeErr(Cl.uint(202)); // ERR-INVALID-URL
    });

    it("should fail when student already registered", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // First registration
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      // Second registration attempt
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      expect(result).toBeErr(Cl.uint(200)); // ERR-ALREADY-REGISTERED
    });

    it("should emit student-registered event", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student2/profile.json";

      const receipt = simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student2
      );

      expect(receipt.events).toHaveLength(1);
      const printEvent = receipt.events[0];
      expect(printEvent.event).toBe("print_event");
    });
  });

  describe("register-lender", () => {
    it("should successfully register a lender with valid URL", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender1/profile.json";

      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when registering with empty URL", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii("")],
        lender1
      );

      expect(result).toBeErr(Cl.uint(202)); // ERR-INVALID-URL
    });

    it("should fail when lender already registered", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender1/profile.json";

      // First registration
      simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      // Second registration attempt
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      expect(result).toBeErr(Cl.uint(200)); // ERR-ALREADY-REGISTERED
    });

    it("should emit lender-registered event", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender2/profile.json";

      const receipt = simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender2
      );

      expect(receipt.events).toHaveLength(1);
      const printEvent = receipt.events[0];
      expect(printEvent.event).toBe("print_event");
    });
  });

  describe("register-institution", () => {
    it("should successfully register an institution with valid URL", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when registering with empty URL", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii("")],
        institution1
      );

      expect(result).toBeErr(Cl.uint(202)); // ERR-INVALID-URL
    });

    it("should fail when institution already registered", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      // First registration
      simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      // Second registration attempt
      const { result } = simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      expect(result).toBeErr(Cl.uint(200)); // ERR-ALREADY-REGISTERED
    });

    it("should emit institution-registered event", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution2/profile.json";

      const receipt = simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution2
      );

      expect(receipt.events).toHaveLength(1);
      const printEvent = receipt.events[0];
      expect(printEvent.event).toBe("print_event");
    });
  });

  describe("get-student-profile", () => {
    it("should return profile for registered student", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // Register student
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      // Get profile
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-student-profile",
        [Cl.principal(student1)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for unregistered student", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-student-profile",
        [Cl.principal(student2)],
        deployer
      );

      expect(result).toBeNone();
    });
  });

  describe("get-lender-profile", () => {
    it("should return profile for registered lender", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender1/profile.json";

      // Register lender
      simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      // Get profile
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-lender-profile",
        [Cl.principal(lender1)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for unregistered lender", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-lender-profile",
        [Cl.principal(lender2)],
        deployer
      );

      expect(result).toBeNone();
    });
  });

  describe("get-institution-profile", () => {
    it("should return profile for registered institution", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      // Register institution
      simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      // Get profile
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-institution-profile",
        [Cl.principal(institution1)],
        deployer
      );

      expect(result).not.toBeNone();
    });

    it("should return none for unregistered institution", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "get-institution-profile",
        [Cl.principal(institution2)],
        deployer
      );

      expect(result).toBeNone();
    });
  });

  describe("is-student, is-lender, is-institution", () => {
    it("should correctly identify registered student", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // Register student
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-student",
        [Cl.principal(student1)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for unregistered student", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-student",
        [Cl.principal(student2)],
        deployer
      );

      expect(result).toBeBool(false);
    });

    it("should correctly identify registered lender", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender1/profile.json";

      // Register lender
      simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-lender",
        [Cl.principal(lender1)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for unregistered lender", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-lender",
        [Cl.principal(lender2)],
        deployer
      );

      expect(result).toBeBool(false);
    });

    it("should correctly identify registered institution", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      // Register institution
      simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-institution",
        [Cl.principal(institution1)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for unregistered institution", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-institution",
        [Cl.principal(institution2)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("update-student-status", () => {
    it("should successfully update student status", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // Register student
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-student-status",
        [Cl.bool(false)],
        student1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when student not registered", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-student-status",
        [Cl.bool(false)],
        student2
      );

      expect(result).toBeErr(Cl.uint(201)); // ERR-NOT-REGISTERED
    });
  });

  describe("update-lender-status", () => {
    it("should successfully update lender status", () => {
      const gaiaUrl = "https://gaia.blockstack.org/lender1/profile.json";

      // Register lender
      simnet.callPublicFn(
        "user-identity",
        "register-lender",
        [Cl.stringAscii(gaiaUrl)],
        lender1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-lender-status",
        [Cl.bool(false)],
        lender1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when lender not registered", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-lender-status",
        [Cl.bool(false)],
        lender2
      );

      expect(result).toBeErr(Cl.uint(201)); // ERR-NOT-REGISTERED
    });
  });

  describe("update-institution-status", () => {
    it("should successfully update institution status", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      // Register institution
      simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      // Update status
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-institution-status",
        [Cl.bool(false)],
        institution1
      );

      expect(result).toBeOk(Cl.bool(true));
    });

    it("should fail when institution not registered", () => {
      const { result } = simnet.callPublicFn(
        "user-identity",
        "update-institution-status",
        [Cl.bool(false)],
        institution2
      );

      expect(result).toBeErr(Cl.uint(201)); // ERR-NOT-REGISTERED
    });
  });

  describe("is-student-active, is-lender-active, is-institution-active", () => {
    it("should return true for active student", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // Register student (active by default)
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-student-active",
        [Cl.principal(student1)],
        deployer
      );

      expect(result).toBeBool(true);
    });

    it("should return false for inactive student", () => {
      const gaiaUrl = "https://gaia.blockstack.org/student1/profile.json";

      // Register and deactivate student
      simnet.callPublicFn(
        "user-identity",
        "register-student",
        [Cl.stringAscii(gaiaUrl)],
        student1
      );

      simnet.callPublicFn(
        "user-identity",
        "update-student-status",
        [Cl.bool(false)],
        student1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-student-active",
        [Cl.principal(student1)],
        deployer
      );

      expect(result).toBeBool(false);
    });

    it("should return false for unregistered student", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-student-active",
        [Cl.principal(student2)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });

  describe("is-institution-verified", () => {
    it("should return false for newly registered institution", () => {
      const gaiaUrl = "https://gaia.blockstack.org/institution1/profile.json";

      // Register institution (unverified by default)
      simnet.callPublicFn(
        "user-identity",
        "register-institution",
        [Cl.stringAscii(gaiaUrl)],
        institution1
      );

      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-institution-verified",
        [Cl.principal(institution1)],
        deployer
      );

      expect(result).toBeBool(false);
    });

    it("should return false for unregistered institution", () => {
      const { result } = simnet.callReadOnlyFn(
        "user-identity",
        "is-institution-verified",
        [Cl.principal(institution2)],
        deployer
      );

      expect(result).toBeBool(false);
    });
  });
});

// =============================================================================
// tests/integration/controllers/terms.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/terms.js
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, Terms } from "../../../models/schema.js";
import mongoose from "mongoose";

const {
  createTermDraft,
  publishTerm,
  getActiveTerm,
  getAllTerms,
  checkTermsStatus,
  acceptTerms,
} = await import("../../../controllers/terms.js");

describe("Terms Controller — Integration", () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 60000);

  beforeEach(async () => {
    await clearDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  function makeRes() {
    return {
      _status: null,
      _body: null,
      status(code) {
        this._status = code;
        return this;
      },
      json(body) {
        this._body = body;
        return this;
      },
    };
  }

  describe("createTermDraft", () => {
    test("returns 400 if version or content missing", async () => {
      const res = makeRes();
      await createTermDraft({ body: { version: "1.0" } }, res);
      expect(res._status).toBe(400);
      expect(res._body.message).toMatch(/required/i);
    });

    test("returns 409 if version already exists for type", async () => {
      await Terms.create({ version: "1.0", content: "Test", type: "terms", status: "draft" });
      const res = makeRes();
      await createTermDraft({ body: { version: "1.0", content: "New", type: "terms" } }, res);
      expect(res._status).toBe(409);
      expect(res._body.message).toMatch(/already exists/i);
    });

    test("creates draft successfully", async () => {
      const res = makeRes();
      await createTermDraft({ body: { version: "1.0", content: "Terms content" } }, res);
      expect(res._status).toBe(201);
      expect(res._body.term.version).toBe("1.0");
      expect(res._body.term.status).toBe("draft");
    });

    test("handles errors and returns 500", async () => {
      const res = makeRes();
      jest.spyOn(Terms, "findOne").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await createTermDraft({ body: { version: "1.0", content: "test" } }, res);
      expect(res._status).toBe(500);
    });
  });

  describe("publishTerm", () => {
    test("returns 400 if termId missing", async () => {
      const res = makeRes();
      await publishTerm({ body: {} }, res);
      expect(res._status).toBe(400);
    });

    test("returns 404 if term not found", async () => {
      const res = makeRes();
      await publishTerm({ body: { termId: new mongoose.Types.ObjectId().toString() } }, res);
      expect(res._status).toBe(404);
    });

    test("publishes term successfully and archives old active term", async () => {
      const oldTerm = await Terms.create({ version: "1.0", content: "Old", type: "terms", isActive: true, status: "published" });
      const newTerm = await Terms.create({ version: "2.0", content: "New", type: "terms", isActive: false, status: "draft" });

      const res = makeRes();
      await publishTerm({ body: { termId: newTerm._id.toString() } }, res);

      expect(res._status).toBe(200);
      expect(res._body.term.isActive).toBe(true);
      expect(res._body.term.status).toBe("published");

      const refreshedOld = await Terms.findById(oldTerm._id);
      expect(refreshedOld.isActive).toBe(false);
      expect(refreshedOld.status).toBe("archived");
    });

    test("returns 500 on error", async () => {
      const res = makeRes();
      jest.spyOn(Terms, "findById").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await publishTerm({ body: { termId: new mongoose.Types.ObjectId().toString() } }, res);
      expect(res._status).toBe(500);
    });
  });

  describe("getActiveTerm", () => {
    test("returns 404 if no active terms found", async () => {
      const res = makeRes();
      await getActiveTerm({ query: { type: "terms" } }, res);
      expect(res._status).toBe(404);
    });

    test("returns active term successfully", async () => {
      await Terms.create({ version: "1.0", content: "Active", type: "terms", isActive: true, status: "published" });
      const res = makeRes();
      await getActiveTerm({ query: { type: "terms" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.term.version).toBe("1.0");
    });

    test("returns 500 on error", async () => {
      const res = makeRes();
      jest.spyOn(Terms, "findOne").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await getActiveTerm({ query: {} }, res);
      expect(res._status).toBe(500);
    });
  });

  describe("getAllTerms", () => {
    test("returns all terms", async () => {
      await Terms.create({ version: "1.0", content: "A", type: "terms" });
      await Terms.create({ version: "2.0", content: "B", type: "terms" });

      const res = makeRes();
      await getAllTerms({}, res);
      expect(res._status).toBe(200);
      expect(res._body.terms).toHaveLength(2);
    });

    test("returns 500 on error", async () => {
      const res = makeRes();
      jest.spyOn(Terms, "find").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await getAllTerms({}, res);
      expect(res._status).toBe(500);
    });
  });

  describe("checkTermsStatus & acceptTerms", () => {
    test("returns mustSign: false if no active terms", async () => {
      const user = await User.create({ username: "u", email: "u@t.com", password: "P123!" });
      const res = makeRes();
      await checkTermsStatus({ user: { id: user._id.toString() } }, res);
      expect(res._status).toBe(200);
      expect(res._body.mustSign).toBe(false);
    });

    test("returns 404 if user not found", async () => {
      await Terms.create({ version: "1.0", content: "A", type: "terms", isActive: true });
      const res = makeRes();
      await checkTermsStatus({ user: { id: new mongoose.Types.ObjectId().toString() } }, res);
      expect(res._status).toBe(404);
    });

    test("checks status and accepts terms successfully", async () => {
      const term = await Terms.create({ version: "1.0", content: "A", type: "terms", isActive: true });
      const user = await User.create({ username: "u", email: "u@t.com", password: "P123!" });

      // Check status -> mustSign: true
      const res1 = makeRes();
      await checkTermsStatus({ user: { id: user._id.toString() } }, res1);
      expect(res1._status).toBe(200);
      expect(res1._body.mustSign).toBe(true);

      // Accept terms
      const res2 = makeRes();
      await acceptTerms({ user: { id: user._id.toString() }, body: { termId: term._id.toString() } }, res2);
      expect(res2._status).toBe(200);

      // Check status again -> mustSign: false
      const res3 = makeRes();
      await checkTermsStatus({ user: { id: user._id.toString() } }, res3);
      expect(res3._status).toBe(200);
      expect(res3._body.mustSign).toBe(false);
    });

    test("accepts terms returns 400 if termId missing", async () => {
      const res = makeRes();
      await acceptTerms({ user: { id: new mongoose.Types.ObjectId().toString() }, body: {} }, res);
      expect(res._status).toBe(400);
    });

    test("accepts terms returns 404 if term not found", async () => {
      const res = makeRes();
      await acceptTerms({ user: { id: new mongoose.Types.ObjectId().toString() }, body: { termId: new mongoose.Types.ObjectId().toString() } }, res);
      expect(res._status).toBe(404);
    });

    test("acceptTerms and checkTermsStatus handle errors (500)", async () => {
      const res1 = makeRes();
      jest.spyOn(Terms, "find").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await checkTermsStatus({ user: { id: new mongoose.Types.ObjectId().toString() } }, res1);
      expect(res1._status).toBe(500);

      const res2 = makeRes();
      jest.spyOn(Terms, "findById").mockImplementationOnce(() => {
        throw new Error("DB error");
      });
      await acceptTerms({ user: { id: new mongoose.Types.ObjectId().toString() }, body: { termId: new mongoose.Types.ObjectId().toString() } }, res2);
      expect(res2._status).toBe(500);
    });
  });
});

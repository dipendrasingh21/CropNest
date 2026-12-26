import { requireRole } from "../src/middleware/role.middleware";

describe("requireRole", () => {
  it("allows a matching authenticated role", () => {
    const request: any = {
      user: { userId: "user-123", role: "FARMER" },
    };
    const next = jest.fn();

    requireRole("FARMER")(request, {} as any, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects a non-matching authenticated role with forbidden", () => {
    const request: any = {
      user: { userId: "user-123", role: "FARMER" },
    };
    const next = jest.fn();

    requireRole("ADMIN")(request, {} as any, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "FORBIDDEN", statusCode: 403 }),
    );
  });

  it("rejects unauthenticated requests with unauthorized", () => {
    const request: any = {};
    const next = jest.fn();

    requireRole("ADMIN")(request, {} as any, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ code: "UNAUTHORIZED", statusCode: 401 }),
    );
  });

  it("allows SUPER_ADMIN on ordinary admin routes", () => {
    const request: any = { user: { userId: "super-1", role: "SUPER_ADMIN" } };
    const next = jest.fn();

    requireRole("ADMIN")(request, {} as any, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("does not allow ADMIN on Super Admin-only routes", () => {
    const request: any = { user: { userId: "admin-1", role: "ADMIN" } };
    const next = jest.fn();

    requireRole("SUPER_ADMIN")(request, {} as any, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "FORBIDDEN", statusCode: 403 }));
  });

  it.each(["BUYER", "STORAGE_OWNER", "TRANSPORTER", "FPO", "ADMIN", "SUPER_ADMIN"] as const)(
    "rejects %s from farmer-only routes",
    (role) => {
      const request: any = { user: { userId: "user-123", role } };
      const next = jest.fn();

      requireRole("FARMER")(request, {} as any, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ code: "FORBIDDEN", statusCode: 403 }),
      );
    },
  );
});

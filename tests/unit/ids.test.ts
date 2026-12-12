import { describe, expect, it } from "vitest";
import { demoIds, idSchema } from "@/lib/ids";

describe("demo ids", () => {
  it("are deterministic and readable", () => {
    expect(demoIds.product("BC-0034")).toBe("p_bc0034");
    expect(demoIds.variant("BC-0034", "STD")).toBe("v_bc0034_std");
    expect(demoIds.product("BC-0034")).toBe(demoIds.product("bc-0034"));
  });
  it("are accepted by the id schema, like cuids", () => {
    for (const id of [demoIds.product("BC-0001"), demoIds.variant("BC-0001", "02"), demoIds.category("miroirs"), "cmxkjvgip005lhbxxag23cxg9"]) {
      expect(idSchema.safeParse(id).success).toBe(true);
    }
  });
  it("rejects anything else", () => {
    for (const bad of ["", "ab", "p_bc0034;drop", "../x", "a".repeat(41)]) expect(idSchema.safeParse(bad).success).toBe(false);
  });
});

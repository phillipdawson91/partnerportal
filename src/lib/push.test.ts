import { describe, expect, it } from "vitest";
import { alertText, conversationLink } from "./push";

describe("message alert links", () => {
  it("partner alerts open their own chat, with no partner id in the link", () => {
    expect(conversationLink("partner", "p-northwind")).toBe("/home?chat=open");
  });
  it("staff alerts open that partner's conversation in the back office", () => {
    expect(conversationLink("staff", "p-northwind")).toBe("/admin?tab=inbox&partner=p-northwind");
  });
  it("alert names the sender and firm", () => {
    expect(alertText("Emma Hughes", "Northwind Dynamics Ltd", "Hi").title).toBe("Emma Hughes, Northwind Dynamics Ltd");
  });
});

import { describe, expect, test } from "vitest"
import { OrganizationFactory } from "./OrganizationFactory.js"
import { RR0EventFactory } from "../event/RR0EventFactory.js"
import { OrganizationJson } from "./OrganizationJson.js"

describe("OrganizationFactory", () => {

  const factory = new OrganizationFactory(new RR0EventFactory())

  test("keeps the organization's public URL", () => {
    const org = factory.parse({
      type: "org",
      dirName: "org/us/asso/suaps/",
      title: "Society for UAP Studies",
      url: "https://www.societyforuapstudies.org"
    } as OrganizationJson)
    expect(org.title).toBe("Society for UAP Studies")
    expect(org.url).toBe("https://www.societyforuapstudies.org")
  })
})

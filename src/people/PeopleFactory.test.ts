import { describe, expect, test } from "vitest"
import { RR0EventFactory } from "../event/RR0EventFactory.js"
import { PeopleFactory } from "./PeopleFactory.js"
import { PeopleJson } from "./PeopleJson.js"
import { People } from "./People.js"
import { Occupation } from "./Occupation.js"
import { CountryCode } from "../org/country/CountryCode.js"
import { Gender } from "@rr0/common"
import { RR0Event } from "../event/index.js"
import { Level2Date as EdtfDate } from "@rr0/time"

describe("PeopleFactory", () => {

  const eventFactory = new RR0EventFactory()
  const factory = new PeopleFactory(eventFactory)

  test("build people with no name", () => {
    const birthTime = "1916-09-24"
    const deathTime = "1980-11-22"
    const json: PeopleJson = {
      "birthTime": birthTime,
      "deathTime": deathTime,
      "occupations": ["contactee", "mechanic"],
      "countries": ["us"],
      "pseudonyms": ["Paul Villa"]
    }
    const expected = new People(undefined, undefined, ["Paul Villa"], [Occupation.contactee, Occupation.mechanic],
      [CountryCode.us], json.discredited, Gender[json.gender], json.id, json.dirName, json.image, json.url, [],
      json.qualifier)
    expected.title = "Paul Villa"
    const events = factory.parseEvents(factory.defaultJsonEvents(json), expected)
    Object.assign(expected, {events})
    expect(expected.events.length).toBe(2)
    const parsed = factory.parse(json)
    expect(parsed).toEqual(expected)
  })

  test("build people with title", () => {
    const json: PeopleJson = {title: "Jérôme Beau"}
    const expected = new People(["Jérôme"], "Beau")
    const parsed = factory.parse(json)
    expect(parsed).toEqual(expected)
  })


  test("explicit title overrides the name deduced from first and last names", () => {
    const json: PeopleJson = {
      dirName: "people/b/BeauJerome",
      lastName: "Beau",
      firstNames: ["Jérôme", "Pierre"],
      title: "Jérôme Beau"
    }
    const parsed = factory.parse(json)
    expect(parsed.title).toEqual("Jérôme Beau")
    expect(parsed.firstNames).toEqual(["Jérôme", "Pierre"])
    expect(parsed.lastName).toEqual("Beau")
    expect(parsed.lastAndFirstName).toEqual("Beau, Jérôme Pierre")
    expect(parsed.titleOverride).toEqual("Jérôme Beau")
  })

  test("a title that is the only name information is not an override", () => {
    const parsed = factory.parse({title: "Jérôme Beau"})
    expect(parsed.title).toEqual("Jérôme Beau")
    expect(parsed.titleOverride).toBeUndefined()
  })

  test("a last name that carries an inner capital is not split", () => {
    const parsed = factory.parse({lastName: "McKinnon", firstNames: ["Gary"]})
    expect(parsed.lastAndFirstName).toEqual("McKinnon, Gary")
    expect(parsed.firstAndLastName).toEqual("Gary McKinnon")
  })

  test("a last name deduced from a camel-cased directory is still split", () => {
    const parsed = factory.parse({dirName: "people/v/VanTasselGeorge"})
    expect(parsed.lastName).toEqual("Van")
    expect(parsed.lastAndFirstName).toEqual("Van, Tassel George")
  })

  test("surnames are read as a list, whether the JSON holds one or several", () => {
    expect(factory.parse({title: "Ted Phillips"}).surnames).toEqual([])
    expect(factory.parse({title: "Theodore Phillips", surname: "Ted"}).surnames).toEqual(["Ted"])
    expect(factory.parse({title: "Luis Elizondo", surname: ["Lou", "Lue"]}).surnames).toEqual(["Lou", "Lue"])
  })

  test("build people with surname", () => {
    const json: PeopleJson = {title: "James Earl Carter (Junior)", surname: "Jimmy"}
    const expected = new People(["James", "Earl"], "Carter", undefined, undefined, undefined, false, Gender.male,
      undefined, undefined, undefined, undefined, undefined, "Junior", "Jimmy")
    const parsed = factory.parse(json)
    expect(parsed).toEqual(expected)
  })

  test("build people with multiple first names", () => {
    const json: PeopleJson = {
      dirName: "people/m/MellonChris",
      lastName: "Mellon",
      firstNames: [
        "Christopher",
        "K."
      ],
      url: "https://www.christophermellon.net",
      occupations: [
        "writer",
        "ufologist",
        "politician"
      ],
      countries: [
        "us"
      ],
      events: [
        {
          type: "event",
          eventType: "birth",
          time: "1957-10-02"
        }
      ]
    }
    const expected = new People(json.firstNames, json.lastName, json.pseudonyms,
      [Occupation.writer, Occupation.ufologist, Occupation.politician], [CountryCode.us],
      json.discredited, Gender.male, json.id, json.dirName, json.image, json.url,
      [new RR0Event("birth", EdtfDate.fromString("1957-10-02"))], json.qualifier)
    const parsed = factory.parse(json)
    expect(parsed).toEqual(expected)
    expect(parsed.title).toEqual("Christopher K. Mellon")
  })

  test("build people with a composed first name", () => {
    const json: PeopleJson = {
      dirName: "people/v/VertongenJeanLuc",
      lastName: "Vertongen",
      firstNames: ["Jean-Luc"]
    }
    const expected = new People(json.firstNames, json.lastName, json.pseudonyms,
      [], [],
      json.discredited, Gender.male, json.id, json.dirName, json.image, json.url,
      [], json.qualifier)
    const parsed = factory.parse(json)
    expect(parsed).toEqual(expected)
    expect(parsed.title).toEqual("Jean-Luc Vertongen")
  })

  test("first image event is the portrait", () => {
    const absolute = factory.parse({
      firstNames: ["George", "Walker"], lastName: "Bush", dirName: "people/b/BushGeorgeWalker",
      events: [{type: "image", url: "/time/2/0/1/4/04/BushGeorgeW.jpg", name: "Bush"} as any]
    })
    expect(absolute.image).toBe("/time/2/0/1/4/04/BushGeorgeW.jpg")
    const relative = factory.parse({
      firstNames: ["Jérôme"], lastName: "Beau", dirName: "people/b/BeauJerome",
      events: [{type: "image", url: "photo.jpg", name: "Beau"} as any]
    })
    expect(relative.image).toBe("/people/b/BeauJerome/photo.jpg")
    const external = factory.parse({firstNames: ["Jérôme"], lastName: "Beau",
      events: [{type: "image", url: "https://example.org/photo.jpg"} as any]})
    expect(external.image).toBeUndefined()
  })

  test("image field wins over image events", () => {
    const people = factory.parse({firstNames: ["Jérôme"], lastName: "Beau", image: "/a.jpg",
      events: [{type: "image", url: "/b.jpg"} as any]})
    expect(people.image).toBe("/a.jpg")
  })
})

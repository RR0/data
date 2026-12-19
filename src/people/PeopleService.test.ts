import { PeopleService } from "./PeopleService.js"
import { People } from "./People.js"
import { describe, expect, test } from "vitest"
import path from "path"
import { rr0TestUtil } from "../test/index.js"

describe("PeopleService", () => {

  const rootDir = "test/people"
  const hynekDir = path.join(rootDir, "h/HynekJosefAllen")
  const beauDir = path.join(rootDir, "b/BeauJerome")
  const aristoteDir = path.join(rootDir, "a/Aristote")
  const jesusDir = path.join(rootDir, "j/Jesus")
  const vonBraunDir = path.join(rootDir, "v/VonBraunWerner")
  const vertongenDir = path.join(rootDir, "v/VertongenJeanLuc")
  const bushFatherDir = path.join(rootDir, "b/BushGeorgeHerbertWalker")
  const bushSonDir = path.join(rootDir, "b/BushGeorgeWalker")
  const files = [
    aristoteDir,
    beauDir,
    path.join(rootDir, "c/CondonEdwardU"),
    hynekDir,
    jesusDir,
    vonBraunDir,
    vertongenDir,
    bushFatherDir,
    bushSonDir,
    path.join("test/science/crypto/ufo/enquete/dossier", "Villa"),
    path.join("test/science/crypto/ufo/enquete/dossier", "WaltonTravis")
  ]
  const service = new PeopleService(rr0TestUtil.dataService, rr0TestUtil.peopleFactory, {rootDir, files})

  test("full name resolves to its own directory despite a cached homonym", () => {
    expect(service.createFromTitle("George Herbert Walker Bush").dirName).toBe(bushFatherDir)
    expect(service.createFromTitle("George Walker Bush").dirName).toBe(bushSonDir)
    expect(service.createFromTitle("George Herbert Walker Bush").dirName).toBe(bushFatherDir)
  })

  test("build people with one first name", () => {
    const expected = new People(["Jérôme"], "Beau", [], [], [], false, undefined, undefined, beauDir)
    const fromName = service.createFromTitle("Jérôme Beau")
    expect(fromName).toEqual(expected)
  })

  test("build people with two first names", () => {
    const people = service.createFromTitle("Jérôme Pierre Beau")
    expect(people.title).toBe("Jérôme Pierre Beau")
    expect(people.countries).toEqual([])
    expect(people.lastName).toBe("Beau")
    expect(people.firstNames).toEqual(["Jérôme", "Pierre"])
    expect(people.hoax).toBe(false)
    expect(people.discredited).toBe(false)
    expect(people.dirName).toBe("test/people/b/BeauJerome")
    expect(people.occupations).toEqual([])
    expect(people.pseudonyms).toEqual([])
  })

  test("build people with two last names", () => {
    const people = service.createFromTitle("Werner VonBraun")
    expect(people.title).toBe("Werner Von Braun")
    expect(people.countries).toEqual([])
    expect(people.lastName).toBe("Von Braun")
    expect(people.firstNames).toEqual(["Werner"])
    expect(people.hoax).toBe(false)
    expect(people.discredited).toBe(false)
    expect(people.dirName).toBe(vonBraunDir)
    expect(people.occupations).toEqual([])
    expect(people.pseudonyms).toEqual([])
  })

  test("build people with one initial first names", () => {
    const people = service.createFromTitle("Edward U. Condon")
    expect(people.title).toBe("Edward U. Condon")
    expect(people.countries).toEqual([])
    expect(people.lastName).toBe("Condon")
    expect(people.firstNames).toEqual(["Edward", "U."])
    expect(people.hoax).toBe(false)
    expect(people.discredited).toBe(false)
    expect(people.dirName).toBe(path.join(rootDir, "c/CondonEdwardU"))
    expect(people.occupations).toEqual([])
    expect(people.pseudonyms).toEqual([])
  })

  test("build people with one composite first-name", () => {
    const people = service.createFromTitle("Jean-Luc Vertongen")
    expect(people.title).toBe("Jean-Luc Vertongen")
    expect(people.countries).toEqual([])
    expect(people.lastName).toBe("Vertongen")
    expect(people.firstNames).toEqual(["Jean-Luc"])
    expect(people.hoax).toBe(false)
    expect(people.discredited).toBe(false)
    expect(people.dirName).toBe(path.join(rootDir, "v/VertongenJeanLuc"))
    expect(people.occupations).toEqual([])
    expect(people.pseudonyms).toEqual([])
  })

  test("build people with last name first", () => {
    const people = service.createFromTitle("Hynek, Josef Allen")
    expect(people.title).toBe("Josef Allen Hynek")
    expect(people.countries).toEqual([])
    expect(people.lastName).toBe("Hynek")
    expect(people.firstNames).toEqual(["Josef", "Allen"])
    expect(people.hoax).toBe(false)
    expect(people.discredited).toBe(false)
    expect(people.dirName).toBe(path.join(rootDir, "h/HynekJosefAllen"))
    expect(people.occupations).toEqual([])
    expect(people.pseudonyms).toEqual([])
  })

  test("Single name", () => {
    {
      const people = service.createFromTitle("Aristote")
      expect(people.title).toBe("Aristote")
      expect(people.countries).toEqual([])
      expect(people.firstNames).toEqual([])
      expect(people.lastName).toEqual("")
      expect(people.hoax).toBe(false)
      expect(people.discredited).toBe(false)
      expect(people.dirName).toBe(aristoteDir)
      expect(people.occupations).toEqual([])
      expect(people.pseudonyms).toEqual([])
    }
    {
      const people = service.createFromTitle("Jésus")
      expect(people.title).toBe("Jésus")
      expect(people.countries).toEqual([])
      expect(people.firstNames).toEqual([])
      expect(people.lastName).toEqual("")
      expect(people.hoax).toBe(false)
      expect(people.discredited).toBe(false)
      expect(people.dirName).toBe(jesusDir)
      expect(people.occupations).toEqual([])
      expect(people.pseudonyms).toEqual([])
    }
  })

  test("build url", () => {
    expect(service.getUrl("Beau", ["Jérôme"])).toBe(beauDir)
    expect(service.getUrl("Beau", ["Jérôme", "Pierre"])).toBe(path.join(rootDir, "b/BeauJeromePierre"))
    expect(service.getUrl("VonBraun", ["Werner"])).toBe(vonBraunDir)
  })

  test("get all", async () => {
    const all = await service.getAll()
    expect(all.length).toBe(6)
  })
})

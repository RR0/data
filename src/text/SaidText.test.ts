import { describe, expect, test } from "vitest"
import { SaidTexts } from "./SaidText.js"

describe("SaidTexts", () => {

  describe("read", () => {

    test("a bare string is the text, whatever the reader's languages, and an empty one is none", () => {
      expect(new SaidTexts(["en"]).read("Zamora entend un rugissement")).toBe("Zamora entend un rugissement")
      expect(new SaidTexts(["en"]).read("")).toBeUndefined()
      expect(new SaidTexts(["en"]).read(undefined)).toBeUndefined()
    })

    test("the reader's best language, by its base tag too", () => {
      const said = { fr: "Le phénomène", en: "The phenomenon", "pt-BR": "O fenômeno" }
      expect(new SaidTexts(["en", "fr"]).read(said)).toBe("The phenomenon")
      expect(new SaidTexts(["fr-CA", "en"]).read(said)).toBe("Le phénomène")
      expect(new SaidTexts(["pt"]).read(said)).toBe("O fenômeno")
    })

    test("another language rather than nothing", () => {
      expect(new SaidTexts(["de"]).read({ fr: "Le phénomène" })).toBe("Le phénomène")
      expect(SaidTexts.any.read({ fr: "Le phénomène", en: "The phenomenon" })).toBe("Le phénomène")
    })
  })

  describe("write", () => {

    test("keeps the other languages, and the key that was read", () => {
      expect(new SaidTexts(["fr"]).write({ fr: "Ancien", en: "Old" }, "Nouveau", "fr")).toEqual({ fr: "Nouveau", en: "Old" })
      expect(new SaidTexts(["pt"]).write({ "pt-BR": "Antigo" }, "Novo", "pt")).toEqual({ "pt-BR": "Novo" })
    })

    test("a bare string stays a bare string, and what is emptied goes", () => {
      expect(new SaidTexts(["fr"]).write("Ancien", " Nouveau ", "fr")).toBe("Nouveau")
      expect(new SaidTexts(["fr"]).write({ fr: "Ancien", en: "Old" }, "", "fr")).toEqual({ en: "Old" })
      expect(new SaidTexts(["fr"]).write({ fr: "Ancien" }, "", "fr")).toBeUndefined()
    })
  })
})

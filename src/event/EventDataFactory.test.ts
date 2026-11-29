import { describe, expect, test } from "vitest"
import { EventDataFactory } from "./EventDataFactory.js"
import { RR0EventFactory } from "./RR0EventFactory.js"
import { FileContents, FileContentsLang } from "@javarome/fileutil"
import { Level2Interval as EdtfInterval } from "@rr0/time"
import { EventTime } from "./EventTime.js"

describe("EventDatafactory", () => {

  test("build people with no name", () => {
    const eventFactory = new RR0EventFactory()
    const factory = new EventDataFactory(eventFactory, ["sighting"], ["index.json"])
    const lang = new FileContentsLang()
    lang.lang = ""
    lang.variants = []
    const file = new FileContents("test/time/2/0/2/0/12/21/ConjonctionSaturneJupiter/index.json", "utf-8", `{
  "type": "event",
  "eventType": "sighting",
  "time": "2020-12-21 ~06:00",
  "place": {
    "name": "Spicheren (Moselle)"
  },
  "description": "conjonction de Jupiter et Saturne dans le ciel, pris en photo par le Dr Sebastian Voltmer astro-photographe allemand résidant en Moselle-Est",
  "image": "saturne-jupiter.jpg",
  "sources": [
    {
      "authors": [
        "Stéphane MAZZUCOTELLI"
      ],
      "url": "https://www.republicain-lorrain.fr/culture-loisirs/2020/12/21/planetes-le-rapprochement-de-jupiter-et-saturne-dans-le-ciel-de-spicheren-pres-de-forbach",
      "title": "Planètes : le rapprochement de Jupiter et Saturne dans le ciel de Spicheren, près de Forbach",
      "publication": {
        "publisher": "Le Républicain Lorrain",
        "time": "2020-12-21"
      }
    }
  ]
}
`, new Date("2025-02-22T22:22:07.720Z"), lang)
    const event = factory.createFromFile(file)
    expect(event.eventType).toEqual("sighting")
    const imageEvent = event.events.find(e => e.eventType === "image")
    expect(imageEvent.url).toEqual("saturne-jupiter.jpg")
  })

  test("a time can be an interval", () => {
    const lang = new FileContentsLang()
    lang.lang = ""
    lang.variants = []
    const file = new FileContents("test/time/1/9/5/2/07/19/Washington/index.json", "utf-8", `{
  "type": "event",
  "eventType": "sighting",
  "time": "1952-07-19/1952-07-26",
  "place": "Washington",
  "sources": [{"title": "A book", "publication": {"publisher": "Some publisher", "time": "1953/1955"}}]
}
`, new Date("2025-02-22T22:22:07.720Z"), lang)
    const factory = new EventDataFactory(new RR0EventFactory(), ["sighting"], ["index.json"])
    const event = factory.createFromFile(file)
    expect(event.time).toBeInstanceOf(EdtfInterval)
    expect(event.time.toString()).toBe("1952-07-19/1952-07-26")
    expect(EventTime.start(event.time).day.value).toBe(19)
    expect(event.sources[0].publication.time.toString()).toBe("1953/1955")
  })

  test("a source keeps the sources it relies upon", () => {
    const factory = new RR0EventFactory()
    const event = factory.parse({
      type: "image", time: "2024-03-06", url: "portrait.png",
      sources: [{
        title: "Renaud Évrard : la psychologie du paranormal",
        url: "https://editions.univ-lorraine.fr/edul/announcement/view/10",
        publication: {publisher: "Éditions de l'Université de Lorraine", time: "2024-03-11"},
        sources: [{
          title: "Entre Nous avec Renaud Evrard",
          url: "https://moselle.tv/entre-nous-avec-renaud-evrard",
          publication: {publisher: "Moselle TV", time: "2024-03-06"}
        }]
      }]
    } as any)
    const previousSources = event.sources[0].sources
    expect(previousSources.length).toBe(1)
    expect(previousSources[0].title).toBe("Entre Nous avec Renaud Evrard")
    expect(previousSources[0].publication.publisher).toBe("Moselle TV")
  })
})

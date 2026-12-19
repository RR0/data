import { SaidTexts } from "../text/SaidText.js"
import { People } from "./People.js"
import { PeopleJson } from "./PeopleJson.js"
import { RR0EventFactory } from "../event/RR0EventFactory.js"
import { TypedDataFactory } from "../TypedDataFactory.js"
import { Occupation } from "./Occupation.js"
import { CountryCode } from "../org/country/CountryCode.js"
import { Gender } from "@rr0/common"
import * as assert from "node:assert"
import { StringUtil } from "../util/string/index.js"
import path from "path"
import { RR0Data } from "../RR0Data.js"

export class PeopleFactory extends TypedDataFactory<People, PeopleJson> {

  constructor(eventFactory: RR0EventFactory) {
    super(eventFactory, "people")
  }

  namesFromTitle(title: string): { lastName: string, firstNames: string[], qualifier?: string } {
    let lastName: string = ""
    let firstNames: string[] = []
    let qualifier: string = ""
    if (title) {
      title = title.trim()
      let commaPos = title.indexOf(",")
      if (commaPos > 0) {
        lastName = title.substring(0, commaPos).trim()
        firstNames = title.substring(commaPos + 1).trim().replace("  ", " ").split(" ")
      } else {
        let spaceParts = title.split(" ")
        if (spaceParts.length > 1) {
          let qualifierDone = false
          let lastPos = spaceParts.length - 1
          do {
            lastName = spaceParts[lastPos]
            if (lastName.startsWith("(")) {
              qualifier = lastName.substring(1, lastName.length - 1)
              lastPos--
            } else {
              lastName = StringUtil.camelToText(lastName)
              qualifierDone = true
            }
          } while (qualifier && !qualifierDone)
          firstNames = spaceParts.slice(0, lastPos)
        } else {
          lastName = ""
          firstNames = []
        }
      }
    }
    return {lastName, firstNames, qualifier}
  }

  parse(json: PeopleJson): People {
    /*
     * When the JSON provides names of its own, its "title" is not the source they were deduced from: it is an
     * explicit override of the name to display.
     */
    const titleOverride = json.title && (json.lastName || json.firstNames?.length) ? SaidTexts.any.read(json.title) : undefined
    let title = this.createTitle(json)
    let {lastName, firstNames, qualifier} = this.namesFromTitle(title)
    lastName = json.lastName = json.lastName || lastName
    firstNames = json.firstNames = json.firstNames || firstNames
    qualifier = json.qualifier = json.qualifier || qualifier
    const pseudonyms = json.pseudonyms || []
    json.name = json.name || lastName || firstNames[0] || pseudonyms[0] || ""
    const data = super.parse(json)
    if (!title) {
      title = (firstNames.join(" ") + lastName || "") || pseudonyms.join(" ") || ""
    }
    assert.ok(title, `Could not devise People title from ${JSON.stringify(json)}`)
    const occupations = (json.occupations || []).map(occupation => Occupation[occupation])
    const countries = (json.countries || []).map(country => CountryCode[country])
    const discredited = json.discredited || false
    const gender = Gender[json.gender] || Gender.male
    const people = new People(firstNames, lastName, pseudonyms, occupations, countries,
      discredited, gender, data.id, data.dirName, this.portrait(data, json), data.url, data.events,
      qualifier, data.surname)
    if (titleOverride) {
      people.title = people.titleOverride = titleOverride
    } else if (!people.title) {
      people.title = title
    }
    return people
  }

  /**
   * The picture representing the people (as in the previews of the links to their page).
   *
   * It is the "image" of the JSON if any, else a default portrait file of the people's directory (`portrait.jpg`…),
   * found by the renderer itself, else the first "image" event: its url can be relative to the people's directory or
   * an absolute path in the site (`/time/2/0/1/4/04/BushGeorgeW.jpg`).
   */
  protected portrait(data: RR0Data, json: PeopleJson): string | undefined {
    const image = json.image || data.image
    if (image) {
      return image
    }
    const images = data.events.filter(event => event.eventType === "image" && (event as RR0Data).url)
      .map(event => (event as RR0Data).url!)
    if (images.length <= 0 || images.some(url => this.previewFileNames.includes(url))) {
      return undefined
    }
    const url = images[0]
    if (/^[a-z]+:/i.test(url)) {
      return undefined  // Only pictures of the site
    }
    return url.startsWith("/") ? url : path.posix.join("/", data.dirName || "", url)
  }

  protected createTitle(json: PeopleJson): string {
    const firstNames = (json.firstNames || []).join(" ")
    const lastName = json.lastName || ""
    const qualifier = json.qualifier ? `(${json.qualifier})` : ""
    const title = [firstNames, lastName, qualifier].join(" ").trim()
    return title || super.createTitle(json)
  }
}

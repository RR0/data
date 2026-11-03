import { RR0DataJson } from "../RR0DataJson.js"
import { RR0EventType } from "./RR0EventType.js"
import type { PlaceJson } from "@rr0/place"

export type RR0EventJson = RR0DataJson & {
  type: "event"

  eventType: RR0EventType

  /**
   * When this event occurred, as EDTF ("2015-05-31T00:50:34", "1965-07-01~").
   */
  time?: string

  /**
   * Where this event occurred: a reference to a place of RR0 (its name or directory), or the place itself (see PlaceJson), as a
   * recording of UFO@home writes it.
   */
  place?: string | PlaceJson
}

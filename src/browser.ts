/**
 * What a web application can import: the model (the data, its JSON, its events, its people, organizations, countries and sources) without
 * the factories and services that read RR0's files from disk (AbstractDataFactory, TypedDataFactory, AllDataService, PeopleService and the
 * factories built on them), which need Node's fs and path.
 *
 * Chosen by the bundler, not by the importer: package.json maps the "browser" condition of "@rr0/data" here, so that a web application's
 * `import { People } from "@rr0/data"` resolves to this file and Node's to index.js, with the same import in both.
 */
export * from "./RR0Data.js"
export * from "./RR0DataJson.js"
export * from "./RR0DataFactory.js"
export * from "./source/Article.js"
export * from "./source/Source.js"
export * from "./source/SourceJson.js"
export * from "./event/EventTime.js"
export * from "./event/RR0Event.js"
export * from "./event/RR0EventJson.js"
export * from "./event/RR0EventType.js"
export * from "./event/interview/RR0InterviewJson.js"
export * from "./event/interview/RR0Interview.js"
export * from "./people/Occupation.js"
export * from "./people/People.js"
export * from "./people/PeopleJson.js"
export * from "./org/country/index.js"
export * from "./org/OrganizationKind.js"
export * from "./org/OrganizationJson.js"
export * from "./org/Organization.js"
export * from "./util/string/index.js"
export * from "./text/index.js"

# @rr0/data

[![npm](https://img.shields.io/npm/v/@rr0/data)](https://www.npmjs.com/package/@rr0/data)

A typed data model to document **people, organizations, places, events and the sources** they are known from, with:

- fuzzy times (`1965-07-01~` for "around July 1, 1965"), thanks to [`@rr0/time`](https://www.npmjs.com/package/@rr0/time);
- factories and services to read this data from a directory tree of JSON files (Node only).

It was designed for [RR0](https://rr0.org), an encyclopedia of unexplained phenomena, but most of it is not specific to
that topic.

## Installation

```shell
npm install @rr0/data
```

This is an ES module, with its TypeScript declarations included. It requires Node 20 or later, or a
[bundler](#in-a-web-application) for a web application.

## Usage

### Read people from files

Let's say that `people/h/HynekJosefAllen/people.json` contains:

```json
{
  "firstNames": ["Josef", "Allen"],
  "lastName": "Hynek",
  "occupations": ["astronomer"],
  "events": [
    { "type": "event", "eventType": "birth", "time": "1910-05-01", "place": "Chicago" },
    { "type": "event", "eventType": "death", "time": "1986-04-27" }
  ]
}
```

Then:

```js
import { AllDataService, PeopleFactory, PeopleService, RR0EventFactory } from "@rr0/data"

const factory = new PeopleFactory(new RR0EventFactory())
const dataService = new AllDataService([factory])  // One factory per type of data to read
const peopleService = new PeopleService(dataService, factory, {
  rootDir: "people",
  files: ["people/h/HynekJosefAllen"]              // The directories to read
})

const [hynek] = await peopleService.getAll()
hynek.title                 // "Josef Allen Hynek"
hynek.lastAndFirstName      // "Hynek, Josef Allen"
hynek.birthTime.toString()  // "1910-05-01"
hynek.getAge()              // 75
```

`await factory.getFiles()` returns all the directories that contain a `people.json`, below the current one.

Once people are read, they can be found by the ways a text can name them:

```js
peopleService.createFromTitle("J. Allen Hynek").dirName  // "people/h/HynekJosefAllen"
peopleService.createFromTitle("Dr. Hynek").dirName       // "people/h/HynekJosefAllen"
```

A full name only leads to people it can be the name of, and never to a homonym met before (since 0.3.60).

### Events

```js
import { RR0EventFactory } from "@rr0/data"

const sighting = new RR0EventFactory().parse({
  type: "event",
  eventType: "sighting",
  time: "1965-07-01~",
  place: { name: "Valensole, France", locations: [{ lat: 43.8379, lng: 5.984 }] }
})
sighting.time.approximate        // true
sighting.place.locations[0].lat  // 43.8379
```

`place` can also be the name of a place. An event type can be `birth`, `death`, `image`, `book`, `article`, `sighting`,
`interpretation`, `interview`, `nationality`, `move`, `occupation` or `union`.
See [more about events](https://github.com/RR0/data/blob/master/src/event/README.md).

The time of an event is a date, or an interval when it is only known to be within bounds. `EventTime` handles both:

```js
import { EventTime } from "@rr0/data"

const time = EventTime.parse("1952-07-19/1952-07-26")
EventTime.isInterval(time)        // true
EventTime.start(time).toString()  // "1952-07-19"
```

### Texts in several languages

The `title` and `description` of the JSON data are either a string, or one string per language (the `SaidText` type).
`SaidTexts` reads the one that suits the reader best, or another one rather than nothing:

```js
import { SaidTexts } from "@rr0/data"

const reader = new SaidTexts(["en-US"])  // navigator.languages, in a browser
reader.read({ fr: "Bonjour", en: "Hello" })  // "Hello"
reader.read({ fr: "Bonjour" })               // "Bonjour"
```

## Model

All data types extend `RR0Data`, whose main properties are:

| Property                | Contents                                                                              |
|-------------------------|---------------------------------------------------------------------------------------|
| `id`                    | A unique identifier                                                                   |
| `type`                  | `people`, `place`, `org`, `book`, `case`, `event`, `article`, `api` or `product`      |
| `name`, `title`         | The names used to refer to it, and to describe it                                     |
| `description`, `notes`  | Texts about it                                                                        |
| `dirName`               | The directory it was read from                                                        |
| `url`                   | Its public URL                                                                        |
| `events`                | What happened to it                                                                   |
| `sources`               | Where the information comes from. A source can itself rely on other `sources`          |
| `tags`                  | Keywords                                                                              |

The types that extend it are `People`, `Organization`, `RR0Event` (and `RR0Interview`, which extends it), `Source` (and
`Article`, which extends it), and `Place`.

`Place` comes from [`@rr0/place`](https://www.npmjs.com/package/@rr0/place).

To read other types of data, create a `TypedDataFactory` (or extend it), and provide it to `AllDataService`:
`new TypedDataFactory(new RR0EventFactory(), "book")` reads the `book.json` files.

## In a web application

`import { People, RR0Event } from "@rr0/data"` works in a web application's bundle as in Node (since 0.3.53): the
package's `browser` export condition (which Vite, esbuild, webpack and Rollup's node-resolve pick for a browser build)
resolves it to `dist/browser.js`, the model alone, without the factories and services that read files from disk.
Only what the application uses ends up in its bundle.

## Recent changes

- **0.3.62**: uses `@rr0/place` 0.6, which no longer stores what Google Maps returns.
- **0.3.60**: a full name no longer leads to a homonym.
- **0.3.59**: the first `image` event of a people is its portrait.
- **0.3.58**: a source keeps the sources it relies upon.
- **0.3.56**: an organization keeps its public URL.
- **0.3.55**: the place of an event can be a complete place, with its coordinates, instead of a name.
- **0.3.54**: titles and descriptions can be written in several languages.

## Related packages

- [`@rr0/time`](https://www.npmjs.com/package/@rr0/time): fuzzy dates, intervals and durations (EDTF)
- [`@rr0/place`](https://www.npmjs.com/package/@rr0/place): places and coordinates
- [`@rr0/cms`](https://www.npmjs.com/package/@rr0/cms): generates a website from this data

## Development

```shell
npm install
npm test
npm run build
```

`src/browser.test.ts` keeps anything that needs Node out of the browser entry.

## License

[MIT](LICENSE)

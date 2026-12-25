import path from "path"
import { People } from "./People.js"
import { PeopleFactory } from "./PeopleFactory.js"
import { PeopleJson } from "./PeopleJson.js"
import { AbstractDataService, DataServiceConfig } from "../AbstractDataService.js"
import { AllDataService } from "../AllDataService.js"
import { StringUtil } from "../util/string/StringUtil.js"


export class PeopleService extends AbstractDataService<People, PeopleJson> {
  /**
   * What can precede a last name without being a first name.
   */
  protected static readonly HONORIFIC = /^(mr?|mrs|ms|mme|mlle|messrs|dr|drs|prof|professeur|professor|docteur|doctor|monsieur|madame|sir|lord|pr[ée]sident|president|pape|pope|père|sœur|saint|major|maj|colonel|col|lt|lieutenant|capitaine|captain|capt|commandant|cdt|cmdr|commander|g[ée]n[ée]ral|gen|amiral|admiral|adm|sergent|sergeant|sgt|caporal|cpl|sheriff|sh[ée]rif|s[ée]nateur|senator|sen|juge|judge|inspecteur|adjudant)\.?$/i

  /**
   * What distinguishes a son from his father, but that directories don't always tell.
   */
  protected static readonly GENERATION = /^(Jr|Sr|Junior|Senior)$/

  /**
   * The directories of the people known under each full name.
   */
  protected readonly dirsByName = new Map<string, Set<string>>()

  constructor(dataService: AllDataService, factory: PeopleFactory, protected config: DataServiceConfig) {
    super(dataService, factory, config.files)
  }

  getUrl(lastName: string, firstNames: string[]): string {
    const normalizedLastName = StringUtil.textToCamel(lastName)
    const normalizedFirstNames = firstNames.map(StringUtil.textToCamel)
    const firstLetter = (normalizedLastName + normalizedFirstNames.join("")).charAt(0).toLowerCase()
    return path.join(this.config.rootDir,
      `${firstLetter}/${normalizedLastName}${normalizedFirstNames.join("")}`)
  }

  createFromTitle(title: string): People {
    const peopleFactory = this.factory as PeopleFactory
    const {lastName, firstNames, qualifier} = peopleFactory.namesFromTitle(title)
    const key = this.cacheKey(lastName, title)
    const dirName: string | undefined = lastName ? this.dirNameFromNames(lastName, firstNames, title) : this.getUrl(
      StringUtil.textToCamel(title), [])
    const created = peopleFactory.parse({title, dirName})  // The title is what the names are deduced from, here
    if (this.files.indexOf(dirName) < 0) {
      console.warn(`Could not find dirName "${dirName}" in PeopleService files; clearing dirName`)
      Object.assign(created, {dirName: undefined})
    }
    this.cache.set(key, created)
    return created
  }

  protected cacheKey(lastName: string, title: string): string {
    const titleKey = StringUtil.textToCamel(title)
    return StringUtil.textToCamel(lastName) || titleKey
  }

  async getFromDir(dirName: string): Promise<People[]> {
    const list = await super.getFromDir(dirName)
    if (this.files.includes(dirName)) {
      list.forEach(people => this.register(people, dirName))
    }
    return list
  }

  /**
   * Remember the full names a people is known under, so that they lead to their directory even if it is named otherwise
   * ("Kevin Douglas Randle" in `RandleKevinD`).
   */
  protected register(people: People, dirName: string) {
    const names = [
      people.title,
      [...people.firstNames, people.lastName].join(" "),
      ...people.pseudonyms,
      ...people.surnames.map(surname => `${surname} ${people.lastName}`)
    ]
    for (const name of names.filter(name => name?.trim().includes(" "))) {
      const key = this.nameKey(name)
      this.dirsByName.set(key, (this.dirsByName.get(key) || new Set()).add(dirName))
    }
  }

  protected nameKey(name: string): string {
    return StringUtil.textToCamel(name).toLowerCase()
  }

  /**
   * The directory of the people named so.
   *
   * A full name only leads to a people it can be the name of, whatever the people met before: the one whose directory
   * is named so, else the only one known under that name, else the only one whose first names are compatible.
   *
   * The last people cached under this last name is assumed only for a last name alone ("Dr. Hynek" included), or to
   * choose between several compatible people ("George Bush").
   */
  protected dirNameFromNames(lastName: string, firstNames: string[], title: string) {
    const exactDir = this.getUrl(lastName, firstNames)
    const cachedDir = this.cache.get(this.cacheKey(lastName, title))?.dirName
    const honorific = !title.includes(",") && PeopleService.HONORIFIC.test(firstNames[0])  // "Baker, R. M." has none
    const nameParts = this.nameParts(firstNames.slice(honorific ? 1 : 0).join(" "))
    if (nameParts.length <= 0) {
      return cachedDir || exactDir
    }
    if (this.files.indexOf(exactDir) >= 0) {
      return exactDir
    }
    const knownDirs = this.dirsByName.get(this.nameKey([...firstNames, lastName].join(" ")))
    // A single initial tells enough in a reference ("Vallée, J."), but not in a text (any "P. Harris")
    const tooShort = nameParts.length === 1 && nameParts[0].length === 1 && !title.includes(",")
    const dirs = knownDirs ? Array.from(knownDirs) : this.compatibleDirs(lastName, nameParts)
    if (dirs.length === 1 && (knownDirs || !tooShort)) {
      return dirs[0]
    }
    return cachedDir && dirs.includes(cachedDir) ? cachedDir : exactDir
  }

  /**
   * The directories of the people with that last name, and first names compatible with the specified ones.
   */
  protected compatibleDirs(lastName: string, nameParts: string[]): string[] {
    const prefix = StringUtil.textToCamel(lastName)
    return this.files.filter(dir => {
      const name = path.basename(dir)
      return name.startsWith(prefix) && /^[A-Z]/.test(name.substring(prefix.length))
        && this.compatible(nameParts, this.nameParts(name.substring(prefix.length)))
    })
  }

  /**
   * "Robert M. L.", "Robert M.L." and "RobertML" are made of the same parts.
   */
  protected nameParts(firstNames: string): string[] {
    return StringUtil.textToCamel(firstNames).split(/(?=[A-Z])/)
      .filter(part => part && !PeopleService.GENERATION.test(part)).map(part => part.toLowerCase())
  }

  /**
   * If a people whose directory has these first names can be called so: with initials ("J."), a diminutive which starts
   * the same ("Phil" for Philip), some first names missing, or only a middle one ("Leo" for Ronald Leo).
   */
  protected compatible(nameParts: string[], dirParts: string[]): boolean {
    if (nameParts[0].length > 1) {
      const middlePos = dirParts.indexOf(nameParts[0], 1)
      if (middlePos > 0) {
        return this.sameNames(nameParts, dirParts.slice(middlePos))
      }
    }
    return this.sameNames(nameParts, dirParts)
  }

  /**
   * If the first names are the same, then the other ones in the same order, apart from those that one of them lacks.
   */
  protected sameNames(names1: string[], names2: string[]): boolean {
    const [shorter, longer] = names1.length <= names2.length ? [names1, names2] : [names2, names1]
    if (shorter.length <= 0 || !this.sameName(shorter[0], longer[0])) {
      return false
    }
    let pos = 1
    for (const name of shorter.slice(1)) {
      while (pos < longer.length && !this.sameName(name, longer[pos])) {
        pos++
      }
      if (pos++ >= longer.length) {
        return false
      }
    }
    return true
  }

  protected sameName(name1: string, name2: string): boolean {
    const [shorter, longer] = name1.length <= name2.length ? [name1, name2] : [name2, name1]
    return longer.startsWith(shorter) && (shorter.length === longer.length || shorter.length !== 2)
  }
}

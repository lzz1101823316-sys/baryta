export type CubeLut = {
  title: string
  size: number
  domainMin: [number, number, number]
  domainMax: [number, number, number]
  /** RGBA texels, length `size^3 * 4`. R varies fastest, then G, then B. */
  data: Float32Array
}

const MIN_LUT_SIZE = 2
const MAX_LUT_SIZE = 128

export function parseCubeFile(content: string, fallbackTitle?: string): CubeLut {
  const lines = content.replace(/^\uFEFF/, '').split(/\r?\n/)

  let title = fallbackTitle?.trim() || 'Untitled LUT'
  let size: number | undefined
  let domainMin: [number, number, number] = [0, 0, 0]
  let domainMax: [number, number, number] = [1, 1, 1]
  const triplets: Array<[number, number, number]> = []

  for (let lineNumber = 0; lineNumber < lines.length; lineNumber += 1) {
    const rawLine = lines[lineNumber]
    if (rawLine === undefined) {
      continue
    }

    const line = stripComment(rawLine).trim()
    if (line.length === 0) {
      continue
    }

    const keywordMatch = /^([A-Za-z_][A-Za-z0-9_]*)\b(.*)$/.exec(line)
    if (keywordMatch?.[1]) {
      const keyword = keywordMatch[1].toUpperCase()
      const rest = (keywordMatch[2] ?? '').trim()

      if (keyword === 'TITLE') {
        title = parseTitle(rest, fallbackTitle)
        continue
      }

      if (keyword === 'LUT_1D_SIZE') {
        throw new Error(
          `1D LUTs are not supported. Found LUT_1D_SIZE on line ${lineNumber + 1}; Baryta requires a 3D .cube file with LUT_3D_SIZE.`,
        )
      }

      if (keyword === 'LUT_3D_SIZE') {
        size = parseLutSize(rest, lineNumber + 1)
        continue
      }

      if (keyword === 'DOMAIN_MIN') {
        domainMin = parseDomainTriplet(rest, 'DOMAIN_MIN', lineNumber + 1)
        continue
      }

      if (keyword === 'DOMAIN_MAX') {
        domainMax = parseDomainTriplet(rest, 'DOMAIN_MAX', lineNumber + 1)
        continue
      }

      throw new Error(
        `Unsupported .cube keyword "${keywordMatch[1]}" on line ${lineNumber + 1}.`,
      )
    }

    const values = parseFloatTokens(line, lineNumber + 1)
    if (values.length % 3 !== 0) {
      throw new Error(
        `Malformed LUT row on line ${lineNumber + 1}: expected RGB triplets, found ${values.length} numeric value(s).`,
      )
    }

    for (let index = 0; index < values.length; index += 3) {
      const r = values[index]
      const g = values[index + 1]
      const b = values[index + 2]
      if (r === undefined || g === undefined || b === undefined) {
        throw new Error(`Malformed LUT row on line ${lineNumber + 1}: incomplete RGB triplet.`)
      }
      triplets.push([r, g, b])
    }
  }

  if (size === undefined) {
    throw new Error('Missing LUT_3D_SIZE. Baryta requires a 3D Adobe/Iridas .cube file.')
  }

  const expectedCount = size * size * size
  if (triplets.length !== expectedCount) {
    throw new Error(
      `LUT triplet count mismatch: LUT_3D_SIZE ${size} requires ${expectedCount} RGB rows, but ${triplets.length} were found.`,
    )
  }

  assertDomainRange(domainMin, domainMax)

  const data = new Float32Array(expectedCount * 4)
  for (let index = 0; index < triplets.length; index += 1) {
    const triplet = triplets[index]
    if (!triplet) {
      throw new Error(`Internal LUT packing error at index ${index}.`)
    }
    const offset = index * 4
    data[offset] = triplet[0]
    data[offset + 1] = triplet[1]
    data[offset + 2] = triplet[2]
    data[offset + 3] = 1
  }

  return {
    title,
    size,
    domainMin,
    domainMax,
    data,
  }
}

function stripComment(line: string): string {
  const hashIndex = line.indexOf('#')
  return hashIndex === -1 ? line : line.slice(0, hashIndex)
}

function parseTitle(rest: string, fallbackTitle?: string): string {
  if (rest.length === 0) {
    return fallbackTitle?.trim() || 'Untitled LUT'
  }

  const quoted = /^"([^"]*)"$/.exec(rest) ?? /^'([^']*)'$/.exec(rest)
  if (quoted?.[1] !== undefined) {
    const value = quoted[1].trim()
    return value.length > 0 ? value : fallbackTitle?.trim() || 'Untitled LUT'
  }

  return rest
}

function parseLutSize(rest: string, lineNumber: number): number {
  const tokens = rest.split(/\s+/).filter((token) => token.length > 0)
  if (tokens.length !== 1 || tokens[0] === undefined) {
    throw new Error(`LUT_3D_SIZE on line ${lineNumber} must be a single integer.`)
  }

  const size = Number(tokens[0])
  if (!Number.isInteger(size)) {
    throw new Error(`LUT_3D_SIZE on line ${lineNumber} must be an integer, received "${tokens[0]}".`)
  }

  if (size < MIN_LUT_SIZE || size > MAX_LUT_SIZE) {
    throw new Error(
      `LUT_3D_SIZE ${size} is out of range. Supported 3D LUT sizes are ${MIN_LUT_SIZE} through ${MAX_LUT_SIZE}.`,
    )
  }

  return size
}

function parseDomainTriplet(
  rest: string,
  label: 'DOMAIN_MIN' | 'DOMAIN_MAX',
  lineNumber: number,
): [number, number, number] {
  const values = parseFloatTokens(rest, lineNumber)
  if (values.length !== 3 || values[0] === undefined || values[1] === undefined || values[2] === undefined) {
    throw new Error(`${label} on line ${lineNumber} must contain exactly 3 numeric values.`)
  }

  return [values[0], values[1], values[2]]
}

function parseFloatTokens(line: string, lineNumber: number): number[] {
  const tokens = line.split(/\s+/).filter((token) => token.length > 0)
  return tokens.map((token) => {
    const value = Number(token)
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid numeric value "${token}" on line ${lineNumber}.`)
    }
    return value
  })
}

function assertDomainRange(
  domainMin: [number, number, number],
  domainMax: [number, number, number],
): void {
  for (let axis = 0; axis < 3; axis += 1) {
    const min = domainMin[axis]
    const max = domainMax[axis]
    if (min === undefined || max === undefined) {
      throw new Error('DOMAIN_MIN and DOMAIN_MAX must each contain 3 values.')
    }
    if (!(max > min)) {
      throw new Error(
        `Invalid LUT domain on axis ${axis}: DOMAIN_MAX (${max}) must be greater than DOMAIN_MIN (${min}).`,
      )
    }
  }
}

const WEBGL_OWNER = 'src/engine/webglRenderer.ts'
const SHORTCUT_OWNER = 'src/hooks/shortcutGuards.ts'
const ESCAPE_LISTENER = 'src/components/ExportModal.tsx'
const ENGINE_PREFIX = 'src/engine/'

const BANNED_TAILWIND =
  /\b(?:slate|zinc|gray|blue|sky|indigo|cyan|teal|violet|purple|fuchsia|rose|pink)-/

const REMOTE_URL = /https?:\/\/(?!www\.w3\.org\/)[^\s"'`]+/i

const HEX_COLOR = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g
const RGB_COLOR =
  /rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*[0-9.]+\s*)?\)/g

const ALLOWED_CHROMATIC = new Set(['d98a3c', 'c95a5a'])

function posixPath(filename) {
  return filename.replaceAll('\\', '/')
}

function endsWithPath(filename, suffix) {
  return posixPath(filename).endsWith(suffix)
}

function includesPath(filename, fragment) {
  return posixPath(filename).includes(fragment)
}

function expandHex(hex) {
  const raw = hex.slice(1).toLowerCase()
  if (raw.length === 3) {
    return raw
      .split('')
      .map((char) => `${char}${char}`)
      .join('')
  }
  return raw.slice(0, 6)
}

function isAllowedColor(r, g, b, hex) {
  if (r === g && g === b) {
    return true
  }
  if (hex && ALLOWED_CHROMATIC.has(hex)) {
    return true
  }
  return false
}

function reportDisallowedColors(context, node, value) {
  if (typeof value !== 'string' || value.length === 0) {
    return
  }

  for (const match of value.matchAll(HEX_COLOR)) {
    const hex = expandHex(match[0])
    const r = Number.parseInt(hex.slice(0, 2), 16)
    const g = Number.parseInt(hex.slice(2, 4), 16)
    const b = Number.parseInt(hex.slice(4, 6), 16)
    if (!isAllowedColor(r, g, b, hex)) {
      context.report({
        node,
        message:
          'Use an achromatic gray (R = G = B) or the canonical --accent-amber / --status-error tokens. Do not introduce blue-tinted or other chromatic UI colors.',
      })
    }
  }

  for (const match of value.matchAll(RGB_COLOR)) {
    const r = Number(match[1])
    const g = Number(match[2])
    const b = Number(match[3])
    if (!isAllowedColor(r, g, b)) {
      context.report({
        node,
        message:
          'Use an achromatic gray (R = G = B) or the canonical --accent-amber / --status-error tokens. Do not introduce blue-tinted or other chromatic UI colors.',
      })
    }
  }

  if (BANNED_TAILWIND.test(value)) {
    context.report({
      node,
      message:
        'Do not use Tailwind slate, zinc, gray, or blue-tinted palettes. Use the achromatic CSS variables in src/index.css.',
    })
  }
}

function isWebglContextCall(node) {
  if (node.callee.type !== 'MemberExpression' || node.callee.computed) {
    return false
  }
  if (node.callee.property.type !== 'Identifier' || node.callee.property.name !== 'getContext') {
    return false
  }
  const firstArg = node.arguments[0]
  return (
    firstArg &&
    firstArg.type === 'Literal' &&
    typeof firstArg.value === 'string' &&
    /webgl/i.test(firstArg.value)
  )
}

function isKeydownListener(node) {
  if (node.callee.type !== 'MemberExpression' || node.callee.computed) {
    return false
  }
  if (
    node.callee.property.type !== 'Identifier' ||
    node.callee.property.name !== 'addEventListener'
  ) {
    return false
  }
  const firstArg = node.arguments[0]
  return firstArg && firstArg.type === 'Literal' && firstArg.value === 'keydown'
}

const noReactInEngine = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep src/engine free of React imports.',
    },
    schema: [],
  },
  create(context) {
    if (!includesPath(context.filename, ENGINE_PREFIX)) {
      return {}
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value
        if (typeof source === 'string' && /^react(?:-dom)?(?:\/|$)/.test(source)) {
          context.report({
            node,
            message:
              'src/engine must stay pure TypeScript. Move React bindings to src/hooks or src/components.',
          })
        }
      },
    }
  },
}

const webglContextOwner = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Restrict WebGL context creation to LutWebGLRenderer.',
    },
    schema: [],
  },
  create(context) {
    if (endsWithPath(context.filename, WEBGL_OWNER)) {
      return {}
    }

    return {
      CallExpression(node) {
        if (isWebglContextCall(node)) {
          context.report({
            node,
            message:
              "Create WebGL2 contexts only through LutWebGLRenderer in src/engine/webglRenderer.ts. Do not call getContext('webgl2') or getContext('webgl') elsewhere.",
          })
        }
      },
    }
  },
}

const unpackFlipYOwner = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Restrict UNPACK_FLIP_Y_WEBGL to the WebGL renderer owner.',
    },
    schema: [],
  },
  create(context) {
    const filename = context.filename
    const inOwner = endsWithPath(filename, WEBGL_OWNER)

    return {
      Identifier(node) {
        if (node.name !== 'UNPACK_FLIP_Y_WEBGL') {
          return
        }
        if (!inOwner) {
          context.report({
            node,
            message:
              'Set UNPACK_FLIP_Y_WEBGL only inside LutWebGLRenderer in src/engine/webglRenderer.ts, and only around 2D photo uploads.',
          })
        }
      },
      MemberExpression(node) {
        if (
          !inOwner &&
          !node.computed &&
          node.property.type === 'Identifier' &&
          node.property.name === 'UNPACK_FLIP_Y_WEBGL'
        ) {
          context.report({
            node,
            message:
              'Set UNPACK_FLIP_Y_WEBGL only inside LutWebGLRenderer in src/engine/webglRenderer.ts, and only around 2D photo uploads.',
          })
        }
      },
    }
  },
}

const guardedWindowKeydown = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require global keydown listeners to use the shortcut guard helper.',
    },
    schema: [],
  },
  create(context) {
    const filename = context.filename
    if (endsWithPath(filename, SHORTCUT_OWNER) || endsWithPath(filename, ESCAPE_LISTENER)) {
      return {}
    }

    return {
      CallExpression(node) {
        if (isKeydownListener(node)) {
          context.report({
            node,
            message:
              'Register global shortcuts with subscribeGuardedKeyDown from src/hooks/shortcutGuards.ts so typing targets and modifier keys are ignored. ExportModal may listen for Escape directly.',
          })
        }
      },
    }
  },
}

const noRemoteUrl = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Forbid remote URLs in application source.',
    },
    schema: [],
  },
  create(context) {
    if (!includesPath(context.filename, 'src/')) {
      return {}
    }

    function check(node, value) {
      if (typeof value === 'string' && REMOTE_URL.test(value)) {
        context.report({
          node,
          message:
            'Keep photographs, LUTs, palettes, fonts, and assets on the local origin. Do not add remote URLs or CDNs.',
        })
      }
    }

    return {
      Literal(node) {
        check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.cooked)
      },
    }
  },
}

const achromaticUi = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Keep UI chrome achromatic and free of banned Tailwind palettes.',
    },
    schema: [],
  },
  create(context) {
    if (!includesPath(context.filename, 'src/')) {
      return {}
    }

    return {
      Literal(node) {
        reportDisallowedColors(context, node, node.value)
      },
      TemplateElement(node) {
        reportDisallowedColors(context, node, node.value.cooked)
      },
    }
  },
}

export default {
  meta: {
    name: 'eslint-plugin-baryta',
    version: '0.1.0',
  },
  rules: {
    'no-react-in-engine': noReactInEngine,
    'webgl-context-owner': webglContextOwner,
    'unpack-flip-y-owner': unpackFlipYOwner,
    'guarded-window-keydown': guardedWindowKeydown,
    'no-remote-url': noRemoteUrl,
    'achromatic-ui': achromaticUi,
  },
}

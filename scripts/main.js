const MODULE_ID = "granular-level-visibility";

const FLAGS = Object.freeze({
  TOKENS: "visibleTokensLevels",
  BACKGROUND: "visibleBackgroundLevels",
  FOREGROUND: "visibleForegroundLevels"
});

const FIELD_CONFIGS = Object.freeze([
  { key: FLAGS.TOKENS, i18nPrefix: "GRANULAR_LEVEL_VISIBILITY.FIELDS.visibleTokensLevels" },
  { key: FLAGS.BACKGROUND, i18nPrefix: "GRANULAR_LEVEL_VISIBILITY.FIELDS.visibleBackgroundLevels" },
  { key: FLAGS.FOREGROUND, i18nPrefix: "GRANULAR_LEVEL_VISIBILITY.FIELDS.visibleForegroundLevels" }
]);

const NATIVE_REDRAW_KEYS = new Set(["background", "elevation", "foreground", "fog", "textures", "visibility"]);

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

/**
 * Retrieve a Set of Level IDs stored in a Level document flag.
 * @param {foundry.documents.Level|null|undefined} level
 * @param {string} flagKey
 * @returns {Set<string>}
 */
function getFlagSet(level, flagKey) {
  const raw = level?.getFlag(MODULE_ID, flagKey);
  if ( !Array.isArray(raw) || !raw.length ) return new Set();
  return new Set(raw.filter(id => typeof id === "string" && id.length > 0));
}

/**
 * Wrap a target prototype method using libWrapper if active, otherwise via direct prototype patch.
 * @param {string} targetPath
 * @param {object} hostObject
 * @param {string} methodName
 * @param {Function} wrapperFn
 */
function registerWrapper(targetPath, hostObject, methodName, wrapperFn) {
  if ( game.modules.get("lib-wrapper")?.active && globalThis.libWrapper ) {
    globalThis.libWrapper.register(MODULE_ID, targetPath, wrapperFn, "WRAPPER");
    return;
  }

  const original = hostObject[methodName];
  if ( typeof original !== "function" ) {
    console.warn(`${MODULE_ID} | Could not wrap ${targetPath}: original method not found.`);
    return;
  }

  hostObject[methodName] = function wrappedMethod(...args) {
    return wrapperFn.call(this, original.bind(this), ...args);
  };
}

/**
 * Check whether a Level update change object touches this module's flags.
 * @param {object} changed
 * @returns {boolean}
 */
function hasModuleFlagChange(changed) {
  const flags = changed?.flags;
  if ( !flags || (typeof flags !== "object") ) return false;
  return (MODULE_ID in flags) || (`-=${MODULE_ID}` in flags);
}

/* -------------------------------------------- */
/*  Core Visibility Wrappers                    */
/* -------------------------------------------- */

/**
 * Extend TokenDocument#includedInLevel to include Tokens from Levels listed in
 * `flags.granular-level-visibility.visibleTokensLevels` (additive to native `visibility.levels`).
 * @param {Function} wrapped
 * @param {string|foundry.documents.Level} level
 * @returns {boolean}
 */
function tokenIncludedInLevelWrapper(wrapped, level) {
  if ( wrapped(level) ) return true;

  const levelDoc = typeof level === "string" ? this.parent?.levels.get(level) : level;
  if ( !levelDoc || (levelDoc.parent !== this.parent) ) return false;

  return getFlagSet(levelDoc, FLAGS.TOKENS).has(this._source.level);
}

/**
 * Extend Scene#_configureLevelTextures to include Background and Foreground textures from Levels
 * listed in `visibleBackgroundLevels` and `visibleForegroundLevels` (additive to native `visibility.levels`).
 * @param {Function} wrapped
 * @returns {Array<object>}
 */
function configureLevelTexturesWrapper(wrapped) {
  const textures = wrapped();
  if ( !this._view ) return textures;

  const viewedLevel = this.levels.get(this._view);
  if ( !viewedLevel ) return textures;

  const extraBg = getFlagSet(viewedLevel, FLAGS.BACKGROUND);
  const extraFg = getFlagSet(viewedLevel, FLAGS.FOREGROUND);
  if ( !extraBg.size && !extraFg.size ) return textures;

  for ( const level of this.levels.sorted ) {
    // Already handled natively if this is the viewed level or natively visible.
    if ( level.isView || level.isVisible ) continue;

    const background = level.background ?? {};
    const foreground = level.foreground ?? {};

    if ( background.src && extraBg.has(level.id) ) {
      const isUpper = level.elevation.bottom > viewedLevel.elevation.bottom;
      textures.push({
        level,
        name: "background",
        elevation: level.elevation.bottom,
        sort: 0,
        zIndex: 0,
        isBackground: true,
        isUpper,
        ...background
      });
    }

    if ( foreground.src && extraFg.has(level.id) ) {
      const isUpper = level.elevation.top > viewedLevel.elevation.bottom;
      textures.push({
        level,
        name: "foreground",
        elevation: level.elevation.top,
        sort: 0,
        zIndex: 0,
        isBackground: false,
        isUpper,
        ...foreground
      });
    }
  }

  return textures;
}

/* -------------------------------------------- */
/*  LevelConfig UI Injection                    */
/* -------------------------------------------- */

/**
 * Inject the three granular visibility multi-select fields directly after native Visible Levels.
 * @param {foundry.applications.sheets.LevelConfig} app
 * @param {HTMLElement} html
 * @param {object} context
 */
function onRenderLevelConfig(app, html, context) {
  const nativeInput = html.querySelector('[name="visibility.levels"]');
  const nativeGroup = nativeInput?.closest(".form-group");
  if ( !nativeGroup ) return;

  // Avoid duplicate injection on partial re-renders
  if ( html.querySelector(`[data-granular-level-visibility="true"]`) ) return;

  const otherLevels = Array.isArray(context?.otherLevels)
    ? context.otherLevels
    : (app.document.parent?.levels.reverseSorted ?? [])
        .filter(l => l !== app.document)
        .map(l => ({ label: l.name, value: l.id }));

  const validIds = new Set(otherLevels.map(o => o.value));
  const { createFormGroup, createMultiSelectInput } = foundry.applications.fields;

  const fragment = document.createDocumentFragment();
  for ( const { key, i18nPrefix } of FIELD_CONFIGS ) {
    const currentValue = [...getFlagSet(app.document, key)].filter(id => validIds.has(id));
    const input = createMultiSelectInput({
      name: `flags.${MODULE_ID}.${key}`,
      value: currentValue,
      options: otherLevels
    });

    const formGroup = createFormGroup({
      label: game.i18n.localize(`${i18nPrefix}.label`),
      hint: game.i18n.localize(`${i18nPrefix}.hint`),
      input,
      rootId: app.id
    });
    formGroup.dataset.granularLevelVisibility = "true";
    fragment.appendChild(formGroup);
  }

  nativeGroup.after(fragment);
}

/* -------------------------------------------- */
/*  Lifecycle & Reactive Redraw Hooks           */
/* -------------------------------------------- */

Hooks.once("init", () => {
  registerWrapper(
    "foundry.documents.TokenDocument.prototype.includedInLevel",
    foundry.documents.TokenDocument.prototype,
    "includedInLevel",
    tokenIncludedInLevelWrapper
  );

  registerWrapper(
    "foundry.documents.Scene.prototype._configureLevelTextures",
    foundry.documents.Scene.prototype,
    "_configureLevelTextures",
    configureLevelTexturesWrapper
  );
});

Hooks.on("renderLevelConfig", onRenderLevelConfig);

Hooks.on("updateLevel", (level, changed) => {
  if ( !level.parent?.isView || !level.isView ) return;
  if ( !hasModuleFlagChange(changed) ) return;

  // Skip if Foundry core is already triggering a full canvas.draw() for native keys.
  if ( Object.keys(changed).some(k => NATIVE_REDRAW_KEYS.has(k)) ) return;

  canvas.draw();
});

Hooks.on("deleteLevel", (level) => {
  const scene = level.parent;
  const activeLevel = canvas.level;
  if ( !scene?.isView || !activeLevel ) return;

  // Native delete handler already redraws if deleted level was in visibility.levels.
  if ( activeLevel.visibility.levels.has(level.id) ) return;

  const referenced = FIELD_CONFIGS.some(({ key }) => getFlagSet(activeLevel, key).has(level.id));
  if ( referenced ) canvas.draw();
});

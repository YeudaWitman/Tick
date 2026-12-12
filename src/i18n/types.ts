/** Shape of a translation file: nested objects with string leaves. */
export interface TranslationTree {
  [key: string]: string | TranslationTree
}

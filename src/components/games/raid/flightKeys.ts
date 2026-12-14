// These variants have authored structural frames in the admission worker.
// The landers and flybys still use their original GLB models.
export function isInterceptor(key: string) {
  return /^(?:(?:fast|gatling|rocket|laser|spaceEt|xwing|dreadnought|mesiah(?:Black|White)?)(?:Elite)?|mesiahRaptor(?:Black|White))$/.test(
    key
  )
}
